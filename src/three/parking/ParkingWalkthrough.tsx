import { ContactShadows, Environment, Html, Lightformer } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PARKING_BAYS, PARKING_COLUMNS, PARKING_H, podiumParkingLayout, SCOOTER_SLOTS } from '@/data/parking/podiumParking'
import { Acc } from '@/three/building/floorGeometry'
import { INTERIOR_ORIGIN } from '@/three/interior/Interior'

interface Props {
  emptyDeck: boolean
  showHotspots: boolean
  quality: 'high' | 'low'
  onGoto: (stationId: string) => void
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

/** High-detail interior parked vehicle (metallic body, glass cabin, side mirrors, grille, alloys, plates, lights). */
function pushDetailedCar(
  bodyParts: THREE.BufferGeometry[],
  glassParts: THREE.BufferGeometry[],
  lightParts: THREE.BufferGeometry[],
  x: number,
  z: number,
  rotY: number,
  color: string,
  suv: boolean,
) {
  const len = suv ? 4.42 : 4.22
  const w = 1.82
  const cabLen = suv ? 2.65 : 2.1
  const cabH = suv ? 0.64 : 0.52
  const cabOffZ = suv ? -0.32 : -0.18

  const add = (g: THREE.BufferGeometry, col: string, target: THREE.BufferGeometry[]) => {
    if (rotY) g.rotateY(rotY)
    g.translate(x, 0, z)
    target.push(colored(g, col))
  }

  // Sculpted lower chassis + bumpers
  const lower = new THREE.BoxGeometry(w, 0.56, len); lower.translate(0, 0.55, 0)
  add(lower, color, bodyParts)
  const hood = new THREE.BoxGeometry(w - 0.12, 0.12, len * 0.34); hood.translate(0, 0.85, len * 0.28)
  add(hood, color, bodyParts)
  const skirt = new THREE.BoxGeometry(w + 0.04, 0.14, len + 0.06); skirt.translate(0, 0.28, 0)
  add(skirt, '#1b1d21', bodyParts)
  const grille = new THREE.BoxGeometry(1.32, 0.28, 0.08); grille.translate(0, 0.52, len / 2 + 0.02)
  add(grille, '#17191c', bodyParts)
  // Front & rear crisp license plates
  const plateF = new THREE.BoxGeometry(0.46, 0.11, 0.03); plateF.translate(0, 0.36, len / 2 + 0.04)
  add(plateF, '#f0eee8', bodyParts)
  const plateR = new THREE.BoxGeometry(0.46, 0.11, 0.03); plateR.translate(0, 0.48, -len / 2 - 0.04)
  add(plateR, '#f0eee8', bodyParts)
  // Greenhouse glass cabin + painted roof cap + A/B/C pillar tone
  const cab = new THREE.BoxGeometry(1.56, cabH, cabLen); cab.translate(0, 0.84 + cabH / 2, cabOffZ)
  add(cab, '#19222c', glassParts)
  const roof = new THREE.BoxGeometry(1.48, 0.07, cabLen - 0.26); roof.translate(0, 0.84 + cabH + 0.03, cabOffZ)
  add(roof, color, bodyParts)
  // Side mirrors
  for (const sx of [-1, 1]) {
    const mir = new THREE.BoxGeometry(0.18, 0.11, 0.13); mir.translate(sx * (w / 2 + 0.06), 0.96, cabOffZ + cabLen * 0.36)
    add(mir, color, bodyParts)
  }
  // 4 Wheels + metallic multi-spoke alloy hubs
  for (const wx of [-0.88, 0.88]) {
    for (const wz of [-1.28, 1.28]) {
      const tire = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 16)
      tire.rotateZ(Math.PI / 2); tire.translate(wx, 0.33, wz)
      add(tire, '#151618', bodyParts)
      const rim = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12)
      rim.rotateZ(Math.PI / 2); rim.translate(wx, 0.33, wz)
      add(rim, '#cfd4da', bodyParts)
    }
  }
  // LED DRL headlights & taillights
  for (const lx of [-0.6, 0.6]) {
    const head = new THREE.BoxGeometry(0.34, 0.13, 0.06); head.translate(lx, 0.62, len / 2 + 0.02)
    add(head, '#fff6df', lightParts)
    const tail = new THREE.BoxGeometry(0.38, 0.12, 0.06); tail.translate(lx, 0.66, -len / 2 - 0.02)
    add(tail, '#e23526', lightParts)
  }
}

