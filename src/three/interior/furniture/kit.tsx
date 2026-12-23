import { RoundedBox } from '@react-three/drei'
import type { ReactNode } from 'react'
import * as THREE from 'three'

type V3 = [number, number, number]
type Mat = THREE.Material

/** Shorthand mesh primitives. `p` is the CENTRE of the primitive. */
export function Bx({ s, p = [0, 0, 0], m, r, round, shadow = true }: { s: V3; p?: V3; m: Mat; r?: V3; round?: number; shadow?: boolean }) {
  if (round) {
    return (
      <RoundedBox args={s} radius={Math.min(round, Math.min(...s) / 2 - 0.001)} smoothness={3} position={p} rotation={r} material={m as THREE.Material} castShadow={shadow} receiveShadow />
    )
  }
  return (
    <mesh position={p} rotation={r} material={m} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  )
}

export function Cyl({ r, rb, h, p = [0, 0, 0], m, rot, seg = 24, open, shadow = true }: { r: number; rb?: number; h: number; p?: V3; m: Mat; rot?: V3; seg?: number; open?: boolean; shadow?: boolean }) {
  return (
    <mesh position={p} rotation={rot} material={m} castShadow={shadow} receiveShadow>
      <cylinderGeometry args={[r, rb ?? r, h, seg, 1, open]} />
    </mesh>
  )
}

export function Sph({ r, p = [0, 0, 0], m, s = [1, 1, 1], shadow = true }: { r: number; p?: V3; m: Mat; s?: V3; shadow?: boolean }) {
  return (
    <mesh position={p} scale={s} material={m} castShadow={shadow} receiveShadow>
      <sphereGeometry args={[r, 20, 14]} />
    </mesh>
  )
}

export function G({ p = [0, 0, 0], r = 0, children }: { p?: V3; r?: number; children: ReactNode }) {
  return <group position={p} rotation-y={r}>{children}</group>
}

/** deterministic pseudo-random for decor scatter */
export const seeded = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type FurnitureProps = Record<string, unknown>
export const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d)
export const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d)
