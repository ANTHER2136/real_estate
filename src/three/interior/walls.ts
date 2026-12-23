import type { InteriorLayout, Opening, WallDef } from '@/types/interior'

export const DEFAULT_HEAD: Record<Opening['kind'], number> = { door: 2.1, 'door-closed': 2.1, sliding: 2.4, window: 2.2, archway: 2.25 }

export interface WallPiece {
  /** centre in plan + y, size */
  cx: number; cy: number; cz: number
  w: number; h: number; d: number
  wallId: string
  axis: 'x' | 'z'
  finish: [string, string]
  /** exterior stucco face index (0|1) — used for skirting decisions */
  kind: 'solid' | 'sill' | 'head'
  exterior: boolean
}

export interface Placed { opening: Opening; wall: WallDef; axis: 'x' | 'z'; cx: number; cz: number; sill: number; head: number; width: number; t: number; dir: 1 | -1 }

export interface BuiltWalls {
  pieces: WallPiece[]
  openings: Placed[]
  /** notch fillers for outside L-corners: [cx, cz, w, d] */
  corners: { cx: number; cz: number; w: number; d: number }[]
}

const axisOf = (w: WallDef): 'x' | 'z' => (Math.abs(w.to[0] - w.from[0]) >= Math.abs(w.to[1] - w.from[1]) ? 'x' : 'z')

/** Cut every wall around its openings into solid / sill / lintel boxes. Pure data → easy to test. */
export function buildWalls(layout: InteriorLayout): BuiltWalls {
  const H = layout.wallHeight
  const pieces: WallPiece[] = []
  const openings: Placed[] = []

  for (const w of layout.walls) {
    if (w.railing) continue
    const axis = axisOf(w)
    const a = axis === 'x' ? w.from[0] : w.from[1]
    const b = axis === 'x' ? w.to[0] : w.to[1]
    const dir: 1 | -1 = b >= a ? 1 : -1
    const L = Math.abs(b - a)
    const fixed = axis === 'x' ? w.from[1] : w.from[0]
    const t = w.thickness
    const finish = (w.finish ?? ['paint', 'paint']) as [string, string]
    const ops = [...(w.openings ?? [])].sort((p, q) => p.at - q.at)

    const push = (s0: number, s1: number, y0: number, y1: number, kind: WallPiece['kind']) => {
      if (s1 - s0 < 1e-3 || y1 - y0 < 1e-3) return
      const mid = a + dir * (s0 + s1) / 2
      const len = s1 - s0
      pieces.push({
        cx: axis === 'x' ? mid : fixed, cz: axis === 'x' ? fixed : mid, cy: (y0 + y1) / 2,
        w: axis === 'x' ? len : t, d: axis === 'x' ? t : len, h: y1 - y0,
        wallId: w.id, axis, finish, kind, exterior: !!w.exterior,
      })
    }

    let cursor = 0
    for (const o of ops) {
      const sill = o.sill ?? 0
      const head = o.head ?? DEFAULT_HEAD[o.kind]
      push(cursor, o.at, 0, H, 'solid')
      push(o.at, o.at + o.width, 0, sill, 'sill')
      push(o.at, o.at + o.width, head, H, 'head')
      const mid = a + dir * (o.at + o.width / 2)
      openings.push({ opening: o, wall: w, axis, cx: axis === 'x' ? mid : fixed, cz: axis === 'x' ? fixed : mid, sill, head, width: o.width, t, dir })
      cursor = o.at + o.width
    }
    push(cursor, L, 0, H, 'solid')
  }

  // outside L-corner notch fillers between two perpendicular exterior walls sharing an endpoint
  const corners: BuiltWalls['corners'] = []
  const ext = layout.walls.filter((w) => w.exterior)
  const rects = layout.walls.filter((w) => !w.railing).map(wallRect)
  const seen = new Set<string>()
  for (const A of ext) {
    for (const B of ext) {
      if (A === B || axisOf(A) === axisOf(B)) continue
      for (const pa of [A.from, A.to]) {
        for (const pb of [B.from, B.to]) {
          if (Math.abs(pa[0] - pb[0]) > 1e-6 || Math.abs(pa[1] - pb[1]) > 1e-6) continue
          const key = `${pa[0]},${pa[1]}`
          if (seen.has(key + A.id + B.id) || seen.has(key + B.id + A.id)) continue
          seen.add(key + A.id + B.id)
          const other = pa === A.from ? A.to : A.from
          const otherB = pb === B.from ? B.to : B.from
          const horiz = axisOf(A) === 'x' ? A : B
          const vert = axisOf(A) === 'x' ? B : A
          const hOther = horiz === A ? other : otherB
          const vOther = vert === A ? other : otherB
          const dA = Math.sign(hOther[0] - pa[0]) // direction the horizontal wall runs from P
          const dB = Math.sign(vOther[1] - pa[1])
          const nw = vert.thickness / 2, nd = horiz.thickness / 2
          const cx = pa[0] - dA * nw / 2, cz = pa[1] - dB * nd / 2
          // skip if any other wall already covers the notch centre
          const covered = rects.some((r) => cx > r.x0 + 1e-4 && cx < r.x1 - 1e-4 && cz > r.z0 + 1e-4 && cz < r.z1 - 1e-4)
          if (!covered) corners.push({ cx, cz, w: nw, d: nd })
        }
      }
    }
  }
  return { pieces, openings, corners }
}

export function wallRect(w: WallDef) {
  const t = w.thickness / 2
  return {
    x0: Math.min(w.from[0], w.to[0]) - (axisOf(w) === 'z' ? t : 0), x1: Math.max(w.from[0], w.to[0]) + (axisOf(w) === 'z' ? t : 0),
    z0: Math.min(w.from[1], w.to[1]) - (axisOf(w) === 'x' ? t : 0), z1: Math.max(w.from[1], w.to[1]) + (axisOf(w) === 'x' ? t : 0),
  }
}
