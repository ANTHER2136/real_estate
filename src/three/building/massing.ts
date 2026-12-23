import type { Apartment, BuildingSpec } from '@/types/property'
import type { InteriorLayout } from '@/types/interior'

/** Layout space (x east, z south from the apartment NW corner) → building space. */
export interface AptTransform {
  rot180: boolean
  toBuilding: (x: number, z: number) => [number, number]
  /** direction vector transform (for wall normals) */
  dir: (x: number, z: number) => [number, number]
}

export function aptTransform(apt: Apartment): AptTransform {
  const fp = apt.footprint
  if (apt.frontage === 'S') {
    return { rot180: false, toBuilding: (x, z) => [fp.x + 0.115 + x, fp.z + z], dir: (x, z) => [x, z] }
  }
  return { rot180: true, toBuilding: (x, z) => [fp.x + fp.w - 0.115 - x, fp.z + fp.d - z], dir: (x, z) => [-x, -z] }
}

export interface Mass {
  id: string
  x0: number
  x1: number
  zFront: number
  zBack: number
  /** highest residential floor index this mass reaches */
  top: number
  color: string
  /** darker fins/pilasters flanking this mass */
  fins?: boolean
}

export const TAUPE = '#b9a283'
export const SAND = '#c7b08f'
export const BROWN = '#8b7360'
export const WHITE = '#e9e2d6'

/**
 * Facade massing derived from the spec — a stepped composition after the supplied render:
 * brown end strips, taupe wings, a projecting sand-coloured central bay.
 */
export function facadeMasses(spec: BuildingSpec): Mass[] {
  const hw = spec.width / 2
  const front = spec.depth / 2 - 0.4
  const cb = 4.5
  const strip = 4
  const n = spec.residentialFloors
  return [
    { id: 'strip-l', x0: -hw, x1: -hw + strip, zFront: front, zBack: -front, top: n - 2, color: BROWN },
    { id: 'wing-l', x0: -hw + strip, x1: -cb, zFront: front, zBack: -front, top: n, color: TAUPE },
    { id: 'bay', x0: -cb, x1: cb, zFront: front + 1.2, zBack: -front - 1.2, top: n, color: SAND, fins: true },
    { id: 'wing-r', x0: cb, x1: hw - strip, zFront: front, zBack: -front, top: n, color: TAUPE },
    { id: 'strip-r', x0: hw - strip, x1: hw, zFront: front, zBack: -front, top: n, color: BROWN },
  ]
}

export interface FacadeOpening {
  kind: 'window' | 'sliding'
  /** centre in building space */
  x: number
  z: number
  y0: number
  y1: number
  width: number
  /** outward normal in building space (unit, axis-aligned) */
  nx: number
  nz: number
}

/** Exterior windows/sliders of an apartment, transformed to building space. */
export function apartmentFacadeOpenings(apt: Apartment, layout: InteriorLayout): FacadeOpening[] {
  const tf = aptTransform(apt)
  const out: FacadeOpening[] = []
  for (const w of layout.walls) {
    if (!w.exterior || !w.openings) continue
    const horizontal = Math.abs(w.to[0] - w.from[0]) >= Math.abs(w.to[1] - w.from[1])
    const fin = w.finish ?? ['paint', 'paint']
    const idx = fin[0] === 'stucco' ? 0 : fin[1] === 'stucco' ? 1 : -1
    if (idx < 0) continue
    const n: [number, number] = horizontal ? [0, idx === 0 ? -1 : 1] : [idx === 0 ? -1 : 1, 0]
    const nb = tf.dir(n[0], n[1])
    for (const o of w.openings) {
      if (o.kind !== 'window' && o.kind !== 'sliding') continue
      const dir = horizontal ? Math.sign(w.to[0] - w.from[0]) : Math.sign(w.to[1] - w.from[1])
      const mid = o.at + o.width / 2
      const lx = horizontal ? w.from[0] + dir * mid : w.from[0]
      const lz = horizontal ? w.from[1] : w.from[1] + dir * mid
      const [bx, bz] = tf.toBuilding(lx, lz)
      out.push({ kind: o.kind, x: bx, z: bz, y0: o.sill ?? 0, y1: o.head ?? (o.kind === 'sliding' ? 2.4 : 2.2), width: o.width, nx: nb[0], nz: nb[1] })
    }
  }
  return out
}

/** Balcony slab rectangle in building space (axis-aligned) + outward normal. */
export function apartmentBalcony(apt: Apartment, layout: InteriorLayout) {
  const room = layout.rooms.find((r) => r.kind === 'balcony')
  if (!room) return null
  const tf = aptTransform(apt)
  const [a, b] = [tf.toBuilding(room.rect[0], room.rect[1]), tf.toBuilding(room.rect[2], room.rect[3])]
  const nrm = tf.dir(0, 1)
  return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]), nx: nrm[0], nz: nrm[1], style: layout.walls.find((w) => w.railing)?.railStyle ?? 'glass' }
}

/** Where a camera should stand to look at an apartment's facade (and where it looks). */
export function apartmentFacadeAnchor(apt: Apartment, layout: InteriorLayout): { look: [number, number, number]; normal: [number, number] } {
  const bal = apartmentBalcony(apt, layout)
  if (!bal) return { look: [apt.footprint.x + apt.footprint.w / 2, 0, apt.footprint.z], normal: [0, apt.frontage === 'S' ? 1 : -1] }
  return { look: [(bal.x0 + bal.x1) / 2, 0, (bal.z0 + bal.z1) / 2], normal: [bal.nx, bal.nz] }
}
