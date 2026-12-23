import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useAppStore } from '@/store/useAppStore'
import { M } from '@/three/materials/materials'
import { glow } from '@/three/materials/textures'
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

/** Alpha-masked high-detail botanical leaf cluster texture (replaces smooth plastic sphere blobs). */
function foliageLeafTexture() {
  const S = 512, R = rnd(314)
  const c = document.createElement('canvas'); c.width = S; c.height = S
  const g = c.getContext('2d')!
  g.clearRect(0, 0, S, S)
  const cx = S / 2, cy = S / 2
  // 280 overlapping organic botanical leaves with shadow core & sunlit crown rim
  for (let i = 0; i < 280; i++) {
    const ang = R() * Math.PI * 2
    const rad = Math.pow(R(), 0.62) * (S * 0.42)
    const lx = cx + Math.cos(ang) * rad
    const ly = cy + Math.sin(ang) * rad * 0.92
    const heightRatio = 1 - ly / S // 1 at top (sunlit), 0 at bottom (deep shadow)
    const rx = 11 + R() * 14, ry = 5 + R() * 7
    const rBase = 28 + heightRatio * 44 + (R() - 0.5) * 18
    const gBase = 56 + heightRatio * 68 + (R() - 0.5) * 24
    const bBase = 24 + heightRatio * 26 + (R() - 0.5) * 12
    g.save()
    g.translate(lx, ly)
    g.rotate(R() * Math.PI * 2)
    g.fillStyle = `rgb(${Math.max(12, rBase | 0)},${Math.max(24, gBase | 0)},${Math.max(10, bBase | 0)})`
    g.beginPath()
    g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Organic multi-branch botanical tree trunk geometry (paired with alpha-masked crossed foliage canopies). */
function treeTrunkGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const trunk = new THREE.CylinderGeometry(0.14, 0.3, 3.8, 8); trunk.translate(0, 1.9, 0)
  parts.push(colored(trunk, '#463423'))
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2 + 0.35
    const br = new THREE.CylinderGeometry(0.055, 0.12, 2.2, 6)
    br.rotateZ(0.48); br.rotateY(ang); br.translate(Math.cos(ang) * 0.5, 3.55, Math.sin(ang) * 0.5)
    parts.push(colored(br, '#4d3a28'))
  }
  return mergeGeometries(parts)!
}

/** Crossed multi-angle botanical canopy cards (natural feathery silhouette from every camera angle). */
function treeCanopyGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const planes: [number, number, number, number, number, number][] = [
    [0, 5.1, 0, 5.6, 5.2, 0],
    [0, 5.1, 0, 5.6, 5.2, Math.PI / 3],
    [0, 5.1, 0, 5.6, 5.2, (2 * Math.PI) / 3],
    [0.85, 4.4, 0.6, 4.0, 3.6, 0.4],
    [-0.85, 4.5, -0.5, 4.0, 3.6, 1.8],
    [0, 6.2, 0, 3.8, 3.2, 0.9],
  ]
  for (const [x, y, z, w, h, ry] of planes) {
    const p = new THREE.PlaneGeometry(w, h)
    p.rotateY(ry)
    p.translate(x, y, z)
    parts.push(p)
  }
  return mergeGeometries(parts)!
}

/** Architectural palm with slender segmented trunk & gracefully arched fronds. */
function palmGeometry() {
  const parts: THREE.BufferGeometry[] = []
  for (let s = 0; s < 5; s++) {
    const seg = new THREE.CylinderGeometry(0.16 - s * 0.015, 0.19 - s * 0.015, 1.0, 7)
    seg.translate(s * 0.05, 0.5 + s * 0.96, 0)
    parts.push(colored(seg, s % 2 ? '#6e5840' : '#7b644a'))
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2
    const droop = i % 2 ? 0.52 : 0.34
    const inner = new THREE.ConeGeometry(0.26, 1.7, 4)
    inner.rotateZ(Math.PI / 2 + droop); inner.translate(0.9, 0.1, 0); inner.rotateY(a); inner.translate(0.2, 5.1, 0)
    parts.push(colored(inner, '#3c6e2f'))
    const tip = new THREE.ConeGeometry(0.18, 1.5, 4)
    tip.rotateZ(Math.PI / 2 + droop + 0.42); tip.translate(2.05, -0.32, 0); tip.rotateY(a); tip.translate(0.2, 5.1, 0)
    parts.push(colored(tip, '#4e863b'))
  }
  return mergeGeometries(parts)!
}

