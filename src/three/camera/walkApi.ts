/**
 * Shared, non-reactive walk-through state. The R3F controller owns the numbers (they change every
 * frame so they must not live in React state); the UI talks to it through this small API.
 */
export interface WalkApi {
  /** Auto-walk (collision-aware path) to a station; cancels any previous move. */
  goToStation: (id: string, opts?: { instant?: boolean }) => void
  /** Place the player at a layout position facing a point. */
  teleport: (pos: [number, number], look: [number, number]) => void
  /** Scroll-driven tour progress 0..1 along all stations. */
  setScrollProgress: (p: number) => void
  stop: () => void
}

export const walk = {
  x: 0, z: 0, yaw: 0, pitch: 0, eye: 1.62, fov: 68,
  moving: false, // true while an automated move is running
  api: null as WalkApi | null,
  /** Fired when an automated move arrives at a station. */
  onArrive: null as ((id: string) => void) | null,
}
