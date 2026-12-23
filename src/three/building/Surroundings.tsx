import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useAppStore } from '@/store/useAppStore'
import { M } from '@/three/materials/materials'
import { Acc } from './floorGeometry'

const rnd = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function colored(g: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color)
  const ng = g.index ? g.toNonIndexed() : g
  ng.deleteAttribute('uv')
  const n = ng.attributes.position.count
  const arr = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b }
  ng.setAttribute('color', new THREE.BufferAttribute(arr, 3))
  return ng
}

function treeGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const trunk = new THREE.CylinderGeometry(0.16, 0.26, 3.4, 7); trunk.translate(0, 1.7, 0)
  parts.push(colored(trunk, '#5a4430'))
  const R = rnd(3)
  const greens = ['#3c6b34', '#4a7a3a', '#335c2e']
  for (let i = 0; i < 5; i++) {
    const s = 1.6 + R() * 1.1
    const b = new THREE.IcosahedronGeometry(s, 1)
    b.translate((R() - 0.5) * 2.4, 4.0 + R() * 2.2, (R() - 0.5) * 2.4)
    parts.push(colored(b, greens[i % 3]))
  }
  return mergeGeometries(parts)!
}

function palmGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const trunk = new THREE.CylinderGeometry(0.13, 0.2, 4.6, 6); trunk.translate(0, 2.3, 0)
  parts.push(colored(trunk, '#7a6347'))
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    const f = new THREE.ConeGeometry(0.34, 2.8, 4)
    f.rotateZ(Math.PI / 2 + 0.55)
    f.translate(1.35, 0, 0)
    f.rotateY(a)
    f.translate(0, 4.75, 0)
    parts.push(colored(f, i % 2 ? '#4f8a3b' : '#3d7330'))
  }
  return mergeGeometries(parts)!
}

