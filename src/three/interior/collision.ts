import type { InteriorLayout } from '@/types/interior'
import { buildWalls } from './walls'

/** Oriented 2-D box in plan. */
export interface Box { cx: number; cz: number; hw: number; hd: number; cos: number; sin: number }

/** Compact comfortable radius so the player glides effortlessly through 0.80 m bedroom & bathroom doorways. */
export const PLAYER_RADIUS = 0.21

export interface Collision {
  boxes: Box[]
  bounds: { x0: number; x1: number; z0: number; z1: number }
  /** Slide a circle from `from` by `delta`, returning the resolved position. */
  move(from: [number, number], delta: [number, number]): [number, number]
  blocked(x: number, z: number, r?: number): boolean
  path(from: [number, number], to: [number, number]): [number, number][]
}

const mkBox = (cx: number, cz: number, w: number, d: number, rot = 0): Box => ({ cx, cz, hw: w / 2, hd: d / 2, cos: Math.cos(rot), sin: Math.sin(rot) })

/** Penetration push-out of a circle from one box. Returns [dx, dz] or null. */
function push(b: Box, x: number, z: number, r: number): [number, number] | null {
  const dx = x - b.cx, dz = z - b.cz
  const lx = dx * b.cos - dz * b.sin
  const lz = dx * b.sin + dz * b.cos
  const qx = Math.max(-b.hw, Math.min(b.hw, lx))
  const qz = Math.max(-b.hd, Math.min(b.hd, lz))
  let nx = lx - qx, nz = lz - qz
  let dist = Math.hypot(nx, nz)
  let pen: number
  if (dist < 1e-6) {
    const ex = b.hw - Math.abs(lx), ez = b.hd - Math.abs(lz)
    if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; pen = ex + r } else { nx = 0; nz = Math.sign(lz) || 1; pen = ez + r }
    dist = 1
  } else {
    pen = r - dist
    if (pen <= 0) return null
    nx /= dist; nz /= dist
  }
  const wx = nx * b.cos + nz * b.sin
  const wz = -nx * b.sin + nz * b.cos
  return [wx * pen, wz * pen]
}

