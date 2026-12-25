import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useAppStore } from '@/store/useAppStore'
import { M } from '@/three/materials/materials'
import { facadePlaster, facadeWindowAtlas, glow, plasterBump } from '@/three/materials/textures'
import { Acc } from './floorGeometry'
import { ExteriorPodiumParking } from './PodiumParking'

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

interface PedestrianDef {
  id: string
  z: number
  yBase: number
  startX: number
  minX: number
  maxX: number
  dir: 1 | -1
  speed: number
  scale: number
  topColor: string
  bottomColor: string
  skinColor: string
  phaseOffset: number
}

/** Articulated pedestrians strolling continuously along the podium promenade and sidewalk. */
function WalkingPedestrians({ hd }: { hd: number }) {
  const people = useMemo<PedestrianDef[]>(() => [
    // Sidewalk promenade (outer walkway beside the avenue)
    { id: 'p1', z: hd + 9.9, yBase: 0.18, startX: -14, minX: -48, maxX: 48, dir: 1,  speed: 1.32, scale: 1.0,  topColor: '#e6dfd3', bottomColor: '#2d3b4e', skinColor: '#c6936c', phaseOffset: 0.0 },
    { id: 'p2', z: hd + 10.25, yBase: 0.18, startX: -12.9, minX: -48, maxX: 48, dir: 1, speed: 1.32, scale: 0.94, topColor: '#b56348', bottomColor: '#252629', skinColor: '#ba845d', phaseOffset: 1.4 },
    { id: 'p3', z: hd + 9.85, yBase: 0.18, startX: 18, minX: -48, maxX: 48, dir: -1, speed: 1.24, scale: 0.98, topColor: '#2f4556', bottomColor: '#c9bfa8', skinColor: '#b57e58', phaseOffset: 2.6 },
    // Parent & child strolling together near right gate (echoing ddsr-heights.webp)
    { id: 'p4', z: hd + 10.1, yBase: 0.18, startX: 30, minX: -48, maxX: 48, dir: -1, speed: 1.15, scale: 0.95, topColor: '#d9c8ae', bottomColor: '#222428', skinColor: '#c4906a', phaseOffset: 0.8 },
    { id: 'p5', z: hd + 9.65, yBase: 0.18, startX: 29.1, minX: -48, maxX: 48, dir: -1, speed: 1.15, scale: 0.66, topColor: '#d45a46', bottomColor: '#31445c', skinColor: '#c6936c', phaseOffset: 2.1 },
    // Podium forecourt shoppers walking past the commercial storefronts
    { id: 'p6', z: hd + 7.1, yBase: 0.12, startX: -22, minX: -32, maxX: 28, dir: 1,  speed: 1.18, scale: 1.02, topColor: '#3c4a3e', bottomColor: '#26282b', skinColor: '#b9835c', phaseOffset: 3.1 },
    { id: 'p7', z: hd + 6.65, yBase: 0.12, startX: 8,  minX: -32, maxX: 28, dir: -1, speed: 1.28, scale: 0.92, topColor: '#c9a66b', bottomColor: '#2d3138', skinColor: '#c89670', phaseOffset: 4.2 },
    { id: 'p8', z: hd + 7.35, yBase: 0.12, startX: -4, minX: -32, maxX: 28, dir: 1,  speed: 1.22, scale: 0.97, topColor: '#f0ece4', bottomColor: '#3a342e', skinColor: '#b27a54', phaseOffset: 5.0 },
    { id: 'p9', z: hd + 6.85, yBase: 0.12, startX: 21, minX: -32, maxX: 28, dir: -1, speed: 1.12, scale: 0.93, topColor: '#6d4c5c', bottomColor: '#242528', skinColor: '#c28d66', phaseOffset: 1.9 },
    { id: 'p10', z: hd + 10.0, yBase: 0.18, startX: -36, minX: -48, maxX: 48, dir: 1, speed: 1.42, scale: 1.03, topColor: '#4c5f73', bottomColor: '#252629', skinColor: '#ba845d', phaseOffset: 3.8 },
  ], [hd])

  const groupRefs = useRef<(THREE.Group | null)[]>([])
  const leftLegRefs = useRef<(THREE.Group | null)[]>([])
  const rightLegRefs = useRef<(THREE.Group | null)[]>([])
  const leftArmRefs = useRef<(THREE.Group | null)[]>([])
  const rightArmRefs = useRef<(THREE.Group | null)[]>([])
  const state = useRef(people.map((p) => ({ x: p.startX, dir: p.dir, phase: p.phaseOffset })))

  useFrame((_, dtRaw) => {
    const s = useAppStore.getState()
    if (s.stage === 'interior' || s.reducedMotion) return
    const dt = Math.min(dtRaw, 0.05)
    for (let i = 0; i < people.length; i++) {
      const p = people[i]
      const st = state.current[i]
      st.x += st.dir * p.speed * dt
      if (st.x > p.maxX) { st.x = p.maxX; st.dir = -1 }
      else if (st.x < p.minX) { st.x = p.minX; st.dir = 1 }
      st.phase += p.speed * dt * 4.6

      const swing = Math.sin(st.phase) * 0.48
      const g = groupRefs.current[i]
      if (g) {
        g.position.x = st.x
        g.position.y = p.yBase + Math.abs(Math.sin(st.phase)) * 0.032 * p.scale
        g.rotation.y = st.dir === 1 ? Math.PI / 2 : -Math.PI / 2
      }
      const ll = leftLegRefs.current[i], rl = rightLegRefs.current[i]
      const la = leftArmRefs.current[i], ra = rightArmRefs.current[i]
      if (ll) ll.rotation.x = swing
      if (rl) rl.rotation.x = -swing
      if (la) la.rotation.x = -swing * 0.72
      if (ra) ra.rotation.x = swing * 0.72
    }
  })

  return (
    <group>
      {people.map((p, i) => (
        <group
          key={p.id}
          ref={(el) => { groupRefs.current[i] = el }}
          position={[p.startX, p.yBase, p.z]}
          rotation-y={p.dir === 1 ? Math.PI / 2 : -Math.PI / 2}
          scale={p.scale}
        >
          {/* head + dark hair cap */}
          <mesh position={[0, 1.56, 0]} castShadow>
            <sphereGeometry args={[0.105, 12, 10]} />
            <meshStandardMaterial color={p.skinColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.61, -0.02]}>
            <sphereGeometry args={[0.108, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#1c1917" roughness={0.85} />
          </mesh>
          {/* torso */}
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[0.34, 0.54, 0.18]} />
            <meshStandardMaterial color={p.topColor} roughness={0.85} />
          </mesh>
          {/* left & right arms (pivoted at shoulders) */}
          <group ref={(el) => { leftArmRefs.current[i] = el }} position={[-0.21, 1.37, 0]}>
            <mesh position={[0, -0.24, 0]} castShadow>
              <boxGeometry args={[0.09, 0.48, 0.09]} />
              <meshStandardMaterial color={p.topColor} roughness={0.85} />
            </mesh>
          </group>
          <group ref={(el) => { rightArmRefs.current[i] = el }} position={[0.21, 1.37, 0]}>
            <mesh position={[0, -0.24, 0]} castShadow>
              <boxGeometry args={[0.09, 0.48, 0.09]} />
              <meshStandardMaterial color={p.topColor} roughness={0.85} />
            </mesh>
          </group>
          {/* left & right legs (pivoted at hips) */}
          <group ref={(el) => { leftLegRefs.current[i] = el }} position={[-0.09, 0.86, 0]}>
            <mesh position={[0, -0.43, 0]} castShadow>
              <boxGeometry args={[0.12, 0.86, 0.13]} />
              <meshStandardMaterial color={p.bottomColor} roughness={0.88} />
            </mesh>
          </group>
          <group ref={(el) => { rightLegRefs.current[i] = el }} position={[0.09, 0.86, 0]}>
            <mesh position={[0, -0.43, 0]} castShadow>
              <boxGeometry args={[0.12, 0.86, 0.13]} />
              <meshStandardMaterial color={p.bottomColor} roughness={0.88} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

interface BirdDef {
  id: string
  cx: number
  cz: number
  rx: number
  rz: number
  baseY: number
  bobAmp: number
  speed: number
  dir: 1 | -1
  phase: number
  flapFreq: number
  scale: number
}

/** Graceful flocks of soaring & flapping birds circling high around the tower and twilight sky. */
function FlyingBirds() {
  const birds = useMemo<BirdDef[]>(() => {
    const R = rnd(509)
    const out: BirdDef[] = []
    // Flock A: 6 birds circling high near the terracotta crowns
    for (let i = 0; i < 6; i++) {
      out.push({
        id: `fa-${i}`,
        cx: -4 + (R() - 0.5) * 8,
        cz: 4 + (R() - 0.5) * 8,
        rx: 34 + i * 2.8 + R() * 4,
        rz: 26 + i * 2.4 + R() * 4,
        baseY: 50 + (R() - 0.5) * 14,
        bobAmp: 1.4 + R() * 1.2,
        speed: 0.2 + R() * 0.05,
        dir: 1,
        phase: i * 0.24 + R() * 0.15,
        flapFreq: 6.2 + R() * 1.4,
        scale: 0.9 + R() * 0.35,
      })
    }
    // Flock B: 5 birds sweeping across mid-height in front of the facade
    for (let i = 0; i < 5; i++) {
      out.push({
        id: `fb-${i}`,
        cx: 12 + (R() - 0.5) * 10,
        cz: 18 + (R() - 0.5) * 8,
        rx: 42 + i * 3.2 + R() * 5,
        rz: 22 + i * 2.0 + R() * 4,
        baseY: 32 + (R() - 0.5) * 10,
        bobAmp: 1.1 + R() * 0.9,
        speed: 0.18 + R() * 0.04,
        dir: -1,
        phase: 2.4 + i * 0.22 + R() * 0.15,
        flapFreq: 5.8 + R() * 1.3,
        scale: 0.85 + R() * 0.3,
      })
    }
    // Flock C: 4 wide soaring silhouettes against the horizon sky
    for (let i = 0; i < 4; i++) {
      out.push({
        id: `fc-${i}`,
        cx: -14 + (R() - 0.5) * 12,
        cz: -8 + (R() - 0.5) * 10,
        rx: 56 + i * 4,
        rz: 40 + i * 3,
        baseY: 64 + (R() - 0.5) * 12,
        bobAmp: 1.8 + R() * 1.0,
        speed: 0.15 + R() * 0.03,
        dir: 1,
        phase: 4.1 + i * 0.3,
        flapFreq: 5.2 + R() * 1.1,
        scale: 1.05 + R() * 0.35,
      })
    }
    return out
  }, [])

  const wingGeo = useMemo(() => {
    const s = new THREE.Shape()
    // sleek swept bird wing extending along +X from shoulder (x=0)
    s.moveTo(0, 0.14)
    s.quadraticCurveTo(0.32, 0.18, 0.72, -0.06)
    s.quadraticCurveTo(0.38, -0.14, 0, -0.1)
    s.closePath()
    const g = new THREE.ShapeGeometry(s, 6)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])

  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2b2d33', roughness: 0.75 }), [])
  const wingMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#23262c', roughness: 0.72, side: THREE.DoubleSide }), [])

  const birdRefs = useRef<(THREE.Group | null)[]>([])
  const leftWingRefs = useRef<(THREE.Mesh | null)[]>([])
  const rightWingRefs = useRef<(THREE.Mesh | null)[]>([])
  const timeRef = useRef(0)

  useFrame((_, dtRaw) => {
    const s = useAppStore.getState()
    if (s.stage === 'interior' || s.reducedMotion) return
    timeRef.current += Math.min(dtRaw, 0.05)
    const t = timeRef.current

    for (let i = 0; i < birds.length; i++) {
      const b = birds[i]
      const ang = b.phase + b.dir * b.speed * t
      const x = b.cx + Math.cos(ang) * b.rx
      const z = b.cz + Math.sin(ang) * b.rz
      const y = b.baseY + Math.sin(ang * 2 + b.phase) * b.bobAmp
      // tangent velocity vector for heading
      const vx = -Math.sin(ang) * b.rx * b.dir
      const vz = Math.cos(ang) * b.rz * b.dir
      const yaw = Math.atan2(vx, vz)

      const g = birdRefs.current[i]
      if (g) {
        g.position.set(x, y, z)
        g.rotation.set(0, yaw, -b.dir * 0.22)
      }

      // Natural flap-and-glide rhythm: smooth wingbeats alternating with brief soaring glides
      const glideMask = Math.max(0.18, Math.sin(t * 0.75 + b.phase * 2.3) * 0.55 + 0.55)
      const flap = Math.sin(t * b.flapFreq + b.phase * 5.0) * 0.62 * glideMask
      const lw = leftWingRefs.current[i], rw = rightWingRefs.current[i]
      if (lw) lw.rotation.z = -flap
      if (rw) rw.rotation.z = flap
    }
  })

  return (
    <group>
      {birds.map((b, i) => (
        <group
          key={b.id}
          ref={(el) => { birdRefs.current[i] = el }}
          position={[b.cx + Math.cos(b.phase) * b.rx, b.baseY, b.cz + Math.sin(b.phase) * b.rz]}
          scale={b.scale}
        >
          {/* sleek tapered bird body facing +Z */}
          <mesh rotation-x={Math.PI / 2} material={bodyMat}>
            <coneGeometry args={[0.075, 0.55, 6]} />
          </mesh>
          {/* right wing (+X) */}
          <mesh ref={(el) => { rightWingRefs.current[i] = el }} geometry={wingGeo} material={wingMat} position={[0.04, 0.02, 0.04]} />
          {/* left wing (mirrored -X) */}
          <mesh ref={(el) => { leftWingRefs.current[i] = el }} geometry={wingGeo} material={wingMat} position={[-0.04, 0.02, 0.04]} scale={[-1, 1, 1]} />
        </group>
      ))}
    </group>
  )
}

interface NeighborSpec {
  id: string
  x: number
  z: number
  w: number
  d: number
  floors: number
  podiumH: number
  floorH: number
  wall: string
  accent: string
  trim: string
  seed: number
  steppedTop?: boolean
}

/**
 * 7 realistic neighboring residential & mixed-use properties placed with generous
 * open breathing room (34–60 m landscaped/road setback) around DDSR Heights so our
 * tower stays the unmistakable centerpiece from every camera angle.
 */
const NEIGHBOR_SPECS: NeighborSpec[] = [
  // West neighboring luxury residence (~37 m open buffer west of DDSR Heights)
  { id: 'n-west',      x: -66,  z: -6,  w: 22, d: 16, floors: 12, podiumH: 4.8, floorH: 3.05, wall: '#d6cdc0', accent: '#6d6258', trim: '#f0ebe2', seed: 101, steppedTop: true },
  // East neighboring contemporary tower (~38 m open buffer east of DDSR Heights)
  { id: 'n-east',      x: 68,   z: -4,  w: 24, d: 16, floors: 13, podiumH: 5.0, floorH: 3.05, wall: '#c7b8a3', accent: '#5a5047', trim: '#ece6db', seed: 202, steppedTop: true },
  // North-east residential block behind right flank (~48 m setback)
  { id: 'n-ne',        x: 54,   z: -56, w: 24, d: 15, floors: 11, podiumH: 4.5, floorH: 3.0,  wall: '#cec7bc', accent: '#525b66', trim: '#ece8e1', seed: 303 },
  // North-west twin-wing apartment complex (clear of Rear camera corridor at [-38, -86])
  { id: 'n-nw',        x: -84,  z: -54, w: 26, d: 16, floors: 14, podiumH: 4.8, floorH: 3.0,  wall: '#c5b9a8', accent: '#6a5b4e', trim: '#efe9df', seed: 404, steppedTop: true },
  // North-center rear neighborhood complex (~60 m open green/road separation behind DDSR Heights)
  { id: 'n-north',     x: 4,    z: -78, w: 28, d: 14, floors: 10, podiumH: 4.5, floorH: 3.0,  wall: '#d3c8b7', accent: '#756352', trim: '#f2ede4', seed: 505 },
  // Far-west boulevard mixed-use residence continuing the avenue streetscape
  { id: 'n-far-west',  x: -112, z: 4,   w: 24, d: 15, floors: 9,  podiumH: 4.8, floorH: 3.0,  wall: '#cfc3b2', accent: '#5e564f', trim: '#ede7dd', seed: 606 },
  // Far-east boulevard high-rise framing the right avenue vista
  { id: 'n-far-east',  x: 114,  z: 2,   w: 24, d: 16, floors: 11, podiumH: 5.0, floorH: 3.05, wall: '#d8d0c4', accent: '#665b50', trim: '#f3eee6', seed: 707, steppedTop: true },
]

/** Builds merged PBR geometries for all realistic neighboring properties (only 5 draw calls total). */
function buildNeighborProperties() {
  const cl = new Acc(), tr = new Acc(), glLit = new Acc(), glDark = new Acc(), rl = new Acc(), balGl = new Acc()

  for (const b of NEIGHBOR_SPECS) {
    const R = rnd(b.seed)
    const hw = b.w / 2, hd = b.d / 2
    const podH = b.podiumH
    const totalResH = b.floors * b.floorH
    const roofY = podH + totalResH

    // 1. Paved compound setback apron + low boundary plinth around the property
    tr.box(b.w + 7, 0.14, b.d + 7, b.x, 0.07, b.z, '#9c9487')
    cl.box(b.w + 7.2, 0.9, 0.28, b.x, 0.45, b.z - hd - 3.4, '#b2a696')
    cl.box(0.28, 0.9, b.d + 7.2, b.x - hw - 3.4, 0.45, b.z, '#b2a696')
    cl.box(0.28, 0.9, b.d + 7.2, b.x + hw + 3.4, 0.45, b.z, '#b2a696')

    // 2. Double-height commercial / residential lobby podium
    cl.box(b.w + 1.4, podH - 0.3, b.d + 1.4, b.x, (podH - 0.3) / 2, b.z, b.accent)
    tr.box(b.w + 2.0, 0.34, b.d + 2.0, b.x, podH - 0.17, b.z, b.trim)
    // Lobby entrance canopy + warm glazed lobby/retail storefronts on front & back
    tr.box(6.4, 0.24, 2.2, b.x, 3.3, b.z + hd + 1.6, b.trim)
    rl.box(0.2, 3.2, 0.2, b.x - 2.8, 1.6, b.z + hd + 2.4, '#2a2b2e')
    rl.box(0.2, 3.2, 0.2, b.x + 2.8, 1.6, b.z + hd + 2.4, '#2a2b2e')
    const podBays = Math.max(4, Math.floor(b.w / 4.2))
    const podStep = (b.w + 0.6) / podBays
    for (let i = 0; i < podBays; i++) {
      const px = b.x - (b.w + 0.6) / 2 + (i + 0.5) * podStep
      const tile = (R() * 10) | 0
      glLit.box(podStep - 0.55, podH - 1.3, 0.1, px, (podH - 0.5) / 2, b.z + hd + 0.74, '#ffffff', 0, 'atlas', tile)
      glDark.box(podStep - 0.55, podH - 1.6, 0.1, px, (podH - 0.5) / 2, b.z - hd - 0.74, '#ffffff', 0, 'atlas', 12 + (i % 4))
    }

    // 3. Stepped residential tower core + vertical structural fins + floor slab bands
    cl.box(b.w - 0.6, totalResH, b.d - 0.6, b.x, podH + totalResH / 2, b.z, b.wall)
    // Vertical architectural corner piers & center spine accent
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        cl.box(0.7, totalResH, 0.7, b.x + sx * (hw - 0.1), podH + totalResH / 2, b.z + sz * (hd - 0.1), b.accent)
      }
    }
    cl.box(2.4, totalResH + 0.6, 0.5, b.x, podH + totalResH / 2, b.z + hd - 0.1, b.accent)
    cl.box(2.4, totalResH + 0.6, 0.5, b.x, podH + totalResH / 2, b.z - hd + 0.1, b.accent)

    // Floor-by-floor windows, slab cornices & staggered projecting balconies
    const colsF = Math.max(4, Math.round(b.w / 4.2))
    const colW = (b.w - 2.0) / colsF
    const colsS = Math.max(3, Math.round(b.d / 4.4))
    const colD = (b.d - 2.0) / colsS

    for (let f = 0; f < b.floors; f++) {
      const fy = podH + f * b.floorH
      const majorBand = (f + 1) % 3 === 0 || f === b.floors - 1
      // Horizontal floor slab edge / cornice band
      tr.box(b.w + (majorBand ? 0.55 : 0.16), majorBand ? 0.28 : 0.14, b.d + (majorBand ? 0.55 : 0.16), b.x, fy + b.floorH - 0.1, b.z, b.trim)

      // Front (+Z) & Back (-Z) windows + staggered balconies
      for (let c = 0; c < colsF; c++) {
        const wx = b.x - (b.w - 2.0) / 2 + (c + 0.5) * colW
        if (Math.abs(wx - b.x) < 1.35) continue // keep center architectural spine clean
        for (const zSign of [1, -1]) {
          const wz = b.z + zSign * (hd - 0.24)
          const lit = R() < 0.52
          const tile = lit ? ((R() * 12) | 0) : (12 + ((R() * 4) | 0))
          const winW = colW - 0.65, winH = b.floorH - 0.72
          if (lit) glLit.box(winW, winH, 0.08, wx, fy + b.floorH * 0.52, wz, '#ffffff', 0, 'atlas', tile)
          else glDark.box(winW, winH, 0.08, wx, fy + b.floorH * 0.52, wz, '#ffffff', 0, 'atlas', tile)

          // Staggered projecting balcony on alternating bays/floors
          if ((c + f) % 2 === 0 && zSign === 1) {
            const balD = 1.25
            const balZ = b.z + hd + balD / 2 - 0.2
            tr.box(colW - 0.35, 0.18, balD, wx, fy + 0.06, balZ, b.trim)
            rl.box(colW - 0.4, 0.05, 0.05, wx, fy + 1.05, b.z + hd + balD - 0.24, '#242528')
            rl.box(0.05, 1.0, 0.05, wx - (colW - 0.45) / 2, fy + 0.55, b.z + hd + balD - 0.24, '#242528')
            rl.box(0.05, 1.0, 0.05, wx + (colW - 0.45) / 2, fy + 0.55, b.z + hd + balD - 0.24, '#242528')
            balGl.box(colW - 0.48, 0.88, 0.025, wx, fy + 0.58, b.z + hd + balD - 0.24, '#9bb6c9', 0, 'unit')
          }
        }
      }

      // Left (-X) & Right (+X) side elevation windows
      for (let c = 0; c < colsS; c++) {
        const wz = b.z - (b.d - 2.0) / 2 + (c + 0.5) * colD
        for (const xSign of [-1, 1]) {
          const wx = b.x + xSign * (hw - 0.24)
          const lit = R() < 0.48
          const tile = lit ? ((R() * 12) | 0) : (12 + ((R() * 4) | 0))
          if (lit) glLit.box(0.08, b.floorH - 0.78, colD - 0.7, wx, fy + b.floorH * 0.52, wz, '#ffffff', 0, 'atlas', tile)
          else glDark.box(0.08, b.floorH - 0.78, colD - 0.7, wx, fy + b.floorH * 0.52, wz, '#ffffff', 0, 'atlas', tile)
        }
      }
    }

    // 4. Realistic rooftop parapet, lift machine room, overhead water tank & stepped terrace crown
    cl.box(b.w + 0.1, 1.05, 0.26, b.x, roofY + 0.52, b.z + hd - 0.1, b.wall)
    cl.box(b.w + 0.1, 1.05, 0.26, b.x, roofY + 0.52, b.z - hd + 0.1, b.wall)
    cl.box(0.26, 1.05, b.d + 0.1, b.x - hw + 0.1, roofY + 0.52, b.z, b.wall)
    cl.box(0.26, 1.05, b.d + 0.1, b.x + hw - 0.1, roofY + 0.52, b.z, b.wall)
    tr.box(b.w + 0.36, 0.18, b.d + 0.36, b.x, roofY + 1.1, b.z, b.trim)

    // Rooftop lift headroom + water tank + optional stepped terrace pavilion
    cl.box(4.6, 3.2, 4.2, b.x - hw * 0.25, roofY + 1.6, b.z - hd * 0.15, b.accent)
    tr.box(5.0, 0.24, 4.6, b.x - hw * 0.25, roofY + 3.25, b.z - hd * 0.15, b.trim)
    cl.box(3.4, 2.2, 3.0, b.x + hw * 0.3, roofY + 1.1, b.z - hd * 0.2, '#cfc7b9')
    if (b.steppedTop) {
      // Modern architectural rooftop crown frame / sky pergola
      tr.box(b.w * 0.56, 0.28, b.d * 0.52, b.x, roofY + 3.6, b.z + 0.6, b.trim)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          cl.box(0.45, 3.6, 0.45, b.x + sx * (b.w * 0.26), roofY + 1.8, b.z + 0.6 + sz * (b.d * 0.23), b.accent)
        }
      }
    }
  }

  return {
    cladding: cl.build()!,
    trim: tr.build()!,
    glassLit: glLit.build()!,
    glassDark: glDark.build()!,
    rail: rl.build()!,
    balconyGlass: balGl.build()!,
  }
}

/** Static neighboring real estate properties surrounding DDSR Heights with generous spacing. */
function NeighborProperties({ dusk }: { dusk: boolean }) {
  const geo = useMemo(buildNeighborProperties, [])
  const mats = useMemo(() => {
    const plaster = facadePlaster()
    const atlas = facadeWindowAtlas()
    const trimBump = plasterBump()
    return {
      clad: new THREE.MeshStandardMaterial({ vertexColors: true, map: plaster.map, bumpMap: plaster.bump, bumpScale: 0.07, roughness: 0.86, metalness: 0.02 }),
      trim: new THREE.MeshStandardMaterial({ vertexColors: true, bumpMap: trimBump, bumpScale: 0.025, roughness: 0.62, metalness: 0.04 }),
      glassLit: new THREE.MeshPhysicalMaterial({
        vertexColors: true, map: atlas.map, emissiveMap: atlas.emissive, emissive: new THREE.Color('#ffd382'),
        emissiveIntensity: 1.05, roughness: 0.1, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.4,
      }),
      glassDark: new THREE.MeshPhysicalMaterial({
        vertexColors: true, map: atlas.map, roughness: 0.08, metalness: 0.72, clearcoat: 0.95, clearcoatRoughness: 0.06, envMapIntensity: 1.8,
      }),
      rail: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.65 }),
      balconyGlass: new THREE.MeshPhysicalMaterial({ color: '#9bb5c8', roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.36, depthWrite: false }),
    }
  }, [])

  useFrame((_, dt) => {
    const k = 1 - Math.pow(0.01, dt)
    const targetEm = dusk ? 1.05 : 0.08
    mats.glassLit.emissiveIntensity += (targetEm - mats.glassLit.emissiveIntensity) * k
    mats.glassLit.metalness = dusk ? 0.32 : 0.72
  })

  return (
    <group>
      <mesh geometry={geo.cladding} material={mats.clad} castShadow receiveShadow />
      <mesh geometry={geo.trim} material={mats.trim} castShadow receiveShadow />
      <mesh geometry={geo.glassLit} material={mats.glassLit} />
      <mesh geometry={geo.glassDark} material={mats.glassDark} />
      <mesh geometry={geo.rail} material={mats.rail} castShadow />
      <mesh geometry={geo.balconyGlass} material={mats.balconyGlass} />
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
    const hitsNeighbor = (x: number, z: number) =>
      NEIGHBOR_SPECS.some((b) => Math.abs(x - b.x) < b.w / 2 + 5.5 && Math.abs(z - b.z) < b.d / 2 + 5.5)
    for (let i = 0; i < 85; i++) {
      const side = R()
      const x = (R() - 0.5) * 230, z = side < 0.5 ? -hd - 7 - R() * 58 : hd + 23 + R() * 35
      if (Math.abs(x) < hw + 10.5 && z > -hd - 17 && z < hd + 23) continue
      if (hitsNeighbor(x, z)) continue
      out.push({ x, z, s: 0.85 + R() * 0.75, r: R() * 6 })
    }
    // landscaped buffer trees framing the open green space between DDSR Heights and the side streets
    out.push(
      { x: -35, z: -4, s: 1.35, r: 0.7 }, { x: -36, z: -18, s: 1.45, r: 2.3 },
      { x: 36, z: -3, s: 1.4, r: 1.6 },   { x: 37, z: -19, s: 1.3, r: 4.1 },
      { x: -18, z: -28, s: 1.3, r: 0.9 }, { x: 16, z: -30, s: 1.4, r: 2.8 },
    )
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
    const driveX = hw + 4.4
    for (let i = 0; i < 42; i++) {
      const sx = -38 + i * 1.85 + R() * 0.4
      // Keep West Entry & East Exit parking driveways completely clear of shrubs
      if (Math.abs(Math.abs(sx) - driveX) < 3.4) continue
      out.push({ x: sx, z: hd + 8.6 + R() * 1.2, s: 0.45 + R() * 0.45, r: R() * 6 })
    }
    // landscaped foreground median hedge along road edge
    for (let i = 0; i < 28; i++) out.push({ x: -34 + i * 2.5, z: hd + 20.6, s: 0.55 + R() * 0.25, r: R() * 6 })
    return out
  }, [hd, hw])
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
      {/* sidewalk + granite curb (clean curb-cuts at West Entry & East Exit parking driveways x = ±22.2) */}
      {[
        { cx: -117.6, w: 185 }, // west of entry driveway (-210 .. -25.1)
        { cx: 0, w: 38.6 },     // center promenade between driveways (-19.3 .. +19.3)
        { cx: 117.6, w: 185 },  // east of exit driveway (+25.1 .. +210)
      ].map((seg, idx) => (
        <group key={idx}>
          <mesh position={[seg.cx, 0.09, hd + 9.1]} receiveShadow>
            <boxGeometry args={[seg.w, 0.18, 3.0]} />
            <meshStandardMaterial color="#8f8a81" roughness={0.92} />
          </mesh>
          <mesh position={[seg.cx, 0.11, hd + 10.6]} receiveShadow>
            <boxGeometry args={[seg.w, 0.22, 0.24]} />
            <meshStandardMaterial color="#b5afa4" roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* paved stone forecourt */}
      <mesh position={[0, 0.06, hd + 4.1]} receiveShadow>
        <boxGeometry args={[hw * 2 + 2.8, 0.12, 8.6]} />
        <meshStandardMaterial map={paverTex} roughness={0.85} />
      </mesh>

      {/* ground podium parking driveways, security gates, covered rear EV/visitor court & VIP drop-off */}
      <ExteriorPodiumParking hw={hw} hd={hd} dusk={dusk} lampGlow={lampGlow} />

      <Instanced geo={treeTrunk} spots={trees} mat={treeMat} />
      <Instanced geo={treeCanopy} spots={trees} mat={canopyMat} />
      <Instanced geo={palm} spots={palms} mat={treeMat} />
      <Instanced geo={shrubGeo} spots={shrubs} mat={treeMat} />

      {/* realistic neighboring residential & mixed-use properties (generous setback around DDSR Heights) */}
      <NeighborProperties dusk={dusk} />

      {/* side neighborhood cross-lanes cleanly separating our plot from neighboring properties */}
      {[-44, 45].map((rx) => (
        <mesh key={rx} rotation-x={-Math.PI / 2} position={[rx, 0.008, -22]} receiveShadow>
          <planeGeometry args={[7.2, 86]} />
          <meshStandardMaterial color="#28292e" roughness={0.76} />
        </mesh>
      ))}

      {/* continuous two-way moving traffic with headlights & taillights */}
      <MovingTraffic hd={hd} dusk={dusk} lampGlow={lampGlow} />

      {/* pedestrians walking along the sidewalk & podium promenade */}
      <WalkingPedestrians hd={hd} />

      {/* flocks of birds soaring & flapping around the tower */}
      <FlyingBirds />

      {/* compound wall & entrance gate piers */}
      <mesh geometry={perimeter} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} />
      </mesh>

      {/* architectural streetlamps with soft dusk halos (clear of parking entry/exit driveways) */}
      {[-30, -14, 0, 15, 31].map((x) => (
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
