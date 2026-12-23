import gsap from 'gsap'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

export type V3 = [number, number, number]

export interface FlightTarget {
  pos: V3
  target: V3
  fov?: number
}

let current: gsap.core.Timeline | null = null

/** Cancels any in-flight exterior camera tween. Safe to call repeatedly. */
export function killFlight() {
  if (current) { current.kill(); current = null }
}

/**
 * Smoothly moves the camera + orbit target. Position and target share one eased parameter; `arc`
 * lifts the camera mid-flight so long moves read as a crane shot rather than a slide.
 * Starting a new flight always cancels the previous one (no overlapping animations).
 */
export function flyTo(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControlsImpl | null,
  to: FlightTarget,
  o: { duration: number; ease?: string; arc?: number; onComplete?: () => void; reduced?: boolean },
): gsap.core.Timeline {
  killFlight()
  const p0 = camera.position.clone()
  const t0 = controls ? controls.target.clone() : new THREE.Vector3()
  const p1 = new THREE.Vector3(...to.pos)
  const t1 = new THREE.Vector3(...to.target)
  const f0 = camera.fov
  const f1 = to.fov ?? f0
  const st = { t: 0 }
  const apply = (k: number) => {
    camera.position.lerpVectors(p0, p1, k)
    camera.position.y += Math.sin(Math.PI * k) * (o.arc ?? 0)
    const tt = new THREE.Vector3().lerpVectors(t0, t1, k)
    if (controls) { controls.target.copy(tt); controls.update() } else camera.lookAt(tt)
    if (f1 !== f0) { camera.fov = f0 + (f1 - f0) * k; camera.updateProjectionMatrix() }
  }
  const tl = gsap.timeline({ onComplete: () => { current = null; o.onComplete?.() } })
  if (o.reduced) { apply(1); tl.set({}, {}, 0).call(() => o.onComplete?.()); current = null; return tl }
  tl.to(st, { t: 1, duration: o.duration, ease: o.ease ?? 'power3.inOut', onUpdate: () => apply(st.t) })
  current = tl
  return tl
}

export const toV3 = (a: number[]): V3 => [a[0], a[1], a[2]]
