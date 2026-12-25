import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useAppStore } from '@/store/useAppStore'
import { Acc } from './floorGeometry'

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

/** Adds a realistic parked sedan or SUV (facing +Z in local space, rotated by rotY) into body & lights buffers. */
function pushParkedCar(
  bodyParts: THREE.BufferGeometry[],
  lightParts: THREE.BufferGeometry[],
  x: number,
  y: number,
  z: number,
  rotY: number,
  color: string,
  suv = false,
) {
  const len = suv ? 4.35 : 4.15
  const w = 1.78
  const cabLen = suv ? 2.55 : 2.05
  const cabH = suv ? 0.64 : 0.52
  const cabOffZ = suv ? -0.32 : -0.2

  const place = (g: THREE.BufferGeometry, col: string, target: THREE.BufferGeometry[]) => {
    if (rotY) g.rotateY(rotY)
    g.translate(x, y, z)
    target.push(colored(g, col))
  }

  // Lower body chassis
  const lower = new THREE.BoxGeometry(w, 0.54, len); lower.translate(0, 0.54, 0)
  place(lower, color, bodyParts)
  // Front grille
  const grille = new THREE.BoxGeometry(1.28, 0.28, 0.08); grille.translate(0, 0.48, len / 2 + 0.02)
  place(grille, '#1a1c1f', bodyParts)
  // Tinted cabin greenhouse
  const cab = new THREE.BoxGeometry(1.52, cabH, cabLen); cab.translate(0, 0.8 + cabH / 2, cabOffZ)
  place(cab, '#1b242e', bodyParts)
  // Painted roof cap
  const roof = new THREE.BoxGeometry(1.44, 0.07, cabLen - 0.3); roof.translate(0, 0.8 + cabH + 0.03, cabOffZ)
  place(roof, color, bodyParts)
  // 4 wheels + alloy rims
  for (const wx of [-0.86, 0.86]) {
    for (const wz of [-1.26, 1.26]) {
      const tire = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12)
      tire.rotateZ(Math.PI / 2); tire.translate(wx, 0.32, wz)
      place(tire, '#17181b', bodyParts)
      const rim = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 8)
      rim.rotateZ(Math.PI / 2); rim.translate(wx, 0.32, wz)
      place(rim, '#c5cacf', bodyParts)
    }
  }
  // Headlights (+Z) & taillights (-Z)
  for (const lx of [-0.58, 0.58]) {
    const head = new THREE.BoxGeometry(0.32, 0.14, 0.07); head.translate(lx, 0.58, len / 2 + 0.02)
    place(head, '#fff4d4', lightParts)
    const tail = new THREE.BoxGeometry(0.34, 0.13, 0.07); tail.translate(lx, 0.6, -len / 2 - 0.02)
    place(tail, '#d93626', lightParts)
  }
}

/** Adds a compact scooter / two-wheeler into the merged parking geometry. */
function pushScooter(bodyParts: THREE.BufferGeometry[], x: number, y: number, z: number, rotY: number, color: string) {
  const place = (g: THREE.BufferGeometry, col: string) => {
    if (rotY) g.rotateY(rotY)
    g.translate(x, y, z)
    bodyParts.push(colored(g, col))
  }
  const deck = new THREE.BoxGeometry(0.42, 0.32, 1.45); deck.translate(0, 0.48, 0)
  place(deck, color)
  const seat = new THREE.BoxGeometry(0.36, 0.14, 0.68); seat.translate(0, 0.72, -0.22)
  place(seat, '#1f2023')
  const front = new THREE.BoxGeometry(0.38, 0.65, 0.22); front.translate(0, 0.72, 0.56)
  place(front, color)
  const bar = new THREE.BoxGeometry(0.68, 0.06, 0.08); bar.translate(0, 1.06, 0.54)
  place(bar, '#2a2c30')
  for (const wz of [-0.54, 0.54]) {
    const wh = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10)
    wh.rotateZ(Math.PI / 2); wh.translate(0, 0.22, wz)
    place(wh, '#18191b')
  }
}