function Instanced({ geo, spots, mat }: { geo: THREE.BufferGeometry; spots: { x: number; z: number; s: number; r: number }[]; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    spots.forEach((p, i) => { o.position.set(p.x, 0, p.z); o.rotation.y = p.r; o.scale.setScalar(p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
    m.instanceMatrix.needsUpdate = true
  }, [spots])
  return <instancedMesh ref={ref} args={[geo, mat, spots.length]} castShadow receiveShadow frustumCulled={false} />
}

export default function Surroundings() {
  const spec = useAppStore((s) => s.project.building)
  const hw = spec.width / 2 + 1.6, hd = spec.depth / 2 + 1.3

  const tree = useMemo(treeGeometry, [])
  const palm = useMemo(palmGeometry, [])
  const treeMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), [])

  const trees = useMemo(() => {
    const R = rnd(7), out: { x: number; z: number; s: number; r: number }[] = []
    for (let i = 0; i < 70; i++) {
      const side = R()
      const x = (R() - 0.5) * 220, z = side < 0.5 ? -hd - 6 - R() * 45 : hd + 22 + R() * 30
      if (Math.abs(x) < hw + 4 && z > 0 && z < hd + 22) continue
      out.push({ x, z, s: 0.8 + R() * 0.7, r: R() * 6 })
    }
    // framing trees (like the render): large at far left / right foreground
    out.push({ x: -52, z: hd + 28, s: 2.1, r: 0 }, { x: 54, z: hd + 26, s: 2.3, r: 1 }, { x: -30, z: hd + 20, s: 1.2, r: 2 }, { x: 31, z: hd + 22, s: 1.3, r: 3 })
    return out
  }, [hd, hw])

  const palms = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ x: -14 + i * 5, z: hd + 5.2, s: 1, r: i * 0.9 })), [hd])

  const shrubs = useMemo(() => {
    const R = rnd(11), out: { x: number; z: number; s: number; r: number }[] = []
    for (let i = 0; i < 36; i++) out.push({ x: -34 + i * 1.9 + R(), z: hd + 8.2 + R() * 1.4, s: 0.5 + R() * 0.5, r: R() * 6 })
    return out
  }, [hd])
  const shrubGeo = useMemo(() => { const g = new THREE.IcosahedronGeometry(1, 1); g.translate(0, 0.7, 0); return colored(g, '#4b7a3a') }, [])

  const cars = useMemo(() => {
    const a = new Acc()
    const car = (x: number, z: number, c: string, rot: number) => {
      const body = new THREE.BoxGeometry(4.2, 0.8, 1.8)
      body.translate(0, 0.65, 0)
      const cab = new THREE.BoxGeometry(2.3, 0.7, 1.6)
      cab.translate(-0.2, 1.3, 0)
      const g = mergeGeometries([colored(body, c), colored(cab, '#222a33')])!
      g.rotateY(rot); g.translate(x, 0, z)
      a.add(g, '#ffffff')
    }
    car(-28, hd + 12.5, '#3b82b5', 0)
    car(2, hd + 14.5, '#7a2e30', Math.PI)
    car(24, hd + 13, '#202731', Math.PI)
    const g = a.build()!
    return g
  }, [hd])

  // distant towers (silhouettes) + facade texture
  const towers = useMemo(() => {
    const R = rnd(21)
    const tex = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256
      const g = c.getContext('2d')!
      g.fillStyle = '#c8d3e0'; g.fillRect(0, 0, 128, 256)
      for (let y = 6; y < 256; y += 12) for (let x = 6; x < 128; x += 12) { g.fillStyle = R() < 0.4 ? '#ffe6a8' : '#7b8da3'; g.fillRect(x, y, 7, 7) }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t
    })()
    return { tex, list: [[-95, -10, 22, 80, 20], [-120, -60, 24, 110, 24], [100, -20, 24, 90, 22], [125, 30, 22, 70, 20], [-80, -90, 26, 100, 26], [70, -100, 24, 85, 22], [0, -150, 30, 120, 26]] as number[][] }
  }, [])

  const dusk = useAppStore((s) => s.timeOfDay) === 'dusk'
  const towerMat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(() => { if (towerMat.current) towerMat.current.color.set(dusk ? '#9fb0c6' : '#d8e2ee') })

  return (
    <group>
      {/* lawn + site */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <primitive object={(() => { const m = M.grass().clone() as THREE.MeshStandardMaterial; if (m.map) { m.map = m.map.clone(); m.map.repeat.set(60, 60); m.map.needsUpdate = true } return m })()} attach="material" />
      </mesh>
      {/* road + pavement */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.0, hd + 16]} receiveShadow>
        <planeGeometry args={[400, 9]} />
        <primitive object={(() => { const m = M.asphalt().clone() as THREE.MeshStandardMaterial; if (m.map) { m.map = m.map.clone(); m.map.repeat.set(40, 1); m.map.needsUpdate = true } return m })()} attach="material" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, hd + 16]}>
        <planeGeometry args={[400, 0.18]} />
        <meshBasicMaterial color="#d9d3c0" />
      </mesh>
      <mesh position={[0, 0.08, hd + 9.2]} receiveShadow>
        <boxGeometry args={[400, 0.16, 4.2]} />
        <meshStandardMaterial color="#8d8a82" roughness={0.95} />
      </mesh>
      {/* forecourt */}
      <mesh position={[-2, 0.06, hd + 4]} receiveShadow>
        <boxGeometry args={[hw * 2 + 8, 0.12, 8.5]} />
        <meshStandardMaterial color="#a39c8e" roughness={0.9} />
      </mesh>

      <Instanced geo={tree} spots={trees} mat={treeMat} />
      <Instanced geo={palm} spots={palms} mat={treeMat} />
      <Instanced geo={shrubGeo} spots={shrubs} mat={treeMat} />
      <mesh geometry={cars} castShadow>
        <meshStandardMaterial vertexColors roughness={0.35} metalness={0.4} />
      </mesh>

      {/* lamp posts */}
      {[-24, -8, 8, 24].map((x) => (
        <group key={x} position={[x, 0, hd + 11.6]}>
          <mesh position={[0, 3.3, 0]} castShadow><cylinderGeometry args={[0.06, 0.09, 6.6, 8]} /><meshStandardMaterial color="#2a2c2e" roughness={0.5} metalness={0.6} /></mesh>
          <mesh position={[0, 6.6, 0.5]}><sphereGeometry args={[0.28, 12, 8]} /><meshBasicMaterial color="#ffe3a8" toneMapped={false} /></mesh>
        </group>
      ))}

      {/* gate pier (right of the site, as in the render) */}
      <mesh position={[hw + 9, 1.2, hd + 3]} castShadow><boxGeometry args={[0.8, 2.4, 0.8]} /><meshStandardMaterial color="#a89572" roughness={0.9} /></mesh>

      {/* background skyline silhouettes */}
      {towers.list.map(([x, z, w, h, d], i) => (
        <mesh key={i} position={[x * 1.9, h / 2 - 2, z * 1.9 - 40]}>
          <boxGeometry args={[w, h, d]} />
          <meshBasicMaterial ref={i === 0 ? towerMat : undefined} map={towers.tex} color="#9fb0c6" fog />
        </mesh>
      ))}
    </group>
  )
}
