import type { InteriorLayout } from '@/types/interior'
import { buildWalls } from './walls'

/** Oriented 2-D box in plan. */
export interface Box { cx: number; cz: number; hw: number; hd: number; cos: number; sin: number }

export const PLAYER_RADIUS = 0.27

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
  // into box-local space (inverse rotation about Y with our convention: world = (x cos + z sin, -x sin + z cos))
  const dx = x - b.cx, dz = z - b.cz
  const lx = dx * b.cos - dz * b.sin
  const lz = dx * b.sin + dz * b.cos
  const qx = Math.max(-b.hw, Math.min(b.hw, lx))
  const qz = Math.max(-b.hd, Math.min(b.hd, lz))
  let nx = lx - qx, nz = lz - qz
  let dist = Math.hypot(nx, nz)
  let pen: number
  if (dist < 1e-6) {
    // centre inside the box: exit by the nearest face
    const ex = b.hw - Math.abs(lx), ez = b.hd - Math.abs(lz)
    if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; pen = ex + r } else { nx = 0; nz = Math.sign(lz) || 1; pen = ez + r }
    dist = 1
  } else {
    pen = r - dist
    if (pen <= 0) return null
    nx /= dist; nz /= dist
  }
  // local normal → world
  const wx = nx * b.cos + nz * b.sin
  const wz = -nx * b.sin + nz * b.cos
  return [wx * pen, wz * pen]
}

export function buildCollision(layout: InteriorLayout): Collision {
  const boxes: Box[] = []
  const built = buildWalls(layout)

  for (const p of built.pieces) boxes.push(mkBox(p.cx, p.cz, p.w, p.d))
  // closed doors / windows / railings block the whole opening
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
  for (const f of layout.furniture) {
    if (!f.blocks || f.blocks[0] <= 0 || f.blocks[1] <= 0) continue
    boxes.push(mkBox(f.pos[0], f.pos[1], f.blocks[0], f.blocks[1], f.rot ?? 0))
  }

  const xs = layout.walls.flatMap((w) => [w.from[0], w.to[0]])
  const zs = layout.walls.flatMap((w) => [w.from[1], w.to[1]])
  const bounds = { x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, z0: Math.min(...zs) - 1, z1: Math.max(...zs) + 1 }

  const resolve = (x: number, z: number, r: number): [number, number] => {
    for (let it = 0; it < 4; it++) {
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

  // ---- navigation grid (A*) for guided moves & room jumps
  const CELL = 0.12
  const nx = Math.ceil((bounds.x1 - bounds.x0) / CELL), nz = Math.ceil((bounds.z1 - bounds.z0) / CELL)
  let grid: Uint8Array | null = null
  const ensureGrid = () => {
    if (grid) return grid
    grid = new Uint8Array(nx * nz)
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      grid[j * nx + i] = blocked(bounds.x0 + (i + 0.5) * CELL, bounds.z0 + (j + 0.5) * CELL, PLAYER_RADIUS + 0.04) ? 1 : 0
    }
    return grid
  }
  const cellOf = (p: [number, number]): [number, number] => [Math.floor((p[0] - bounds.x0) / CELL), Math.floor((p[1] - bounds.z0) / CELL)]

  const path = (from: [number, number], to: [number, number]): [number, number][] => {
    const G = ensureGrid()
    const clampC = (c: [number, number]): [number, number] => [Math.max(0, Math.min(nx - 1, c[0])), Math.max(0, Math.min(nz - 1, c[1]))]
    const nearestFree = (c: [number, number]): [number, number] => {
      c = clampC(c)
      if (!G[c[1] * nx + c[0]]) return c
      for (let r = 1; r < 30; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        const i = c[0] + di, j = c[1] + dj
        if (i < 0 || j < 0 || i >= nx || j >= nz) continue
        if (!G[j * nx + i]) return [i, j]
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
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue
        const i = ci + di, j = cj + dj
        if (i < 0 || j < 0 || i >= nx || j >= nz || G[j * nx + i]) continue
        if (di && dj && (G[cj * nx + i] || G[j * nx + ci])) continue // no corner cutting
        const n = j * nx + i
        const g = gScore[cur] + (di && dj ? 1.414 : 1)
        if (g < gScore[n]) { gScore[n] = g; came[n] = cur; open.push({ i: n, f: g + h(n) }) }
      }
    }
    if (!found) return [to]
    const cells: [number, number][] = []
    for (let c = idx(e); c !== -1; c = came[c]) cells.push([c % nx, Math.floor(c / nx)])
    cells.reverse()
    let pts = cells.map((c): [number, number] => [bounds.x0 + (c[0] + 0.5) * CELL, bounds.z0 + (c[1] + 0.5) * CELL])
    // string-pull: drop points while the straight line stays clear
    const clear = (a: [number, number], b: [number, number]) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08)
      for (let k = 1; k < n; k++) {
        const t = k / n
        if (blocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, PLAYER_RADIUS + 0.02)) return false
      }
      return true
    }
    const out: [number, number][] = [pts[0]]
    let anchor = 0
    for (let k = 2; k < pts.length; k++) {
      if (!clear(pts[anchor], pts[k])) { out.push(pts[k - 1]); anchor = k - 1 }
    }
    out.push(pts[pts.length - 1])
    pts = out
    // exact end target
    if (!blocked(to[0], to[1], PLAYER_RADIUS - 0.05)) pts[pts.length - 1] = to
    pts[0] = from
    return pts
  }

  return {
    boxes, bounds, blocked, path,
    move(from, delta) {
      const r = PLAYER_RADIUS
      // axis-separated so the player slides along walls
      let [x, z] = from
      x += delta[0]; [x, z] = resolve(x, z, r)
      z += delta[1]; [x, z] = resolve(x, z, r)
      return [x, z]
    },
  }
}
