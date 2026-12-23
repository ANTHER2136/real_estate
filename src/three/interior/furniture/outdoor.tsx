import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { M } from '@/three/materials/materials'
import { Bx, Cyl, G, Sph, num, seeded, type FurnitureProps } from './kit'

export function BistroTable() {
  return (
    <G>
      <Cyl r={0.36} h={0.03} p={[0, 0.72, 0]} m={M.charcoal()} seg={36} />
      <Cyl r={0.025} h={0.7} p={[0, 0.36, 0]} m={M.charcoal()} seg={10} />
      <Cyl r={0.22} rb={0.24} h={0.03} p={[0, 0.015, 0]} m={M.charcoal()} seg={30} />
      {/* iced drink, bottle, candle jar */}
      <Cyl r={0.035} rb={0.03} h={0.1} p={[0.1, 0.785, 0.08]} m={M.solid('#a8542a', 0.2)} seg={14} />
      <Cyl r={0.026} h={0.22} p={[-0.1, 0.84, -0.05]} m={M.solid('#4a2b16', 0.3)} seg={12} />
      <Cyl r={0.04} h={0.07} p={[0.0, 0.765, -0.14]} m={M.solid('#f0e0b8', 0.2)} seg={14} />
    </G>
  )
}

/** Woven rattan lounge chair; faces +z, back at −z. */
export function RattanChair() {
  const rat = M.rattan()
  return (
    <G>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
        <Cyl key={`${sx}${sz}`} r={0.012} rb={0.01} h={0.42} p={[sx * 0.25, 0.21, sz * 0.22]} rot={[sz * 0.09, 0, -sx * 0.09]} m={M.charcoal()} seg={8} />
      )))}
      <Bx s={[0.6, 0.07, 0.55]} p={[0, 0.43, 0]} m={rat} round={0.03} />
      <Bx s={[0.52, 0.11, 0.48]} p={[0, 0.5, 0.01]} m={M.fabric('#e7dfd0')} round={0.045} />
      {/* curved woven back shell */}
      <mesh position={[0, 0.72, -0.01]} castShadow receiveShadow material={rat}>
        <cylinderGeometry args={[0.32, 0.32, 0.5, 28, 1, true, Math.PI * 0.72, Math.PI * 0.56 + 0.8]} />
      </mesh>
      <Bx s={[0.46, 0.34, 0.1]} p={[0, 0.72, -0.2]} r={[-0.22, 0, 0]} m={M.fabric('#ebe4d6')} round={0.05} />
      {/* arms */}
      {[-1, 1].map((sx) => <Bx key={sx} s={[0.05, 0.05, 0.42]} p={[sx * 0.29, 0.62, 0.02]} m={rat} round={0.02} />)}
    </G>
  )
}

export function Planter(p: FurnitureProps) {
  const w = num(p.w, 0.5), d = num(p.d, 0.4)
  const ref = useRef<THREE.InstancedMesh>(null)
  const count = 14
  const data = useMemo(() => {
    const R = seeded(Math.round((w + d) * 1000))
    return Array.from({ length: count }, () => ({ x: (R() - 0.5) * w * 0.8, z: (R() - 0.5) * d * 0.8, y: 0.32 + R() * 0.2, s: 0.09 + R() * 0.07, g: ['#3f6d3a', '#4f7c3f', '#2f5a33', '#5f8a45'][(R() * 4) | 0] }))
  }, [w, d])
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D(), c = new THREE.Color()
    data.forEach((e, i) => {
      o.position.set(e.x, e.y, e.z); o.scale.set(e.s, e.s * 0.85, e.s); o.updateMatrix()
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(e.g))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [data])
  return (
    <G>
      <Bx s={[w, 0.3, d]} p={[0, 0.15, 0]} m={M.solid('#cfc6b6', 0.8)} round={0.02} />
      <Bx s={[w - 0.04, 0.012, d - 0.04]} p={[0, 0.3, 0]} m={M.soil()} shadow={false} />
      <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.7} />
      </instancedMesh>
    </G>
  )
}

/** Festoon string lights between two points (ABSOLUTE plan coordinates). */
export function StringLights(p: FurnitureProps) {
  const from = p.from as [number, number], to = p.to as [number, number]
  const y = num(p.y, 2.05), sag = num(p.sag, 0.25), count = num(p.count, 12)
  const { curve, pts } = useMemo(() => {
    const a = new THREE.Vector3(from[0], y, from[1]), b = new THREE.Vector3(to[0], y, to[1])
    const mid = a.clone().lerp(b, 0.5).setY(y - sag)
    const curve = new THREE.QuadraticBezierCurve3(a, mid.clone().setY(y - sag * 2), b)
    return { curve, pts: Array.from({ length: count }, (_, i) => curve.getPoint((i + 0.5) / count)) }
  }, [from, to, y, sag, count])
  return (
    <group>
      <mesh castShadow={false}>
        <tubeGeometry args={[curve, 40, 0.004, 5, false]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.7} />
      </mesh>
      {pts.map((q, i) => (
        <group key={i} position={q}>
          <Sph r={0.028} p={[0, -0.045, 0]} m={M.ledGlow()} shadow={false} />
        </group>
      ))}
      {[0.25, 0.5, 0.75].map((t) => {
        const q = curve.getPoint(t)
        return <pointLight key={t} position={[q.x, q.y - 0.08, q.z]} intensity={0.9} distance={2.4} color="#ffcf8a" />
      })}
    </group>
  )
}