/** Adds an EV charging pedestal (charcoal housing + glowing emerald status bar). */
function pushEvCharger(structAcc: Acc, glowAcc: Acc, x: number, y: number, z: number, rotY = 0) {
  structAcc.box(0.36, 1.45, 0.26, x, y + 0.725, z, '#24272c', rotY)
  structAcc.box(0.42, 0.08, 0.32, x, y + 0.04, z, '#3b4048', rotY)
  // Glowing EV emerald indicator strip
  const offZ = Math.cos(rotY) * 0.14, offX = Math.sin(rotY) * 0.14
  glowAcc.box(0.24, 0.36, 0.04, x + offX, y + 1.08, z + offZ, '#3de08c', rotY)
  glowAcc.box(0.26, 0.06, 0.28, x, y + 1.46, z, '#2fd680', rotY)
}

/** Adds a crisp white directional lane arrow on the asphalt/epoxy floor. */
function pushFloorArrow(acc: Acc, x: number, y: number, z: number, rotY: number) {
  // Arrow shaft + chevron head pointing toward local +Z
  acc.box(0.22, 0.014, 1.35, x, y, z, '#e8e4da', rotY)
  const tipX = x + Math.sin(rotY) * 0.75
  const tipZ = z + Math.cos(rotY) * 0.75
  acc.box(0.62, 0.014, 0.2, tipX - Math.cos(rotY) * 0.18, y, tipZ + Math.sin(rotY) * 0.18, '#e8e4da', rotY + Math.PI / 4)
  acc.box(0.62, 0.014, 0.2, tipX + Math.cos(rotY) * 0.18, y, tipZ - Math.sin(rotY) * 0.18, '#e8e4da', rotY - Math.PI / 4)
}

/**
 * Exterior Ground · Podium Parking Area (always visible in the 3D exterior scene):
 * - West Entry & East Exit perimeter driveways bridging cleanly from the main avenue
 * - Boom-barrier security gates, illuminated guard cabin, speed bumps & signage totems
 * - Covered Rear Visitor & EV Charging Parking Court (10 bays: 3 EV, 1 Accessible, 6 Visitor)
 * - Recessed Stilt Parking Portals on the rear & flank podium elevations + front VIP drop-off
 */