function pushDetailedScooter(bodyParts: THREE.BufferGeometry[], x: number, z: number, color: string) {
  const add = (g: THREE.BufferGeometry, col: string) => {
    g.translate(x, 0, z)
    bodyParts.push(colored(g, col))
  }
  const deck = new THREE.BoxGeometry(0.44, 0.34, 1.5); deck.translate(0, 0.46, 0)
  add(deck, color)
  const seat = new THREE.BoxGeometry(0.38, 0.14, 0.72); seat.translate(0, 0.72, 0.24)
  add(seat, '#1f2024')
  const apron = new THREE.BoxGeometry(0.4, 0.68, 0.22); apron.translate(0, 0.72, -0.58)
  add(apron, color)
  const bar = new THREE.BoxGeometry(0.7, 0.06, 0.08); bar.translate(0, 1.08, -0.55)
  add(bar, '#25272b')
  for (const wz of [-0.56, 0.56]) {
    const wh = new THREE.CylinderGeometry(0.23, 0.23, 0.13, 12)
    wh.rotateZ(Math.PI / 2); wh.translate(0, 0.23, wz)
    add(wh, '#16171a')
  }
}

function makeSignTex(text: string, bg: string, fg: string, sub?: string) {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = bg
  g.fillRect(0, 0, c.width, c.height)
  g.strokeStyle = fg
  g.lineWidth = 5
  g.strokeRect(8, 8, c.width - 16, c.height - 16)
  g.fillStyle = fg
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = sub ? '700 44px "Inter", Arial, sans-serif' : '700 50px "Inter", Arial, sans-serif'
  g.fillText(text, c.width / 2, sub ? 48 : 66)
  if (sub) {
    g.font = '600 24px "Inter", Arial, sans-serif'
    g.fillStyle = 'rgba(255,255,255,0.82)'
    g.fillText(sub, c.width / 2, 92)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Procedural polished epoxy-concrete parking deck texture with subtle expansion joints. */
function makeEpoxyDeckTex() {
  const S = 512
  const c = document.createElement('canvas')
  c.width = S; c.height = S
  const g = c.getContext('2d')!
  g.fillStyle = '#43484f'
  g.fillRect(0, 0, S, S)
  // Subtle aggregate micro-speckle
  for (let i = 0; i < 4200; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1
    const px = Math.abs(x) * S, py = Math.abs(y) * S
    const v = 58 + (i % 24)
    g.fillStyle = `rgb(${v},${v + 3},${v + 7})`
    g.fillRect(px, py, 2, 2)
  }
  // Crisp concrete control joint grid
  g.strokeStyle = 'rgba(22,24,28,0.45)'
  g.lineWidth = 3
  g.strokeRect(1.5, 1.5, S - 3, S - 3)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(12, 8)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function pushArrow(acc: Acc, x: number, y: number, z: number, rotY: number) {
  acc.box(0.24, 0.008, 1.5, x, y, z, '#ece8de', rotY)
  const tipX = x + Math.sin(rotY) * 0.82
  const tipZ = z + Math.cos(rotY) * 0.82
  acc.box(0.68, 0.008, 0.22, tipX - Math.cos(rotY) * 0.2, y, tipZ + Math.sin(rotY) * 0.2, '#ece8de', rotY + Math.PI / 4)
  acc.box(0.68, 0.008, 0.22, tipX + Math.cos(rotY) * 0.2, y, tipZ - Math.sin(rotY) * 0.2, '#ece8de', rotY - Math.PI / 4)
}

/**
 * Full first-person 3D interior of the Ground · Podium Covered Car Parking Area & Residential Lift Lobby.
 * Includes concrete deck, painted parking bays, striped columns, overhead HVAC ducts, red sprinkler pipes,
 * suspended linear LED battens, EV fast-chargers, security boom-barriers, glass-and-marble elevator lobby,
 * and parked vehicles (toggleable via `emptyDeck`).
 */
export default function ParkingInterior({ emptyDeck, showHotspots, quality, onGoto }: Props) {
  const [W, D] = podiumParkingLayout.size
  const H = PARKING_H

  const deckTex = useMemo(makeEpoxyDeckTex, [])
  const signs = useMemo(() => ({
    ev: makeSignTex('EV CHARGING ZONE', '#12492f', '#57f2a4', 'BAYS EV-01 TO EV-04 · DC FAST'),
    lobby: makeSignTex('RESIDENTIAL LIFT LOBBY', '#241e18', '#e5c17b', 'TOWERS & CONCIERGE ➔'),
    exit: makeSignTex('EXIT RAMP ➔', '#163f2a', '#6ef0aa', 'HEIGHT LIMIT 2.4 M'),
    entry: makeSignTex('PODIUM PARKING ENTRY', '#23262c', '#ffd47a', 'ONE-WAY CIRCULATION · 10 KM/H'),
  }), [])

  // Static architectural garage shell, MEP overhead services, columns, markings, chargers & Lift Lobby
  const arch = useMemo(() => {
    const concrete = new Acc()
    const metal = new Acc()
    const pipes = new Acc()
    const markings = new Acc()
    const glowAcc = new Acc()
    const lobbyFinish = new Acc()
    const glassAcc = new Acc()

    // 1. Perimeter concrete walls with charcoal lower dado, yellow safety stripe & light concrete upper wall
    const wallRuns: [number, number, number, number, boolean][] = [
      // [x0, z0, x1, z1, horiz]
      [0, 0, W, 0, true],       // North wall
      [0, D, W, D, true],       // South wall
      [0, 0, 0, 6.2, false],    // West north of entry portal
      [0, 11.2, 0, D, false],   // West south of entry portal
      [W, 0, W, 6.2, false],    // East north of exit portal
      [W, 11.2, W, D, false],   // East south of exit portal
    ]
    for (const [x0, z0, x1, z1, horiz] of wallRuns) {
      const len = horiz ? x1 - x0 : z1 - z0
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
      const w = horiz ? len : 0.28, d = horiz ? 0.28 : len
      // Lower charcoal dado (0..1.05), safety yellow stripe (1.05..1.20), light concrete upper (1.20..H)
      concrete.box(w, 1.05, d, cx, 0.525, cz, '#3e4248')
      markings.box(w + (horiz ? 0 : 0.012), 0.14, d + (horiz ? 0.012 : 0), cx, 1.12, cz, '#e3b83b')
      concrete.box(w, H - 1.19, d, cx, 1.19 + (H - 1.19) / 2, cz, '#cbc6bc')
    }
    // Overhead lintels above West Entry & East Exit portals (z = 6.2..11.2, y = 2.65..H)
    for (const px of [0, W]) {
      concrete.box(0.32, H - 2.65, 5.0, px, 2.65 + (H - 2.65) / 2, 8.7, '#cbc6bc')
      // Yellow/black striped 2.4 m overhead clearance bar suspended just inside each portal
      const bx = px === 0 ? 0.55 : W - 0.55
      for (let s = 0; s < 8; s++) {
        markings.box(0.12, 0.16, 0.56, bx, 2.48, 6.55 + s * 0.62, s % 2 === 0 ? '#e5b93c' : '#1b1d20')
      }
      // Boom barrier gate housing & striped arm at both portals
      const gx = px === 0 ? 1.2 : W - 1.2
      metal.box(0.36, 1.02, 0.36, gx, 0.51, 6.45, '#c65536')
      for (let s = 0; s < 6; s++) {
        markings.box(0.06, 0.08, 0.52, gx, 0.94, 6.8 + s * 0.54, s % 2 === 0 ? '#d83628' : '#f2efe8')
      }
      // Yellow/black speed bump inside portal
      for (let s = 0; s < 7; s++) {
        markings.box(0.42, 0.06, 0.62, px === 0 ? 2.1 : W - 2.1, 0.03, 6.6 + s * 0.7, s % 2 === 0 ? '#e5b93c' : '#1d1f23')
      }
    }

    // 2. Coffered concrete ceiling slab + transverse structural concrete beams (no z-fighting!)
    concrete.box(W + 0.6, 0.24, D + 0.6, W / 2, H + 0.12, D / 2, '#beb9b0')
    for (const bx of [2.1, 8.1, 14.1, 20.1, 26.1, 32.1]) {
      concrete.box(0.44, 0.34, D - 0.3, bx, H - 0.17, D / 2, '#b2ada4')
    }
    // Longitudinal main aisle beams
    concrete.box(W - 0.3, 0.28, 0.4, W / 2, H - 0.14, 5.15, '#b2ada4')
    concrete.box(W - 0.3, 0.28, 0.4, W / 2, H - 0.14, 12.2, '#b2ada4')

    // 3. Overhead MEP Services: Galvanized HVAC Ducts, Red Fire Sprinkler Pipes & Suspended Linear LED Battens
    // Main galvanized HVAC duct running along the center-north of the driving aisle
    metal.box(W - 2.0, 0.3, 0.68, W / 2, H - 0.46, 6.9, '#9da3aa')
    for (let v = 0; v < 8; v++) {
      metal.box(0.45, 0.08, 0.74, 4.5 + v * 3.9, H - 0.46, 6.9, '#7a8088') // flanged duct joints
    }
    // Red fire-fighting sprinkler mains running parallel along north & south sides of driving aisle
    pipes.box(W - 1.6, 0.075, 0.075, W / 2, H - 0.38, 10.2, '#bf2d26')
    pipes.box(W - 1.6, 0.06, 0.06, W / 2, H - 0.38, 3.2, '#bf2d26')
    // Suspended architectural linear LED garage battens casting bright crisp aisle illumination
    for (const lx of [5.1, 11.1, 17.1, 23.1, 29.1]) {
      for (const lz of [8.5, 2.8]) {
        metal.box(2.4, 0.06, 0.14, lx, H - 0.42, lz, '#2c2f34')
        glowAcc.box(2.3, 0.03, 0.1, lx, H - 0.46, lz, '#f6f9ff')
      }
    }
    // South wings linear LED battens
    for (const lx of [4.8, 10.2, 26.2, 31.8]) {
      metal.box(2.2, 0.06, 0.14, lx, H - 0.42, 16.2, '#2c2f34')
      glowAcc.box(2.1, 0.03, 0.1, lx, H - 0.46, 16.2, '#f6f9ff')
    }

    // 4. Structural Columns with yellow/black hazard corner guards
    for (const [cx, cz] of PARKING_COLUMNS) {
      concrete.box(0.48, H - 0.02, 0.48, cx, (H - 0.02) / 2, cz, '#b8b3aa')
      // Alternating yellow/black safety bumper bands (0.2..1.1 m)
      for (let b = 0; b < 5; b++) {
        markings.box(0.51, 0.16, 0.51, cx, 0.24 + b * 0.18, cz, b % 2 === 0 ? '#e5b93c' : '#1d1f23')
      }
    }

    // Red Fire Hose Reel Cabinets mounted cleanly on columns/walls
    for (const [fx, fz] of [[14.1, 5.44], [26.1, 5.44]] as const) {
      pipes.box(0.55, 0.72, 0.16, fx, 1.45, fz, '#c72c24')
      glassAcc.box(0.36, 0.46, 0.04, fx, 1.48, fz + 0.09, '#d8e6ee')
    }

    // Security Guard Booth right inside West Entry (x = 1.4, z = 13.2)
    concrete.box(2.1, 2.5, 2.5, 1.4, 1.25, 13.2, '#3a3c42')
    concrete.box(2.3, 0.16, 2.7, 1.4, 2.58, 13.2, '#ded8ce')
    glassAcc.box(2.16, 1.05, 1.85, 1.4, 1.62, 13.2, '#d5e6f0')
    glowAcc.box(1.5, 0.05, 1.5, 1.4, 2.38, 13.2, '#ffe9b8')

    // 5. All 16 Painted Car Parking Bays + Wheel Stops + EV Fast Chargers
    for (const b of PARKING_BAYS) {
      const northSide = b.z < 10
      // Bay floor surface tint for EV (emerald) & Accessible (blue)
      if (b.kind === 'ev') {
        markings.box(b.w - 0.24, 0.008, b.d - 0.24, b.x, 0.009, b.z, '#1b6641')
        // Sleek DC EV Fast Charger Pedestal + glowing emerald status bar + wallbox cable mount
        const cz = b.z - b.d / 2 + 0.34
        metal.box(0.36, 1.55, 0.26, b.x, 0.775, cz, '#23272d')
        metal.box(0.46, 0.08, 0.34, b.x, 0.04, cz, '#3b4048')
        glowAcc.box(0.24, 0.42, 0.04, b.x, 1.12, cz + 0.14, '#42f098')
        glowAcc.box(0.28, 0.06, 0.28, b.x, 1.56, cz, '#3de08c')
      } else if (b.kind === 'accessible') {
        markings.box(b.w - 0.24, 0.008, b.d - 0.24, b.x, 0.009, b.z, '#245b96')
      }

      // Crisp white painted bay divider lines
      markings.box(0.09, 0.01, b.d, b.x - b.w / 2, 0.01, b.z, '#ece8de')
      markings.box(0.09, 0.01, b.d, b.x + b.w / 2, 0.01, b.z, '#ece8de')
      // Back concrete wheel stop (1.1 m from back wall)
      const stopZ = northSide ? b.z - b.d / 2 + 1.05 : b.z + b.d / 2 - 1.05
      concrete.box(1.85, 0.13, 0.18, b.x, 0.065, stopZ, '#c4bfb4')
      markings.box(0.42, 0.135, 0.186, b.x - 0.55, 0.068, stopZ, '#e5b93c')
      markings.box(0.42, 0.135, 0.186, b.x + 0.55, 0.068, stopZ, '#e5b93c')
    }

    // 6. Two-Wheeler Parking Zone Markings (x = 1.0..6.5, z = 19.6)
    markings.box(5.8, 0.008, 2.5, 3.75, 0.009, 19.6, '#504b43')
    for (let s = 0; s <= 6; s++) {
      markings.box(0.07, 0.01, 2.5, 1.05 + s * 0.9, 0.01, 19.6, '#ece8de')
    }

    // 7. Main Aisle Lane Lines, Directional Arrows & Pedestrian Zebra Crossing to Lift Lobby
    for (let d = 0; d < 9; d++) {
      markings.box(1.8, 0.008, 0.12, 3.6 + d * 3.6, 0.009, 8.6, '#e5b93c')
    }
    pushArrow(markings, 7.2,  0.01, 7.2,  Math.PI / 2)
    pushArrow(markings, 15.0, 0.01, 7.2,  Math.PI / 2)
    pushArrow(markings, 25.0, 0.01, 7.2,  Math.PI / 2)
    pushArrow(markings, 28.5, 0.01, 10.1, -Math.PI / 2)
    pushArrow(markings, 12.0, 0.01, 10.1, -Math.PI / 2)
    // Pedestrian zebra crossing leading directly into the Lift Lobby entrance (x = 16.4..19.6, z = 9.2..11.8)
    for (let z = 0; z < 5; z++) {
      markings.box(0.42, 0.01, 2.2, 16.5 + z * 0.75, 0.01, 10.5, '#f2efe8')
    }

    // 8. Luxury Glass-Enclosed Residential Lift Lobby & Concierge Core (x: 13.5..22.5, z: 12.2..21.85)
    // Warm travertine marble lobby floor (1.6 cm raised cleanly above epoxy deck)
    lobbyFinish.box(9.0, 0.024, 9.6, 18.0, 0.012, 17.0, '#dfd4c1')
    // Dropped warm plaster & walnut-slat ceiling inside the Lift Lobby (y = 3.08)
    lobbyFinish.box(8.8, 0.14, 9.4, 18.0, 3.12, 17.0, '#f3eee5')
    glowAcc.box(7.4, 0.02, 0.08, 18.0, 3.04, 13.0, '#ffe6b8')
    glowAcc.box(7.4, 0.02, 0.08, 18.0, 3.04, 20.8, '#ffe6b8')
    // Lobby side walls (warm travertine stone finish inside, concrete outside)
    lobbyFinish.box(0.18, H, 9.6, 13.5, H / 2, 17.0, '#d8ccba')
    lobbyFinish.box(0.18, H, 9.6, 22.5, H / 2, 17.0, '#d8ccba')
    // South elevator feature wall (dark fluted stone + warm brass trim)
    lobbyFinish.box(8.8, H, 0.22, 18.0, H / 2, 21.72, '#3a342e')
    // Twin Brushed-Steel Elevators (x = 16.3 & 19.7, z = 21.55) with bronze architraves & glowing "G" floor display
    for (const ex of [16.3, 19.7]) {
      metal.box(1.52, 2.48, 0.16, ex, 1.24, 21.58, '#b58d54') // bronze surround
      metal.box(0.66, 2.34, 0.08, ex - 0.34, 1.17, 21.52, '#c5c9ce') // left lift door
      metal.box(0.66, 2.34, 0.08, ex + 0.34, 1.17, 21.52, '#c5c9ce') // right lift door
      glowAcc.box(0.34, 0.14, 0.04, ex, 2.66, 21.54, '#ffd98a') // illuminated floor display
    }
    // Central elevator call button panel
    metal.box(0.16, 0.36, 0.04, 18.0, 1.18, 21.56, '#b58d54')
    glowAcc.box(0.05, 0.05, 0.05, 18.0, 1.24, 21.55, '#ffe7ad')
    // Lobby front frameless glass partition (z = 12.2, open sliding entrance x = 16.5..19.5)
    metal.box(9.0, 0.14, 0.18, 18.0, 2.62, 12.2, '#2a2623') // bronze transom header
    metal.box(9.0, 0.08, 0.14, 18.0, 3.04, 12.2, '#2a2623')
    for (const gx of [15.0, 21.0]) {
      glassAcc.box(2.92, 2.52, 0.03, gx, 1.28, 12.2, '#cfe0eb')
      metal.box(0.08, 2.6, 0.12, gx - 1.46, 1.3, 12.2, '#2a2623')
      metal.box(0.08, 2.6, 0.12, gx + 1.46, 1.3, 12.2, '#2a2623')
    }
    glassAcc.box(8.8, 0.38, 0.03, 18.0, 2.86, 12.2, '#cfe0eb') // upper glass transom
    // Sculpted Marble & Oak Concierge Desk inside Lobby (x = 15.0, z = 16.5)
    lobbyFinish.box(0.82, 1.04, 2.45, 15.0, 0.54, 16.5, '#ede6da')
    lobbyFinish.box(0.92, 0.06, 2.55, 15.0, 1.08, 16.5, '#a88454')
    glowAcc.box(0.06, 0.05, 2.2, 15.44, 0.96, 16.5, '#ffe6b0')
    // Warm waiting bench on east wall of Lift Lobby (x = 21.7, z = 16.5)
    lobbyFinish.box(0.62, 0.44, 2.4, 21.75, 0.24, 16.5, '#a68b6c')
    lobbyFinish.box(0.66, 0.12, 2.44, 21.75, 0.5, 16.5, '#d8d0c2')

    return {
      concrete: concrete.build()!,
      metal: metal.build()!,
      pipes: pipes.build()!,
      markings: markings.build()!,
      glow: glowAcc.build()!,
      lobbyFinish: lobbyFinish.build()!,
      glass: glassAcc.build()!,
    }
  }, [D, H, W])

  // Parked vehicles & scooters (hidden cleanly when emptyDeck = true!)
  const vehicles = useMemo(() => {
    const carBodies: THREE.BufferGeometry[] = []
    const carGlass: THREE.BufferGeometry[] = []
    const carLights: THREE.BufferGeometry[] = []
    for (const b of PARKING_BAYS) {
      if (!b.car) continue
      pushDetailedCar(carBodies, carGlass, carLights, b.x, b.z, b.rotY, b.car.color, b.car.suv)
    }
    for (const sc of SCOOTER_SLOTS) {
      if (!sc.color) continue
      pushDetailedScooter(carBodies, sc.x, sc.z, sc.color)
    }
    return {
      body: mergeGeometries(carBodies)!,
      glass: mergeGeometries(carGlass)!,
      lights: mergeGeometries(carLights)!,
    }
  }, [])

  return (
    <group position={INTERIOR_ORIGIN}>
      {/* Polished epoxy-concrete parking floor */}
      <mesh rotation-x={-Math.PI / 2} position={[W / 2, 0, D / 2]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshPhysicalMaterial
          map={deckTex}
          roughness={0.34}
          metalness={0.08}
          clearcoat={0.42}
          clearcoatRoughness={0.28}
          envMapIntensity={1.05}
        />
      </mesh>

      {/* Architectural shell, columns, overhead HVAC/sprinklers, EV chargers & Lift Lobby */}
      <mesh geometry={arch.concrete} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.86} />
      </mesh>
      <mesh geometry={arch.metal} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.32} metalness={0.76} envMapIntensity={1.3} />
      </mesh>
      <mesh geometry={arch.pipes} castShadow>
        <meshStandardMaterial vertexColors roughness={0.36} metalness={0.45} />
      </mesh>
      <mesh geometry={arch.markings} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.62} />
      </mesh>
      <mesh geometry={arch.lobbyFinish} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.36} clearcoat={0.35} clearcoatRoughness={0.24} />
      </mesh>
      <mesh geometry={arch.glass}>
        <meshPhysicalMaterial vertexColors roughness={0.06} metalness={0.12} clearcoat={1} transparent opacity={0.26} depthWrite={false} />
      </mesh>
      <mesh geometry={arch.glow}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>

      {/* Hanging backlit architectural wayfinding signs */}
      <group position={[8.1, H - 0.65, 5.18]}>
        <mesh><boxGeometry args={[2.3, 0.56, 0.08]} /><meshStandardMaterial color="#1e2024" roughness={0.5} /></mesh>
        <mesh position={[0, 0, 0.045]}><planeGeometry args={[2.22, 0.5]} /><meshBasicMaterial map={signs.ev} toneMapped={false} /></mesh>
        <mesh position={[0, 0, -0.045]} rotation-y={Math.PI}><planeGeometry args={[2.22, 0.5]} /><meshBasicMaterial map={signs.ev} toneMapped={false} /></mesh>
      </group>
      <group position={[18.0, H - 0.65, 11.4]}>
        <mesh><boxGeometry args={[2.6, 0.58, 0.08]} /><meshStandardMaterial color="#1e2024" roughness={0.5} /></mesh>
        <mesh position={[0, 0, 0.045]}><planeGeometry args={[2.52, 0.52]} /><meshBasicMaterial map={signs.lobby} toneMapped={false} /></mesh>
        <mesh position={[0, 0, -0.045]} rotation-y={Math.PI}><planeGeometry args={[2.52, 0.52]} /><meshBasicMaterial map={signs.lobby} toneMapped={false} /></mesh>
      </group>
      <group position={[34.2, H - 0.68, 8.7]} rotation-y={-Math.PI / 2}>
        <mesh><boxGeometry args={[2.2, 0.54, 0.08]} /><meshStandardMaterial color="#1e2024" roughness={0.5} /></mesh>
        <mesh position={[0, 0, 0.045]}><planeGeometry args={[2.12, 0.48]} /><meshBasicMaterial map={signs.exit} toneMapped={false} /></mesh>
      </group>
      <group position={[1.8, H - 0.68, 8.7]} rotation-y={Math.PI / 2}>
        <mesh><boxGeometry args={[2.5, 0.54, 0.08]} /><meshStandardMaterial color="#1e2024" roughness={0.5} /></mesh>
        <mesh position={[0, 0, 0.045]}><planeGeometry args={[2.42, 0.48]} /><meshBasicMaterial map={signs.entry} toneMapped={false} /></mesh>
      </group>

      {/* Convex circular traffic safety mirror at the East Exit corner */}
      <mesh position={[35.55, 2.25, 11.55]} rotation={[0.14, -Math.PI * 0.72, 0]}>
        <sphereGeometry args={[0.38, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.35]} />
        <meshPhysicalMaterial color="#e6edf2" roughness={0.05} metalness={0.92} clearcoat={1} envMapIntensity={1.6} />
      </mesh>

      {/* Daylight sky portals outside the open West Entry & East Exit ramps so the garage feels connected to outdoors */}
      <mesh position={[-4.5, H / 2, 8.7]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[12, 7]} />
        <meshBasicMaterial color="#d8e6f2" toneMapped={false} />
      </mesh>
      <mesh position={[W + 4.5, H / 2, 8.7]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[12, 7]} />
        <meshBasicMaterial color="#d8e6f2" toneMapped={false} />
      </mesh>

      {/* Parked cars & scooters (hidden in Empty Deck mode so visitors can inspect bare bay sizes & clearances) */}
      {!emptyDeck && (
        <group>
          <mesh geometry={vehicles.body} castShadow receiveShadow>
            <meshPhysicalMaterial vertexColors roughness={0.22} metalness={0.58} clearcoat={0.85} clearcoatRoughness={0.12} envMapIntensity={1.45} />
          </mesh>
          <mesh geometry={vehicles.glass}>
            <meshPhysicalMaterial vertexColors roughness={0.06} metalness={0.45} clearcoat={1} envMapIntensity={1.7} />
          </mesh>
          <mesh geometry={vehicles.lights}>
            <meshBasicMaterial vertexColors toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* Parking garage balanced IBL + baked floor contact shadows (remounts cleanly on emptyDeck toggle!) */}
      <Environment resolution={256} environmentIntensity={0.58}>
        <Lightformer form="rect" intensity={2.4} color="#edf4ff" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[24, 14, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#fff1d8" position={[0, 4, 10]} scale={[14, 6, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#d6e8f8" position={[-18, 3, 0]} rotation-y={Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#d6e8f8" position={[18, 3, 0]} rotation-y={-Math.PI / 2} scale={[10, 6, 1]} />
      </Environment>
      <ContactShadows
        key={`parking-${emptyDeck ? 'empty' : 'cars'}`}
        position={[W / 2, 0.004, D / 2]}
        opacity={0.52}
        scale={Math.max(W, D) + 4}
        blur={2.0}
        far={2.6}
        resolution={quality === 'high' ? 512 : 256}
        frames={1}
        color="#14161a"
      />
      <hemisphereLight args={['#e8eff8', '#4d5056', 0.65]} />
      {podiumParkingLayout.lights.map((l, i) => (
        <pointLight
          key={i}
          position={[l.pos[0], l.pos[1], l.pos[2]]}
          intensity={l.intensity}
          distance={l.distance ?? 16}
          decay={1.65}
          color={l.color ?? '#eef4ff'}
        />
      ))}

      {/* Clickable 3D navigation hotspots in Free Explore mode */}
      {showHotspots && podiumParkingLayout.hotspots.map((h) => (
        <Html key={h.id} position={[h.pos[0], h.pos[1], h.pos[2]]} center zIndexRange={[20, 0]}>
          <button className="hotspot" onClick={() => onGoto(h.goto)} aria-label={`Go to ${h.label}`}>
            <span className="hotspot-dot" />
            <span className="hotspot-label">{h.label}</span>
          </button>
        </Html>
      ))}
    </group>
  )
}