/** Builds a single detailed multi-part vehicle (sedan or SUV) centered at local origin, facing +X. */
function buildSingleCar(color: string, suv = false) {
  const gParts: THREE.BufferGeometry[] = []
  const bodyLen = suv ? 4.55 : 4.3
  const cabLen = suv ? 2.75 : 2.15
  const cabH = suv ? 0.68 : 0.54
  const cabOffX = suv ? -0.35 : -0.22

  // lower sculpted chassis
  const lower = new THREE.BoxGeometry(bodyLen, 0.58, 1.84); lower.translate(0, 0.58, 0)
  gParts.push(colored(lower, color))
  // dark front grille & bumpers
  const grille = new THREE.BoxGeometry(0.1, 0.32, 1.36); grille.translate(bodyLen / 2 + 0.02, 0.52, 0)
  gParts.push(colored(grille, '#1a1c1e'))
  // tinted greenhouse cabin
  const cab = new THREE.BoxGeometry(cabLen, cabH, 1.58); cab.translate(cabOffX, 0.86 + cabH / 2, 0)
  gParts.push(colored(cab, '#1a232d'))
  // body-colored roof cap
  const roof = new THREE.BoxGeometry(cabLen - 0.35, 0.08, 1.5); roof.translate(cabOffX, 0.86 + cabH + 0.03, 0)
  gParts.push(colored(roof, color))
  // 4 wheels + metallic alloy hubs
  for (const wx of [-1.32, 1.32]) {
    for (const wz of [-0.9, 0.9]) {
      const tire = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14)
      tire.rotateX(Math.PI / 2); tire.translate(wx, 0.34, wz)
      gParts.push(colored(tire, '#161719'))
      const rim = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10)
      rim.rotateX(Math.PI / 2); rim.translate(wx, 0.34, wz)
      gParts.push(colored(rim, '#c2c7cd'))
    }
  }

  // headlights (+X front) & taillights (-X rear)
  const lParts: THREE.BufferGeometry[] = []
  for (const lz of [-0.62, 0.62]) {
    const head = new THREE.BoxGeometry(0.08, 0.16, 0.34); head.translate(bodyLen / 2 + 0.02, 0.64, lz)
    lParts.push(colored(head, '#fff6d8'))
    const tail = new THREE.BoxGeometry(0.08, 0.14, 0.36); tail.translate(-bodyLen / 2 - 0.02, 0.66, lz)
    lParts.push(colored(tail, '#ee3928'))
  }

  return { body: mergeGeometries(gParts)!, lights: mergeGeometries(lParts)! }
}

interface TrafficCarDef {
  id: string
  color: string
  suv: boolean
  laneZ: number
  dir: 1 | -1
  speed: number
  startX: number
}

const ROAD_SPAN = 155 // cars loop seamlessly between -155 and +155