export function ExteriorPodiumParking({
  hw,
  hd,
  dusk,
  lampGlow,
}: {
  hw: number
  hd: number
  dusk: boolean
  lampGlow: THREE.Texture
}) {
  const geo = useMemo(() => {
    const asphalt = new Acc()
    const struct = new Acc()
    const markings = new Acc()
    const glowAcc = new Acc()
    const glassAcc = new Acc()
    const carBodies: THREE.BufferGeometry[] = []
    const carLights: THREE.BufferGeometry[] = []

    const westDriveX = -(hw + 4.4) // -22.2 (cleanly between podium -17.9 and gate pier -26.3)
    const eastDriveX = hw + 4.4    // +22.2
    const rearCourtZ = -(hd + 7.2) // -17.7 (behind podium -10.6, clear of rear trees at z <= -28)

    // 1. Continuous asphalt driveway loop: West Entry + East Exit + Rear Parking Apron
    // West entry lane from main avenue (z = hd + 11.0) straight to rear court (z = -24.5)
    const laneLen = (hd + 11.0) - (-24.5)
    const laneMidZ = (hd + 11.0 + -24.5) / 2
    asphalt.box(5.4, 0.04, laneLen, westDriveX, 0.02, laneMidZ, '#2c2f35')
    asphalt.box(5.4, 0.04, laneLen, eastDriveX, 0.02, laneMidZ, '#2c2f35')
    // Rear parking & turning apron spanning between west & east driveways
    asphalt.box(eastDriveX - westDriveX + 5.4, 0.04, 14.2, 0, 0.02, rearCourtZ, '#2c2f35')

    // Raised granite driveway curbs flanking the rear parking court
    struct.box(eastDriveX - westDriveX + 6.0, 0.22, 0.35, 0, 0.11, rearCourtZ - 7.25, '#9d9589')
    struct.box(0.35, 0.22, 24.0, westDriveX - 2.85, 0.11, -12.5, '#9d9589')
    struct.box(0.35, 0.22, 24.0, eastDriveX + 2.85, 0.11, -12.5, '#9d9589')

    // 2. Entry (West) & Exit (East) Security Boom-Barrier Gates + Guard Cabin + Speed Bumps
    for (const [gx, isEntry] of [[westDriveX, true], [eastDriveX, false]] as const) {
      const gateZ = hd + 1.8
      // Yellow-black speed bump ahead of barrier
      for (let k = 0; k < 7; k++) {
        markings.box(0.62, 0.07, 0.42, gx - 2.1 + k * 0.7, 0.055, gateZ + 2.4, k % 2 === 0 ? '#e5b93c' : '#1f2124')
      }
      // Barrier motor housing pedestal (outer side of lane)
      const pedX = isEntry ? gx - 2.45 : gx + 2.45
      struct.box(0.42, 1.05, 0.42, pedX, 0.525, gateZ, '#c75a3a')
      struct.box(0.46, 0.12, 0.46, pedX, 1.08, gateZ, '#25272b')
      // Striped boom arm (slightly raised at 18° on Entry to invite cars in, horizontal on Exit)
      const armPivotX = isEntry ? pedX + 0.2 : pedX - 0.2
      const armDir = isEntry ? 1 : -1
      const armLen = 3.8
      for (let seg = 0; seg < 6; seg++) {
        const sOff = (seg + 0.5) * (armLen / 6)
        markings.box(armLen / 6 - 0.02, 0.09, 0.06, armPivotX + armDir * sOff, 0.96, gateZ, seg % 2 === 0 ? '#d93829' : '#f2efe8')
      }
      // Architectural illuminated Parking Wayfinding Totem beside gate
      const totX = isEntry ? gx + 2.65 : gx - 2.65
      struct.box(0.55, 2.35, 0.28, totX, 1.175, gateZ + 0.8, '#262422')
      glowAcc.box(0.44, 0.65, 0.3, totX, 1.82, gateZ + 0.8, isEntry ? '#5be398' : '#ffd27a')
      // Directional lane arrows on entry & exit ramps
      pushFloorArrow(markings, gx, 0.052, gateZ - 4.5, isEntry ? Math.PI : 0)
      pushFloorArrow(markings, gx, 0.052, -4.5, isEntry ? Math.PI : 0)
    }

    // Security Guard Cabin beside the West Entry Gate
    const cabinX = westDriveX - 3.65, cabinZ = hd + 0.6
    struct.box(2.2, 2.55, 2.4, cabinX, 1.275, cabinZ, '#3c3732')
    struct.box(2.6, 0.18, 2.8, cabinX, 2.62, cabinZ, '#ebe4d8')
    glassAcc.box(2.26, 1.1, 1.9, cabinX, 1.65, cabinZ, '#ffe7b3')
    glowAcc.box(1.6, 0.06, 1.6, cabinX, 2.38, cabinZ, '#ffe6ad')

    // 3. Recessed Stilt Parking Entry/Exit Portals on Rear (North) & Flank Podium Walls
    for (const px of [-9.5, 9.5]) {
      // Dark architectural recessed stilt portal frame on north podium wall (z = -(hd + 0.15))
      const pz = -(hd + 0.18)
      struct.box(5.8, 3.2, 0.55, px, 1.6, pz, '#1d1f23')
      struct.box(6.4, 0.32, 0.85, px, 3.35, pz - 0.1, '#ebe4d8')
      // Yellow/black overhead clearance bar (2.4 m)
      for (let b = 0; b < 8; b++) {
        markings.box(0.64, 0.16, 0.12, px - 2.45 + b * 0.7, 2.68, pz - 0.32, b % 2 === 0 ? '#e5b93c' : '#1e2024')
      }
      // Warm recessed stilt bay light strip inside portal ceiling
      glowAcc.box(4.8, 0.08, 0.35, px, 3.05, pz - 0.05, '#ffe2a6')
      pushFloorArrow(markings, px, 0.052, pz - 2.3, px < 0 ? 0 : Math.PI)
    }

    // 4. Rear Covered Visitor & EV Parking Court (10 organized bays along z = rearCourtZ - 4.1)
    const bayCount = 10
    const bayW = 3.1
    const bayD = 5.4
    const startX = -((bayCount - 1) * bayW) / 2
    const bayZ = rearCourtZ - 3.9 // -21.6

    // Sleek steel-and-warm-timber cantilever parking shade canopy over all 10 bays
    const canopyW = bayCount * bayW + 1.4
    struct.box(canopyW, 0.16, bayD + 0.8, 0, 3.08, bayZ + 0.2, '#282a2e')
    for (let s = 0; s < 14; s++) {
      struct.box(canopyW - 0.5, 0.08, 0.18, 0, 2.98, bayZ - bayD / 2 + 0.4 + s * 0.38, '#9b7b56')
    }
    // Canopy support steel H-columns + warm under-canopy linear LED strips
    for (let c = 0; c <= 5; c++) {
      const cx = -canopyW / 2 + 0.6 + (c * (canopyW - 1.2)) / 5
      struct.box(0.24, 3.05, 0.24, cx, 1.525, bayZ - bayD / 2 + 0.35, '#25272b')
      struct.box(0.36, 0.36, 0.36, cx, 0.18, bayZ - bayD / 2 + 0.35, '#e5b93c')
    }
    for (let l = 0; l < 5; l++) {
      glowAcc.box(4.6, 0.05, 0.14, -12.4 + l * 6.2, 2.94, bayZ + 0.2, '#ffebbf')
    }

    // Individual painted parking bays, wheel stops, EV chargers & parked visitor/resident cars
    const bayPalette = ['#d8d4cc', '#2c3d52', '#7a2c2f', '#364a40', '#c2c7cd', '#22262d', '#a58e6d']
    for (let i = 0; i < bayCount; i++) {
      const bx = startX + i * bayW
      const isEv = i < 3
      const isAccessible = i === 3

      // Painted bay surface accent for EV (emerald) & Accessible (blue)
      if (isEv) {
        markings.box(bayW - 0.26, 0.012, bayD - 0.26, bx, 0.048, bayZ, '#216b46')
        pushEvCharger(struct, glowAcc, bx, 0.04, bayZ - bayD / 2 + 0.42, 0)
      } else if (isAccessible) {
        markings.box(bayW - 0.26, 0.012, bayD - 0.26, bx, 0.048, bayZ, '#285c94')
      }

      // White bay divider lines & front threshold bar
      markings.box(0.1, 0.014, bayD, bx - bayW / 2, 0.052, bayZ, '#e8e4da')
      if (i === bayCount - 1) markings.box(0.1, 0.014, bayD, bx + bayW / 2, 0.052, bayZ, '#e8e4da')
      // Concrete wheel stop
      struct.box(1.9, 0.13, 0.18, bx, 0.105, bayZ - bayD / 2 + 1.15, '#c4beb2')

      // Park cars cleanly in 7 of the 10 bays so visitors see both parked vehicles and open marked EV/visitor bays
      const hasCar = i === 0 || i === 1 || i === 4 || i === 5 || i === 7 || i === 8 || i === 9
      if (hasCar) {
        const col = bayPalette[i % bayPalette.length]
        pushParkedCar(carBodies, carLights, bx, 0.04, bayZ + 0.25, i % 3 === 0 ? 0 : Math.PI, col, i % 2 === 1)
      }
    }

    // Rear apron circulation lane arrows
    pushFloorArrow(markings, -11, 0.052, rearCourtZ + 3.4, Math.PI / 2)
    pushFloorArrow(markings, 0, 0.052, rearCourtZ + 3.4, Math.PI / 2)
    pushFloorArrow(markings, 11, 0.052, rearCourtZ + 3.4, Math.PI / 2)

    // 5. Front Residential Lobby Porte-Cochère VIP Drop-Off Car + Brass Bollards
    pushParkedCar(carBodies, carLights, -1.6, 0.12, hd + 3.1, Math.PI / 2, '#1f252e', false)
    for (let b = 0; b < 6; b++) {
      const bx = -7.2 + b * 2.88
      struct.box(0.12, 0.78, 0.12, bx, 0.51, hd + 6.4, '#2b2824')
      glowAcc.box(0.13, 0.09, 0.13, bx, 0.84, hd + 6.4, '#ffe1a3')
    }

    return {
      asphalt: asphalt.build()!,
      struct: struct.build()!,
      markings: markings.build()!,
      glow: glowAcc.build()!,
      glass: glassAcc.build()!,
      carBody: mergeGeometries(carBodies)!,
      carLights: mergeGeometries(carLights)!,
    }
  }, [hw, hd])

  return (
    <group>
      <mesh geometry={geo.asphalt} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.68} metalness={0.05} />
      </mesh>
      <mesh geometry={geo.struct} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.62} metalness={0.28} />
      </mesh>
      <mesh geometry={geo.markings} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.78} />
      </mesh>
      <mesh geometry={geo.glass}>
        <meshPhysicalMaterial vertexColors roughness={0.08} metalness={0.2} emissive="#ffdfa0" emissiveIntensity={dusk ? 0.65 : 0.08} />
      </mesh>
      <mesh geometry={geo.glow}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={geo.carBody} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.24} metalness={0.56} envMapIntensity={1.3} />
      </mesh>
      <mesh geometry={geo.carLights}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      {/* Subtle warm dusk pools under the rear parking canopy & security entry gate */}
      {dusk && (
        <>
          <pointLight position={[0, 2.75, -(hd + 11.1)]} color="#ffe4b0" intensity={14} distance={26} decay={1.8} />
          <mesh rotation-x={-Math.PI / 2} position={[-(hw + 4.4), 0.07, hd + 1.8]}>
            <planeGeometry args={[7.5, 6.5]} />
            <meshBasicMaterial map={lampGlow} color="#ffe2a8" transparent opacity={0.26} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  )
}