export function buildCollision(layout: InteriorLayout, opts?: { includeFurniture?: boolean }): Collision {
  const includeFurniture = opts?.includeFurniture ?? true
  const boxes: Box[] = []
  const built = buildWalls(layout)

  // Only solid walls and window sills block walking at floor/body height.
  // Doorway/archway/slider lintels (`kind === 'head'`, y >= 2.1m) are overhead and MUST NOT block walking!
  for (const p of built.pieces) {
    if (p.kind === 'head') continue
    boxes.push(mkBox(p.cx, p.cz, p.w, p.d))
  }
  // Closed exterior doors & windows block the opening; open doors, archways, and balcony sliders are walkable
  for (const o of built.openings) {
    if (o.opening.kind === 'window' || o.opening.kind === 'door-closed') {
      boxes.push(mkBox(o.cx, o.cz, o.axis === 'x' ? o.width : o.t, o.axis === 'x' ? o.t : o.width))
    }
  }
  for (const w of layout.walls) {
    if (!w.railing) continue
    const cx = (w.from[0] + w.to[0]) / 2, cz = (w.from[1] + w.to[1]) / 2
    boxes.push(mkBox(cx, cz, Math.abs(w.to[0] - w.from[0]) + w.thickness, Math.abs(w.to[1] - w.from[1]) + w.thickness))
  }
  if (includeFurniture) {
    for (const f of layout.furniture) {
      if (!f.blocks || f.blocks[0] <= 0 || f.blocks[1] <= 0) continue
      const rot = f.rot ?? 0
      const [bw, bd] = f.blocks
      // KitchenRun & Peninsula are corner-anchored (extend [0..+w, 0..+d] in local space), unlike centre-anchored furniture.
      if (f.type === 'KitchenRun' || f.type === 'Peninsula') {
        const cos = Math.cos(rot), sin = Math.sin(rot)
        const lx = bw / 2, lz = bd / 2
        const cx = f.pos[0] + lx * cos + lz * sin
        const cz = f.pos[1] - lx * sin + lz * cos
        boxes.push(mkBox(cx, cz, bw, bd, rot))
      } else {
        boxes.push(mkBox(f.pos[0], f.pos[1], bw, bd, rot))
      }
    }
  }

  const xs = layout.walls.flatMap((w) => [w.from[0], w.to[0]])
  const zs = layout.walls.flatMap((w) => [w.from[1], w.to[1]])
  const bounds = { x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, z0: Math.min(...zs) - 1, z1: Math.max(...zs) + 1 }

  const resolve = (x: number, z: number, r: number): [number, number] => {
    for (let it = 0; it < 5; it++) {
      let moved = false
      for (const b of boxes) {
        const p = push(b, x, z, r)
        if (p) { x += p[0]; z += p[1]; moved = true }
      }
      if (!moved) break
    }
    return [x, z]
  }

  const blocked = (x: number, z: number, r = PLAYER_RADIUS) => boxes.some((b) => push(b, x, z, r) !== null)

  // ---- high-resolution navigation grid (A*) for smooth doorway traversal & room jumps
  const CELL = 0.08
  const nx = Math.ceil((bounds.x1 - bounds.x0) / CELL), nz = Math.ceil((bounds.z1 - bounds.z0) / CELL)
  let grid: Uint8Array | null = null
  const ensureGrid = () => {
    if (grid) return grid
    grid = new Uint8Array(nx * nz)
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        grid[j * nx + i] = blocked(bounds.x0 + (i + 0.5) * CELL, bounds.z0 + (j + 0.5) * CELL, PLAYER_RADIUS + 0.015) ? 1 : 0
      }
    }
    return grid
  }
  const cellOf = (p: [number, number]): [number, number] => [Math.floor((p[0] - bounds.x0) / CELL), Math.floor((p[1] - bounds.z0) / CELL)]

  const clearLine = (a: [number, number], b: [number, number], radius = PLAYER_RADIUS + 0.01) => {
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06))
    for (let k = 1; k < n; k++) {
      const t = k / n
      if (blocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, radius)) return false
    }
    return true
  }

  /** Rounds sharp polyline corners into smooth quadratic arcs without clipping into walls. */
  const smoothCorners = (pts: [number, number][]): [number, number][] => {
    if (pts.length <= 2) return pts
    const out: [number, number][] = [pts[0]]
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1], cur = pts[i], next = pts[i + 1]
      const d1 = Math.hypot(cur[0] - prev[0], cur[1] - prev[1])
      const d2 = Math.hypot(next[0] - cur[0], next[1] - cur[1])
      const r = Math.min(0.45, d1 * 0.35, d2 * 0.35)
      if (r < 0.06) { out.push(cur); continue }
      const pA: [number, number] = [cur[0] - ((cur[0] - prev[0]) / d1) * r, cur[1] - ((cur[1] - prev[1]) / d1) * r]
      const pB: [number, number] = [cur[0] + ((next[0] - cur[0]) / d2) * r, cur[1] + ((next[1] - cur[1]) / d2) * r]
      const arc: [number, number][] = []
      let ok = true
      const steps = 6
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, mt = 1 - t
        const x = mt * mt * pA[0] + 2 * mt * t * cur[0] + t * t * pB[0]
        const z = mt * mt * pA[1] + 2 * mt * t * cur[1] + t * t * pB[1]
        if (blocked(x, z, PLAYER_RADIUS - 0.02)) { ok = false; break }
        arc.push([x, z])
      }
      if (ok) out.push(...arc)
      else out.push(cur)
    }
    out.push(pts[pts.length - 1])
    return out
  }

  const path = (from: [number, number], to: [number, number]): [number, number][] => {
    if (clearLine(from, to)) return [from, to]
    const G = ensureGrid()
    const clampC = (c: [number, number]): [number, number] => [Math.max(0, Math.min(nx - 1, c[0])), Math.max(0, Math.min(nz - 1, c[1]))]
    const nearestFree = (c: [number, number]): [number, number] => {
      c = clampC(c)
      if (!G[c[1] * nx + c[0]]) return c
      for (let r = 1; r < 35; r++) {
        for (let dj = -r; dj <= r; dj++) {
          for (let di = -r; di <= r; di++) {
            const i = c[0] + di, j = c[1] + dj
            if (i < 0 || j < 0 || i >= nx || j >= nz) continue
            if (!G[j * nx + i]) return [i, j]
          }
        }
      }
      return c
    }
    const s = nearestFree(cellOf(from)), e = nearestFree(cellOf(to))
    const idx = (c: [number, number]) => c[1] * nx + c[0]
    const gScore = new Float32Array(nx * nz).fill(Infinity)
    const came = new Int32Array(nx * nz).fill(-1)
    const open: { i: number; f: number }[] = [{ i: idx(s), f: 0 }]
    gScore[idx(s)] = 0
    const h = (i: number) => Math.hypot((i % nx) - e[0], Math.floor(i / nx) - e[1])
    const closed = new Uint8Array(nx * nz)
    let found = false
    while (open.length) {
      let bi = 0
      for (let k = 1; k < open.length; k++) if (open[k].f < open[bi].f) bi = k
      const cur = open.splice(bi, 1)[0].i
      if (closed[cur]) continue
      closed[cur] = 1
      if (cur === idx(e)) { found = true; break }
      const ci = cur % nx, cj = Math.floor(cur / nx)
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue
          const i = ci + di, j = cj + dj
          if (i < 0 || j < 0 || i >= nx || j >= nz || G[j * nx + i]) continue
          if (di && dj && (G[cj * nx + i] || G[j * nx + ci])) continue
          const n = j * nx + i
          const g = gScore[cur] + (di && dj ? 1.414 : 1)
          if (g < gScore[n]) { gScore[n] = g; came[n] = cur; open.push({ i: n, f: g + h(n) }) }
        }
      }
    }
    if (!found) return [from, to]
    const cells: [number, number][] = []
    for (let c = idx(e); c !== -1; c = came[c]) cells.push([c % nx, Math.floor(c / nx)])
    cells.reverse()
    let pts = cells.map((c): [number, number] => [bounds.x0 + (c[0] + 0.5) * CELL, bounds.z0 + (c[1] + 0.5) * CELL])

    // string-pull: simplify grid staircase into clean minimal corner waypoints
    const out: [number, number][] = [pts[0]]
    let anchor = 0
    for (let k = 2; k < pts.length; k++) {
      if (!clearLine(pts[anchor], pts[k])) { out.push(pts[k - 1]); anchor = k - 1 }
    }
    out.push(pts[pts.length - 1])
    pts = out
    pts[0] = from
    if (!blocked(to[0], to[1], PLAYER_RADIUS - 0.04)) pts[pts.length - 1] = to
    return smoothCorners(pts)
  }

  return {
    boxes, bounds, blocked, path,
    move(from, delta) {
      const r = PLAYER_RADIUS
      let [x, z] = from
      x += delta[0]; [x, z] = resolve(x, z, r)
      z += delta[1]; [x, z] = resolve(x, z, r)
      return [x, z]
    },
  }
}
