/**
 * Data model for a reconstructed apartment interior. A layout is plain data — rooms, walls with
 * openings, furniture placements and camera stations — rendered by a generic engine, so a new
 * apartment type is a new data file (and optionally new furniture components).
 * Plan coordinates: x → east, z → south, metres, origin = NW corner of the apartment shell.
 */

export type RoomKind = 'living' | 'dining' | 'kitchen' | 'bedroom' | 'bathroom' | 'balcony' | 'hall' | 'utility' | 'passage'

export type FloorMaterialKey = 'oak' | 'terrazzo' | 'deck' | 'tile-grey'
export type WallFinish = 'paint' | 'tile-white' | 'tile-beige' | 'terrazzo' | 'stucco'

export interface RoomDef {
  id: string
  name: string
  kind: RoomKind
  /** [x0, z0, x1, z1] — interior clear rectangle. */
  rect: [number, number, number, number]
  floor: FloorMaterialKey
  ceiling: boolean
  blurb: string
  /** Asset ids that visually define this room. */
  referenceAssetIds: string[]
}

export type OpeningKind = 'door' | 'door-closed' | 'sliding' | 'window' | 'archway'

export interface Opening {
  kind: OpeningKind
  /** Start distance along the wall from its `from` point (m). */
  at: number
  width: number
  sill?: number
  head?: number
  /** Door swing relative to the wall normal (south/east = +1). Default +1. */
  swing?: 1 | -1
}

export interface WallDef {
  id: string
  from: [number, number]
  to: [number, number]
  thickness: number
  exterior?: boolean
  openings?: Opening[]
  /** Paint/finish for the two faces: [left of from→to, right of from→to]. */
  finish?: [WallFinish, WallFinish]
  /** Wall height override (e.g. balcony parapet). */
  height?: number
  /** Balcony railing instead of solid wall. */
  railing?: boolean
  railStyle?: 'glass' | 'bars'
}

export interface FurnitureDef {
  id: string
  /** Key in the furniture registry. */
  type: string
  pos: [number, number]
  rot?: number // radians about Y
  props?: Record<string, unknown>
  /** Collision footprint [w, d] in local (pre-rotation) space, centred on pos. Omit for walk-through items. */
  blocks?: [number, number]
}

export interface Station {
  id: string
  roomId: string
  label: string
  pos: [number, number]
  /** Look-at target in plan coords. */
  look: [number, number]
  eye?: number
  fov?: number
  duration?: number
  caption: string
}

export interface Hotspot {
  id: string
  label: string
  pos: [number, number, number]
  goto: string // station id
}

export interface LightDef {
  kind: 'point' | 'spot' | 'rect'
  pos: [number, number, number]
  color?: string
  intensity: number
  distance?: number
  castShadow?: boolean
}

export interface InteriorLayout {
  id: string
  name: string
  /** Shell size, for backdrop placement. */
  size: [number, number]
  wallHeight: number
  rooms: RoomDef[]
  walls: WallDef[]
  furniture: FurnitureDef[]
  stations: Station[]
  hotspots: Hotspot[]
  lights: LightDef[]
  spawn: { pos: [number, number]; look: [number, number] }
  /** Which side the outdoor backdrop sits on. */
  outlook: 'S' | 'N' | 'E' | 'W'
  fidelity: 'reference-matched' | 'plan-only'
  note: string
}