/**
 * Interactive 3D Ground · Podium Parking & Lobby Cutaway Plan (shown when Floor 0 / Podium is selected).
 * Reveals the complete internal stilt parking layout, 16 covered car bays (including 4 EV-ready bays & 2 accessible bays),
 * 12-slot two-wheeler zone, one-way circulation loop, central residential lift lobby & separated front commercial arcade.
 */
export function PodiumParkingPlan() {
  const project = useAppStore((s) => s.project)
  const spec = project.building
  const core = spec.core
  const root = useRef<THREE.Group>(null)
  const anim = useRef(0)

  useFrame((_, dt) => {
    anim.current = Math.min(1, anim.current + dt * 2.4)
    const e = 1 - Math.pow(1 - anim.current, 3)
    if (root.current) root.current.scale.y = Math.max(0.001, e)
  })

  const geo = useMemo(() => {
    const deck = new Acc()
    const walls = new Acc()
    const lines = new Acc()
    const glowAcc = new Acc()
    const carBodies: THREE.BufferGeometry[] = []
    const carLights: THREE.BufferGeometry[] = []

    const hw = spec.width / 2 + 1.4  // 17.4
    const hd = spec.depth / 2 + 1.1  // 10.1

    // 1. Epoxy-coated dark concrete stilt parking slab + zone floor finishes
    deck.box(hw * 2, 0.1, hd * 2, 0, 0.05, 0, '#464a50')
    // Front South Commercial Retail Arcade strip (separated cleanly from resident stilt parking)
    deck.box(hw * 2 - 0.6, 0.12, 4.4, 0, 0.06, hd - 2.3, '#ddd2be')
    // Central Residential Lift Lobby & Concierge marble floor
    deck.box(core.w + 2.4, 0.13, core.d + 1.8, core.x + core.w / 2, 0.065, core.z + core.d / 2, '#e8dfd0')
    // Pedestrian safety walkway + zebra crossing from parking aisle straight into lift lobby
    for (let s = 0; s < 5; s++) {
      lines.box(0.45, 0.016, 1.8, -1.6 + s * 0.8, 0.115, -4.4, '#f0ece2')
    }

    // 2. Cutaway architectural walls: separation wall between retail arcade & stilt parking + lift core enclosure
    walls.box(10.8, 1.05, 0.24, -10.8, 0.575, hd - 4.55, '#dfd8cc')
    walls.box(10.8, 1.05, 0.24, 10.8, 0.575, hd - 4.55, '#dfd8cc')
    // Central lift & stair core walls + reception concierge desk
    walls.box(core.w, 1.2, core.d, core.x + core.w / 2, 0.65, core.z + core.d / 2, '#8b8277')
    walls.box(2.6, 0.92, 0.62, 0, 0.52, core.z + core.d + 0.9, '#b58d58')
    glowAcc.box(2.4, 0.06, 0.1, 0, 0.98, core.z + core.d + 1.18, '#ffe7b3')

    // 3. Structural stilt columns with yellow/black safety corner guards
    const colXs = [-16.2, -10.4, -4.6, 4.6, 10.4, 16.2]
    const colZs = [-9.2, -3.6, 4.4]
    for (const cx of colXs) {
      for (const cz of colZs) {
        if (Math.abs(cx) < 5.5 && Math.abs(cz) < 3.8) continue // inside lift core
        walls.box(0.58, 1.35, 0.58, cx, 0.725, cz, '#b8b0a3')
        lines.box(0.62, 0.22, 0.62, cx, 0.32, cz, '#e5b93c')
        lines.box(0.62, 0.16, 0.62, cx, 0.52, cz, '#212326')
      }
    }

    // 4. North Row: 10 Covered Stilt Car Bays (P-01 to P-10, including 4 EV-ready bays on the West side)
    const bayW = 2.85, bayD = 4.95
    const northZ = -hd + bayD / 2 + 0.35 // -7.28
    const northXs = [-14.2, -11.35, -8.5, -5.65, -2.8, 2.8, 5.65, 8.5, 11.35, 14.2]
    const palette = ['#d8d3c9', '#2b3e54', '#7e2b2f', '#384c42', '#b9c0c7', '#21252b', '#a8906e', '#46586e']

    northXs.forEach((bx, idx) => {
      const isEv = idx < 4
      const isAcc = idx === 4 || idx === 5
      if (isEv) {
        lines.box(bayW - 0.24, 0.014, bayD - 0.24, bx, 0.112, northZ, '#217049')
        pushEvCharger(walls, glowAcc, bx, 0.1, northZ - bayD / 2 + 0.26, 0)
      } else if (isAcc) {
        lines.box(bayW - 0.24, 0.014, bayD - 0.24, bx, 0.112, northZ, '#29609c')
      }
      // Crisp white bay dividers + concrete wheel stop
      lines.box(0.09, 0.016, bayD, bx - bayW / 2, 0.114, northZ, '#ece8de')
      lines.box(0.09, 0.016, bayD, bx + bayW / 2, 0.114, northZ, '#ece8de')
      walls.box(1.8, 0.12, 0.16, bx, 0.16, northZ - bayD / 2 + 0.95, '#c6c0b4')

      // Park cars in 7 of 10 north bays
      if (idx !== 2 && idx !== 5 && idx !== 8) {
        pushParkedCar(carBodies, carLights, bx, 0.1, northZ + 0.2, idx % 2 === 0 ? 0 : Math.PI, palette[idx % palette.length], idx % 3 === 1)
      }
    })

    // 5. Mid-East & Mid-West Wings: 6 Additional Covered Car Bays (P-11 to P-16) flanking the Lift Core
    const wingSlots: { x: number; z: number; rotY: number; parked: boolean; col: string; suv: boolean }[] = [
      // West wing (3 bays facing east toward circulation aisle)
      { x: -13.6, z: -0.6, rotY: Math.PI / 2, parked: true,  col: '#314458', suv: true },
      { x: -13.6, z: 2.35, rotY: Math.PI / 2, parked: true,  col: '#dcd7ce', suv: false },
      { x: -8.6,  z: 2.35, rotY: 0,           parked: false, col: '#2b2e33', suv: false },
      // East wing (3 bays facing west toward circulation aisle)
      { x: 13.6,  z: -0.6, rotY: -Math.PI / 2, parked: true,  col: '#6e2c2f', suv: false },
      { x: 13.6,  z: 2.35, rotY: -Math.PI / 2, parked: false, col: '#3d4c41', suv: true },
      { x: 8.6,   z: 2.35, rotY: 0,            parked: true,  col: '#c2c8ce', suv: true },
    ]
    wingSlots.forEach((sl) => {
      const horiz = Math.abs(sl.rotY) > 0.5
      const w = horiz ? 4.85 : 2.85, d = horiz ? 2.8 : 4.65
      lines.box(0.09, 0.016, d, sl.x - w / 2, 0.114, sl.z, '#ece8de')
      lines.box(0.09, 0.016, d, sl.x + w / 2, 0.114, sl.z, '#ece8de')
      lines.box(w, 0.016, 0.09, sl.x, 0.114, sl.z - d / 2, '#ece8de')
      lines.box(w, 0.016, 0.09, sl.x, 0.114, sl.z + d / 2, '#ece8de')
      if (sl.parked) {
        pushParkedCar(carBodies, carLights, sl.x, 0.1, sl.z, sl.rotY, sl.col, sl.suv)
      }
    })

    // 6. Dedicated Two-Wheeler / Scooter Parking Zone (West-Center Bay, 6 marked slots)
    lines.box(4.8, 0.014, 2.3, -8.5, 0.112, -1.2, '#5a5347')
    const scCols = ['#c8493a', '#e4dfd6', '#2e5578', '#3c6e4e', '#d19b38']
    for (let s = 0; s < 6; s++) {
      const sx = -10.5 + s * 0.8
      lines.box(0.06, 0.016, 2.2, sx - 0.4, 0.115, -1.2, '#e8e4da')
      if (s !== 3) pushScooter(carBodies, sx, 0.11, -1.2, 0, scCols[s % scCols.length])
    }

    // 7. Internal One-Way Drive Aisle Arrows & Entry/Exit Markings
    pushFloorArrow(lines, -14.2, 0.116, -3.5, Math.PI / 2)
    pushFloorArrow(lines, -6.5,  0.116, -3.5, Math.PI / 2)
    pushFloorArrow(lines, 0,     0.116, -3.5, Math.PI / 2)
    pushFloorArrow(lines, 7.0,   0.116, -3.5, Math.PI / 2)
    pushFloorArrow(lines, 14.2,  0.116, -3.5, Math.PI / 2)

    return {
      deck: deck.build()!,
      walls: walls.build()!,
      lines: lines.build()!,
      glow: glowAcc.build()!,
      carBody: mergeGeometries(carBodies)!,
      carLights: mergeGeometries(carLights)!,
    }
  }, [core.d, core.w, core.x, core.z, spec.depth, spec.width])

  return (
    <group position={[0, 0.02, 0]}>
      <group ref={root}>
        <mesh geometry={geo.deck} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.78} metalness={0.08} />
        </mesh>
        <mesh geometry={geo.walls} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.75} metalness={0.12} />
        </mesh>
        <mesh geometry={geo.lines} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.7} />
        </mesh>
        <mesh geometry={geo.glow}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
        <mesh geometry={geo.carBody} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.24} metalness={0.56} envMapIntensity={1.3} />
        </mesh>
        <mesh geometry={geo.carLights}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>

        {/* Architectural zone callout tags matching FloorPlan3D */}
        <Html position={[-10.2, 1.9, -7.2]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
          <div className="plan-tag">
            <i style={{ background: '#3de08c' }} />
            <b>EV Charging Zone</b>
            <span>4 Fast Bays</span>
          </div>
        </Html>
        <Html position={[8.6, 1.9, -7.2]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
          <div className="plan-tag">
            <i style={{ background: '#d6a85c' }} />
            <b>Stilt Parking</b>
            <span>16 Covered Bays</span>
          </div>
        </Html>
        <Html position={[-8.5, 1.6, -1.2]} center zIndexRange={[11, 0]} style={{ pointerEvents: 'none' }}>
          <div className="plan-tag plan-tag--core">Two-Wheelers</div>
        </Html>
        <Html position={[core.x + core.w / 2, 1.9, core.z + core.d / 2]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
          <div className="plan-tag plan-tag--core">Lobby · Lifts · Concierge</div>
        </Html>
        <Html position={[0, 1.7, spec.depth / 2 - 1.1]} center zIndexRange={[11, 0]} style={{ pointerEvents: 'none' }}>
          <div className="plan-tag">
            <i style={{ background: '#e0b04a' }} />
            <b>Commercial Arcade</b>
          </div>
        </Html>
        <Html position={[-(spec.width / 2 + 6.2), 2.2, 2.0]} center zIndexRange={[11, 0]} style={{ pointerEvents: 'none' }}>
          <div className="plan-tag">
            <i style={{ background: '#5be398' }} />
            <b>Entry Ramp</b>
          </div>
        </Html>
        <Html position={[spec.width / 2 + 6.2, 2.2, 2.0]} center zIndexRange={[11, 0]} style={{ pointerEvents: 'none' }}>
          <div className="plan-tag">
            <i style={{ background: '#ffd27a' }} />
            <b>Exit Ramp</b>
          </div>
        </Html>
      </group>
    </group>
  )
}