/** Continuous two-way moving traffic along the avenue in front of the building. */
function MovingTraffic({ hd, dusk, lampGlow }: { hd: number; dusk: boolean; lampGlow: THREE.Texture }) {
  const cars = useMemo<TrafficCarDef[]>(() => [
    // Near lane — eastbound (+X), evenly spaced so cars never overlap
    { id: 'e1', color: '#366f9e', suv: false, laneZ: hd + 13.0, dir: 1, speed: 11.2, startX: -120 },
    { id: 'e2', color: '#d9d4cb', suv: true,  laneZ: hd + 13.0, dir: 1, speed: 11.2, startX: -42 },
    { id: 'e3', color: '#2b323d', suv: false, laneZ: hd + 13.0, dir: 1, speed: 11.2, startX: 34 },
    { id: 'e4', color: '#9c8c74', suv: true,  laneZ: hd + 13.0, dir: 1, speed: 11.2, startX: 112 },
    // Far lane — westbound (-X), slightly different natural cruising speed
    { id: 'w1', color: '#6e282d', suv: false, laneZ: hd + 17.4, dir: -1, speed: 12.6, startX: 130 },
    { id: 'w2', color: '#202731', suv: true,  laneZ: hd + 17.4, dir: -1, speed: 12.6, startX: 52 },
    { id: 'w3', color: '#c4c9cf', suv: false, laneZ: hd + 17.4, dir: -1, speed: 12.6, startX: -26 },
    { id: 'w4', color: '#3b4a42', suv: true,  laneZ: hd + 17.4, dir: -1, speed: 12.6, startX: -104 },
  ], [hd])

  const meshes = useMemo(() => cars.map((c) => buildSingleCar(c.color, c.suv)), [cars])
  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.58, envMapIntensity: 1.35 }), [])
  const lightMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), [])
  const headBeamMat = useMemo(() => new THREE.MeshBasicMaterial({
    map: lampGlow, color: '#ffe5a8', transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }), [lampGlow])
  const tailBeamMat = useMemo(() => new THREE.MeshBasicMaterial({
    map: lampGlow, color: '#ff4433', transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }), [lampGlow])

  const refs = useRef<(THREE.Group | null)[]>([])
  const xs = useRef<number[]>(cars.map((c) => c.startX))

  useFrame((_, dtRaw) => {
    const s = useAppStore.getState()
    if (s.stage === 'interior' || s.reducedMotion) return
    const dt = Math.min(dtRaw, 0.05)
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]
      let x = xs.current[i] + c.dir * c.speed * dt
      if (c.dir === 1 && x > ROAD_SPAN) x -= ROAD_SPAN * 2
      else if (c.dir === -1 && x < -ROAD_SPAN) x += ROAD_SPAN * 2
      xs.current[i] = x
      const g = refs.current[i]
      if (g) g.position.x = x
    }
  })

  return (
    <group>
      {cars.map((c, i) => (
        <group
          key={c.id}
          ref={(el) => { refs.current[i] = el }}
          position={[c.startX, 0, c.laneZ]}
          rotation-y={c.dir === 1 ? 0 : Math.PI}
        >
          <mesh geometry={meshes[i].body} material={bodyMat} castShadow receiveShadow />
          <mesh geometry={meshes[i].lights} material={lightMat} />
          {dusk && (
            <>
              {/* moving headlight beam projected onto the asphalt ahead of each car */}
              <mesh rotation-x={-Math.PI / 2} position={[5.6, 0.04, 0]} material={headBeamMat}>
                <planeGeometry args={[7.2, 2.9]} />
              </mesh>
              {/* subtle red taillight reflection pool behind each car */}
              <mesh rotation-x={-Math.PI / 2} position={[-3.4, 0.04, 0]} material={tailBeamMat}>
                <planeGeometry args={[3.0, 2.1]} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  )
}

/** Loads the real photographic distant high-rise tower facade extracted from ddsr-heights.webp. */
function skylineTexture() {
  const t = new THREE.TextureLoader().load('/assets/textures/skyline-tower-real.webp')
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Subtle courtyard stone paver texture. */
function paverTexture() {
  const S = 256, R = rnd(97)
  const c = document.createElement('canvas'); c.width = S; c.height = S
  const g = c.getContext('2d')!
  g.fillStyle = '#8b8375'; g.fillRect(0, 0, S, S)
  const cols = 4, rows = 8, cw = S / cols, rh = S / rows
  for (let r = 0; r < rows; r++) {
    for (let q = -1; q <= cols; q++) {
      const off = r % 2 ? cw / 2 : 0
      const v = 0.92 + R() * 0.16
      g.fillStyle = `rgb(${(162 * v) | 0},${(152 * v) | 0},${(138 * v) | 0})`
      g.fillRect(q * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 4); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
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
  const hw = spec.width / 2 + 1.8, hd = spec.depth / 2 + 1.5

  const treeTrunk = useMemo(treeTrunkGeometry, [])
  const treeCanopy = useMemo(treeCanopyGeometry, [])
  const leafTex = useMemo(foliageLeafTexture, [])
  const canopyMat = useMemo(() => new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.38, roughness: 0.86, side: THREE.DoubleSide }), [leafTex])
  const palm = useMemo(palmGeometry, [])
  const treeMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), [])
  const paverTex = useMemo(paverTexture, [])
  const lampGlow = useMemo(() => glow(), [])

  const trees = useMemo(() => {
    const R = rnd(7), out: { x: number; z: number; s: number; r: number }[] = []
    for (let i = 0; i < 75; i++) {
      const side = R()
      const x = (R() - 0.5) * 230, z = side < 0.5 ? -hd - 7 - R() * 50 : hd + 23 + R() * 35
      if (Math.abs(x) < hw + 5 && z > 0 && z < hd + 23) continue
      out.push({ x, z, s: 0.85 + R() * 0.75, r: R() * 6 })
    }
    // foreground framing trees matching ddsr-heights.webp composition
    out.push(
      { x: -50, z: hd + 28, s: 2.1, r: 0.4 },
      { x: 52, z: hd + 26, s: 2.2, r: 1.2 },
      { x: -30, z: hd + 20, s: 1.25, r: 2.1 },
      { x: 32, z: hd + 21, s: 1.35, r: 3.0 },
    )
    return out
  }, [hd, hw])

  const palms = useMemo(() => Array.from({ length: 8 }, (_, i) => ({ x: -16 + i * 4.6, z: hd + 5.2, s: 0.95, r: i * 1.1 })), [hd])

  const shrubs = useMemo(() => {
    const R = rnd(11), out: { x: number; z: number; s: number; r: number }[] = []
    for (let i = 0; i < 42; i++) out.push({ x: -38 + i * 1.85 + R() * 0.4, z: hd + 8.6 + R() * 1.2, s: 0.45 + R() * 0.45, r: R() * 6 })
    // landscaped foreground median hedge along road edge
    for (let i = 0; i < 28; i++) out.push({ x: -34 + i * 2.5, z: hd + 20.6, s: 0.55 + R() * 0.25, r: R() * 6 })
    return out
  }, [hd])
  const shrubGeo = useMemo(() => {
    const g1 = new THREE.DodecahedronGeometry(0.9, 1); g1.scale(1.2, 0.75, 1.1); g1.translate(0, 0.55, 0)
    const g2 = new THREE.DodecahedronGeometry(0.65, 1); g2.translate(0.55, 0.45, 0.25)
    return mergeGeometries([colored(g1, '#3b6a2f'), colored(g2, '#4c7c3a')])!
  }, [])

  const towers = useMemo(() => ({
    tex: skylineTexture(),
    list: [
      [-86, -8, 22, 82, 20], [-118, -48, 26, 114, 24], [-145, -20, 24, 92, 22], [-66, -78, 24, 98, 22],
      [92, -14, 24, 94, 22], [122, 18, 22, 78, 20], [142, -32, 26, 108, 24], [74, -84, 24, 88, 22],
      [-95, -110, 28, 122, 26], [-38, -138, 26, 106, 24], [12, -155, 32, 132, 26], [56, -135, 28, 112, 24],
      [-155, -88, 30, 124, 28], [155, -78, 28, 116, 26], [-115, 24, 20, 68, 20], [115, 42, 22, 62, 20],
    ] as number[][],
  }), [])

  // compound boundary wall + wrought iron gate piers + manicured podium planters
  const perimeter = useMemo(() => {
    const a = new Acc()
    for (const sx of [-1, 1]) {
      const gx = sx * (hw + 8.5)
      a.box(0.88, 2.6, 0.88, gx, 1.3, hd + 3.2, '#b8a282')
      a.box(1.1, 0.22, 1.1, gx, 2.68, hd + 3.2, '#ede6da')
      a.box(0.88, 2.6, 0.88, gx + sx * 4.2, 1.3, hd + 3.2, '#b8a282')
      a.box(1.1, 0.22, 1.1, gx + sx * 4.2, 2.68, hd + 3.2, '#ede6da')
      // ornate dark wrought-iron gate bars between piers
      a.box(4.0, 0.08, 0.08, gx + sx * 2.1, 2.1, hd + 3.2, '#222325')
      a.box(4.0, 0.08, 0.08, gx + sx * 2.1, 0.35, hd + 3.2, '#222325')
      for (let p = 0; p < 10; p++) {
        a.box(0.05, 1.85, 0.05, gx + sx * (0.4 + p * 0.38), 1.25, hd + 3.2, '#222325')
      }
      a.box(14, 1.65, 0.36, gx + sx * 11.4, 0.82, hd + 3.2, '#a89376')
    }
    // stone planter boxes around podium palms
    for (let i = 0; i < 8; i++) {
      const px = -16 + i * 4.6
      a.box(1.5, 0.55, 1.5, px, 0.32, hd + 5.2, '#c8b8a0')
      a.box(1.62, 0.1, 1.62, px, 0.62, hd + 5.2, '#eee6da')
    }
    return a.build()!
  }, [hw, hd])

  const dusk = useAppStore((s) => s.timeOfDay) === 'dusk'
  const towerMats = useRef<(THREE.MeshStandardMaterial | null)[]>([])
  useFrame(() => {
    const col = dusk ? '#9aaec7' : '#d5e0ec'
    for (const m of towerMats.current) if (m) m.color.set(col)
  })

  return (
    <group>
      {/* landscaped lawn */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[620, 620]} />
        <primitive object={(() => { const m = M.grass().clone() as THREE.MeshStandardMaterial; if (m.map) { m.map = m.map.clone(); m.map.repeat.set(64, 64); m.map.needsUpdate = true } return m })()} attach="material" />
      </mesh>
      {/* asphalt avenue with subtle evening sheen */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.0, hd + 15.2]} receiveShadow>
        <planeGeometry args={[420, 9.6]} />
        <primitive object={(() => { const m = M.asphalt().clone() as THREE.MeshStandardMaterial; m.roughness = 0.52; m.metalness = 0.08; if (m.map) { m.map = m.map.clone(); m.map.repeat.set(42, 1); m.map.needsUpdate = true } return m })()} attach="material" />
      </mesh>
      {/* dashed road centre markings */}
      {Array.from({ length: 24 }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-115 + i * 10, 0.03, hd + 15.2]}>
          <planeGeometry args={[4.5, 0.16]} />
          <meshBasicMaterial color="#e0d9c5" />
        </mesh>
      ))}
      {/* sidewalk + granite curb */}
      <mesh position={[0, 0.09, hd + 9.1]} receiveShadow>
        <boxGeometry args={[420, 0.18, 3.0]} />
        <meshStandardMaterial color="#8f8a81" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.11, hd + 10.6]} receiveShadow>
        <boxGeometry args={[420, 0.22, 0.24]} />
        <meshStandardMaterial color="#b5afa4" roughness={0.85} />
      </mesh>
      {/* paved stone forecourt */}
      <mesh position={[-1.5, 0.06, hd + 4.1]} receiveShadow>
        <boxGeometry args={[hw * 2 + 10, 0.12, 8.6]} />
        <meshStandardMaterial map={paverTex} roughness={0.85} />
      </mesh>

      <Instanced geo={treeTrunk} spots={trees} mat={treeMat} />
      <Instanced geo={treeCanopy} spots={trees} mat={canopyMat} />
      <Instanced geo={palm} spots={palms} mat={treeMat} />
      <Instanced geo={shrubGeo} spots={shrubs} mat={treeMat} />

      {/* continuous two-way moving traffic with headlights & taillights */}
      <MovingTraffic hd={hd} dusk={dusk} lampGlow={lampGlow} />

      {/* compound wall & entrance gate piers */}
      <mesh geometry={perimeter} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} />
      </mesh>

      {/* architectural streetlamps with soft dusk halos */}
      {[-28, -12, 4, 20, 36].map((x) => (
        <group key={x} position={[x, 0, hd + 10.2]}>
          <mesh position={[0, 3.4, 0]} castShadow><cylinderGeometry args={[0.055, 0.095, 6.8, 10]} /><meshStandardMaterial color="#252729" roughness={0.4} metalness={0.75} /></mesh>
          <mesh position={[0, 6.75, 0.45]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.04, 0.04, 0.9, 8]} /><meshStandardMaterial color="#252729" roughness={0.4} metalness={0.75} /></mesh>
          <mesh position={[0, 6.72, 0.92]}><sphereGeometry args={[0.24, 14, 10]} /><meshBasicMaterial color="#ffe8b8" toneMapped={false} /></mesh>
          {dusk && (
            <sprite position={[0, 6.6, 0.92]} scale={[4.8, 4.8, 1]}>
              <spriteMaterial map={lampGlow} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
            </sprite>
          )}
        </group>
      ))}

      {/* distant high-rise city skyline */}
      {towers.list.map(([x, z, w, h, d], i) => (
        <mesh key={i} position={[x * 1.9, h / 2 - 2, z * 1.9 - 42]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            ref={(el) => { towerMats.current[i] = el }}
            map={towers.tex}
            emissiveMap={towers.tex}
            emissive={dusk ? '#ffe3a8' : '#000000'}
            emissiveIntensity={dusk ? 0.25 : 0}
            color="#9aaec7"
            roughness={0.7}
            fog
          />
        </mesh>
      ))}
    </group>
  )
}
