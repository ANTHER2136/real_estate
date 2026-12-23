import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Apartment, BuildingSpec, FloorDef } from '@/types/property'
import { getInterior } from '@/data/interiors'
import { apartmentBalcony, BROWN, SAND, TAUPE, WHITE, facadeMasses, type Mass } from './massing'

/**
 * Collects coloured boxes/meshes and merges them into a single BufferGeometry with BOTH
 * vertex colours AND clean UV coordinates so PBR plaster, tile, and 4x4 window atlas map properly.
 */
export class Acc {
  private parts: THREE.BufferGeometry[] = []

  /** Adds a box with world-scaled UVs, unit 0..1 UVs, or a specific tile in a 4x4 window atlas. */
  box(
    w: number, h: number, d: number,
    x: number, y: number, z: number,
    color: string,
    rotY = 0,
    uvMode: 'world' | 'unit' | 'atlas' = 'world',
    tileParam = 4.0,
  ) {
    const g = new THREE.BoxGeometry(w, h, d)
    const uv = g.attributes.uv as THREE.BufferAttribute
    if (uvMode === 'world') {
      const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
      for (let f = 0; f < 6; f++) {
        const [su, sv] = dims[f]
        for (let k = 0; k < 4; k++) {
          const i = f * 4 + k
          uv.setXY(i, (uv.getX(i) * su) / tileParam, (uv.getY(i) * sv) / tileParam)
        }
      }
      uv.needsUpdate = true
    } else if (uvMode === 'atlas') {
      const idx = ((tileParam | 0) % 16 + 16) % 16
      const gx = idx % 4
      const gy = 3 - Math.floor(idx / 4) // Canvas Y=0 is V=1
      const pad = 0.004
      const u0 = gx * 0.25 + pad, u1 = (gx + 1) * 0.25 - pad
      const v0 = gy * 0.25 + pad, v1 = (gy + 1) * 0.25 - pad
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
      }
      uv.needsUpdate = true
    }
    if (rotY) g.rotateY(rotY)
    g.translate(x, y, z)
    this.pushWithColor(g, color)
  }

  add(g: THREE.BufferGeometry, color: string, tileScale = 3.5) {
    const ng = g.index ? g.toNonIndexed() : g.clone()
    if (!ng.attributes.uv) {
      const pos = ng.attributes.position as THREE.BufferAttribute
      const nrm = ng.attributes.normal as THREE.BufferAttribute
      const uvArr = new Float32Array(pos.count * 2)
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i)
        const nx = Math.abs(nrm ? nrm.getX(i) : 0), ny = Math.abs(nrm ? nrm.getY(i) : 0), nz = Math.abs(nrm ? nrm.getZ(i) : 1)
        if (ny >= nx && ny >= nz) { uvArr[i * 2] = px / tileScale; uvArr[i * 2 + 1] = pz / tileScale }
        else if (nx >= nz) { uvArr[i * 2] = pz / tileScale; uvArr[i * 2 + 1] = py / tileScale }
        else { uvArr[i * 2] = px / tileScale; uvArr[i * 2 + 1] = py / tileScale }
      }
      ng.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2))
    }
    this.pushWithColor(ng, color)
  }

  private pushWithColor(g: THREE.BufferGeometry, color: string) {
    const ng = g.index ? g.toNonIndexed() : g
    const c = new THREE.Color(color)
    const n = ng.attributes.position.count
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b }
    ng.setAttribute('color', new THREE.BufferAttribute(arr, 3))
    this.parts.push(ng)
  }

  get empty() { return this.parts.length === 0 }

  build(): THREE.BufferGeometry | null {
    if (!this.parts.length) return null
    return mergeGeometries(this.parts, false)
  }
}

const rand = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const LIT = ['#fff4d6', '#ffe7b3', '#ffefd0', '#ffe0a3']
export const DARK_GLASS = ['#a8c0d6', '#9bb5cc', '#b8cce0']

export interface FloorGeo {
  cladding: THREE.BufferGeometry | null
  trim: THREE.BufferGeometry | null
  glassLit: THREE.BufferGeometry | null
  glassDark: THREE.BufferGeometry | null
  soffitGlow: THREE.BufferGeometry | null
  balconyGlass: THREE.BufferGeometry | null
  rail: THREE.BufferGeometry | null
  roof: THREE.BufferGeometry | null
  extras: {
    signs: { text: string; x: number; y: number; z: number; w: number; h: number; ry: number }[]
    jaalis: { x: number; y: number; z: number; w: number; h: number; ry: number }[]
  }
}

/**
 * Builds a single architectural floor with DEEP RECESSED LOGGIA BAYS across the entire
 * elevation — matching the dense pier-and-recess rhythm, warm soffit spill, stepped white
 * cornices, and terracotta pyramid crowns of `ddsr-heights.webp`.
 */
export function buildFloorGeometry(spec: BuildingSpec, floor: FloorDef, apts: Apartment[]): FloorGeo {
  const H = floor.height
  const cl = new Acc(), tr = new Acc(), glLit = new Acc(), glDark = new Acc(), sof = new Acc(), glBal = new Acc(), rl = new Acc(), rf = new Acc()
  const R = rand(floor.index * 977 + 13)
  const masses = facadeMasses(spec)
  const n = spec.residentialFloors
  const signs: FloorGeo['extras']['signs'] = []
  const jaalis: FloorGeo['extras']['jaalis'] = []

  // Helper: adds a deeply recessed architectural bay along Z (front/back) or X (left/right)
  const addRecessedBayZ = (bx: number, bayW: number, outerZ: number, zSign: number, pierColor: string, hasRail: boolean, floorIdx: number) => {
    const recessD = 0.62
    const innerZ = outerZ - zSign * recessD
    const winW = Math.max(0.9, bayW - 0.34)
    const sillY = hasRail ? 0.14 : 0.62
    const winH = H - sillY - 0.24
    const cy = sillY + winH / 2
    const lit = R() < 0.78
    const tileIdx = lit ? ((R() * 12) | 0) : (12 + ((R() * 4) | 0))

    // recessed glazing plane sitting 0.56m BACK inside the deep bay
    if (lit) glLit.box(winW, winH, 0.06, bx, cy, innerZ + zSign * 0.05, '#ffffff', 0, 'atlas', tileIdx)
    else glDark.box(winW, winH, 0.06, bx, cy, innerZ + zSign * 0.05, '#ffffff', 0, 'atlas', tileIdx)

    // deep cheek walls (left/right fins of the loggia pocket)
    cl.box(0.28, H, recessD + 0.08, bx - bayW / 2, H / 2, innerZ + zSign * (recessD / 2), pierColor)
    cl.box(0.28, H, recessD + 0.08, bx + bayW / 2, H / 2, innerZ + zSign * (recessD / 2), pierColor)

    // recessed upper spandrel beam + projecting balcony slab lip
    cl.box(bayW + 0.08, 0.24, recessD + 0.12, bx, H - 0.12, innerZ + zSign * (recessD / 2), pierColor)
    tr.box(bayW + 0.12, 0.14, recessD + 0.22, bx, 0.06, innerZ + zSign * (recessD / 2 + 0.04), WHITE)

    // warm recessed soffit ceiling glow inside lit loggias (signature architectural ArchViz depth!)
    if (lit) {
      sof.box(winW - 0.06, 0.04, recessD * 0.78, bx, H - 0.26, innerZ + zSign * (recessD * 0.44), '#ffd68a')
    }

    if (hasRail) {
      // recessed balcony balustrade (dark bronze top/bottom rail + glass infill + vertical pickets)
      const rz = outerZ - zSign * 0.04
      rl.box(bayW - 0.22, 0.055, 0.06, bx, 1.04, rz, '#232220')
      rl.box(bayW - 0.22, 0.045, 0.05, bx, 0.16, rz, '#232220')
      glBal.box(bayW - 0.26, 0.84, 0.025, bx, 0.6, rz, '#a7c2d4', 0, 'unit')
      for (const px of [-0.32, 0, 0.32]) {
        rl.box(0.035, 0.9, 0.04, bx + px * (bayW - 0.3), 0.6, rz, '#232220')
      }
    } else {
      // solid lower parapet spandrel apron + crisp white window sill ledge
      cl.box(bayW - 0.22, sillY, 0.22, bx, sillY / 2, outerZ - zSign * 0.12, '#9e866b')
      tr.box(bayW - 0.16, 0.09, 0.28, bx, sillY + 0.03, outerZ - zSign * 0.1, WHITE)
    }

    // subtle horizontal decorative molding on every 4th floor
    if (floorIdx % 4 === 0) {
      tr.box(bayW + 0.24, 0.22, 0.32, bx, H - 0.11, outerZ + zSign * 0.14, WHITE)
    }
  }

  const addRecessedBayX = (bz: number, bayW: number, outerX: number, xSign: number, pierColor: string) => {
    const recessD = 0.56
    const innerX = outerX - xSign * recessD
    const winW = Math.max(0.9, bayW - 0.34)
    const sillY = 0.38
    const winH = H - sillY - 0.24
    const cy = sillY + winH / 2
    const lit = R() < 0.74
    const tileIdx = lit ? ((R() * 12) | 0) : (12 + ((R() * 4) | 0))

    if (lit) glLit.box(0.06, winH, winW, innerX + xSign * 0.05, cy, bz, '#ffffff', 0, 'atlas', tileIdx)
    else glDark.box(0.06, winH, winW, innerX + xSign * 0.05, cy, bz, '#ffffff', 0, 'atlas', tileIdx)

    // projecting side piers & horizontal spandrel
    cl.box(recessD + 0.08, H, 0.28, innerX + xSign * (recessD / 2), H / 2, bz - bayW / 2, pierColor)
    cl.box(recessD + 0.08, H, 0.28, innerX + xSign * (recessD / 2), H / 2, bz + bayW / 2, pierColor)
    cl.box(recessD + 0.12, 0.24, bayW + 0.08, innerX + xSign * (recessD / 2), H - 0.12, bz, pierColor)
    tr.box(recessD + 0.2, 0.14, bayW + 0.12, innerX + xSign * (recessD / 2 + 0.04), 0.06, bz, WHITE)

    if (lit) sof.box(recessD * 0.75, 0.04, winW - 0.06, innerX + xSign * (recessD * 0.42), H - 0.26, bz, '#ffd68a')

    // side balcony glass rail
    const rx = outerX - xSign * 0.04
    rl.box(0.06, 0.055, bayW - 0.22, rx, 1.04, bz, '#232220')
    glBal.box(0.025, 0.84, bayW - 0.26, rx, 0.6, bz, '#a7c2d4', 0, 'unit')
  }

  if (floor.kind === 'residential') {
    const idx = floor.index
    for (const m of masses) {
      if (idx > m.top) continue
      const w = m.x1 - m.x0, d = m.zFront - m.zBack
      const cx = (m.x0 + m.x1) / 2, cz = (m.zFront + m.zBack) / 2
      const recess = 0.62

      // Recessed inner structural core (pulled inward along Z and end-X so outer bays create real 3D shadow pockets!)
      const coreD = Math.max(2, d - recess * 2)
      const isEndL = m.id === 'strip-l', isEndR = m.id === 'strip-r'
      const coreX0 = isEndL ? m.x0 + 0.56 : m.x0
      const coreX1 = isEndR ? m.x1 - 0.56 : m.x1
      cl.box(coreX1 - coreX0, H, coreD, (coreX0 + coreX1) / 2, H / 2, cz, m.color)

      // continuous floor slab edge (crisp shadow line) + stepped cornice band every 4th floor & top
      tr.box(w + 0.18, 0.18, d + 0.18, cx, -0.09, cz, WHITE)
      if (idx % 4 === 0 || idx === m.top) {
        tr.box(w + 0.54, 0.28, d + 0.54, cx, H - 0.14, cz, WHITE)
        tr.box(w + 0.34, 0.16, d + 0.34, cx, H - 0.34, cz, '#d9cfc0')
      }

      // front (+z) & back (-z) rhythmic recessed loggia bays spanning the ENTIRE width of each mass!
      const bayCount = m.id === 'bay' ? 4 : m.id === 'wing-l' || m.id === 'wing-r' ? 3 : 2
      const bayW = w / bayCount
      const pierCol = m.fins ? BROWN : m.id === 'strip-l' || m.id === 'strip-r' ? '#7a6452' : '#9c856b'
      for (let b = 0; b < bayCount; b++) {
        const bx = m.x0 + (b + 0.5) * bayW
        const useBalconyRail = m.id !== 'bay' || b === 0 || b === bayCount - 1
        addRecessedBayZ(bx, bayW, m.zFront, 1, pierCol, useBalconyRail, idx)
        addRecessedBayZ(bx, bayW, m.zBack, -1, pierCol, useBalconyRail, idx)
      }

      // prominent vertical corner structural piers on each stepped mass (gives the iconic verticality of ddsr-heights.webp)
      for (const px of [m.x0 + 0.16, m.x1 - 0.16]) {
        cl.box(0.46, H, 0.42, px, H / 2, m.zFront + 0.08, m.fins ? BROWN : '#8d7560')
        cl.box(0.46, H, 0.42, px, H / 2, m.zBack - 0.08, m.fins ? BROWN : '#8d7560')
      }

      // side elevations on the outer end strips (deeply recessed side bays matching right side of ddsr-heights.webp!)
      if (isEndL || isEndR) {
        const sx = isEndR ? m.x1 : m.x0
        const xSign = isEndR ? 1 : -1
        const sideBays = 4
        const sbW = (d - 1.2) / sideBays
        for (let b = 0; b < sideBays; b++) {
          const bz = m.zBack + 0.6 + (b + 0.5) * sbW
          addRecessedBayX(bz, sbW, sx, xSign, '#826b58')
        }
        // strong vertical corner columns on the side face
        cl.box(0.44, H, 0.48, sx + xSign * 0.04, H / 2, m.zFront - 0.12, '#7a6350')
        cl.box(0.44, H, 0.48, sx + xSign * 0.04, H / 2, m.zBack + 0.12, '#7a6350')
      }
    }

    // projecting apartment balconies (aligned with interior layouts so fly-in lands on real balconies)
    for (const apt of apts) {
      const type = getInterior(apt.typeId === 'type-a' ? 'type-a' : 'type-b')
      const b = apartmentBalcony(apt, type)
      if (!b) continue
      const w = b.x1 - b.x0, d = b.z1 - b.z0
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2
      tr.box(w + 0.16, 0.22, d + 0.16, cx, -0.11, cz, WHITE)
      cl.box(w, 0.06, d, cx, 0.02, cz, '#b2a089')
      // subtle warm soffit strip under projecting balcony ceiling
      sof.box(w - 0.4, 0.03, d * 0.5, cx, H - 0.22, cz, '#ffd994')
      const sideZ = b.nz !== 0
      const outer = sideZ ? (b.nz > 0 ? b.z1 : b.z0) : 0
      const rail = (rw: number, rd: number, x: number, z: number) => {
        rl.box(rw, 0.055, rd, x, 1.04, z, '#232426')
        rl.box(rw, 0.045, rd, x, 0.04, z, '#232426')
        glBal.box(rw, 0.92, Math.max(0.025, rd * 0.45), x, 0.54, z, '#aec8d9', 0, 'unit')
      }
      if (sideZ) {
        rail(w, 0.06, cx, outer)
        rail(0.06, d, b.x0, cz)
        rail(0.06, d, b.x1, cz)
        const posts = Math.max(3, Math.round(w / 1.1) + 1)
        for (let p = 0; p < posts; p++) {
          rl.box(0.045, 1.04, 0.045, b.x0 + (p / (posts - 1)) * w, 0.52, outer, '#232426')
        }
      }
    }
  }

  // roof caps & stepped terracotta crowns for masses topping out on this floor
  if (floor.kind === 'residential') {
    for (const m of masses) {
      if (m.top !== floor.index) continue
      addCap(m, H, tr, cl, rf, rl, signs, jaalis, m.id === 'bay', n)
    }
  }
  if (floor.kind === 'terrace') {
    cl.box(10, 0.14, 5.5, -8.5, 0.07, 1.8, '#9b7b5b')
    for (let i = 0; i < 6; i++) {
      tr.box(1.5, 0.52, 0.78, -12.5 + i * 1.8, 0.26, 4.7, '#d9d1c5')
      cl.box(1.3, 0.36, 0.6, -12.5 + i * 1.8, 0.62, 4.7, '#3f6a35')
    }
    tr.box(3.4, 3.0, 3.4, 11.5, 1.5, -3, WHITE)
    cl.box(2.6, 2.2, 2.6, 9.2, 1.1, 4.8, '#cfc7b9')
    for (const x of [-12.5, -9.5, -6.5, -3.5]) {
      rl.box(0.14, 2.6, 0.14, x, 1.3, 4.4, '#3a332d')
      rl.box(0.14, 2.6, 0.14, x, 1.3, 0.4, '#3a332d')
    }
    for (let i = 0; i < 9; i++) rl.box(9.4, 0.1, 0.12, -8, 2.62, 0.4 + i * 0.5, '#6b4f39')
  }

  return {
    cladding: cl.build(),
    trim: tr.build(),
    glassLit: glLit.build(),
    glassDark: glDark.build(),
    soffitGlow: sof.build(),
    balconyGlass: glBal.build(),
    rail: rl.build(),
    roof: rf.build(),
    extras: { signs, jaalis },
  }
}

/** Classical parapet + terracotta pyramid crown with white hip ridges, illuminated jaali drum & spire finials. */
function addCap(
  m: Mass, H: number,
  tr: Acc, cl: Acc, rf: Acc, rl: Acc,
  signs: FloorGeo['extras']['signs'],
  jaalis: FloorGeo['extras']['jaalis'],
  hero: boolean, n: number,
) {
  const w = m.x1 - m.x0, d = m.zFront - m.zBack
  const cx = (m.x0 + m.x1) / 2, cz = (m.zFront + m.zBack) / 2

  // stepped classical parapet with white coping
  tr.box(w + 0.66, 0.26, d + 0.66, cx, H + 0.13, cz, WHITE)
  cl.box(w + 0.24, 0.9, 0.26, cx, H + 0.66, m.zFront + 0.08, m.color)
  cl.box(w + 0.24, 0.9, 0.26, cx, H + 0.66, m.zBack - 0.08, m.color)
  cl.box(0.26, 0.9, d + 0.24, m.x0 - 0.08, H + 0.66, cz, m.color)
  cl.box(0.26, 0.9, d + 0.24, m.x1 + 0.08, H + 0.66, cz, m.color)
  tr.box(w + 0.48, 0.2, 0.36, cx, H + 1.18, m.zFront + 0.08, WHITE)
  tr.box(w + 0.48, 0.2, 0.36, cx, H + 1.18, m.zBack - 0.08, WHITE)
  tr.box(0.36, 0.2, d + 0.48, m.x0 - 0.08, H + 1.18, cz, WHITE)
  tr.box(0.36, 0.2, d + 0.48, m.x1 + 0.08, H + 1.18, cz, WHITE)

  const crown = (cxp: number, czp: number, sideW: number, sideD: number, drum: number, height: number, signW = 0, addJaali = false, twinSpires = false) => {
    const baseY = H + 0.26
    tr.box(sideW + 0.7, 0.4, sideD + 0.7, cxp, baseY + 0.2, czp, WHITE)
    const dy = baseY + 0.4 + drum / 2
    cl.box(sideW - 0.2, drum, sideD - 0.2, cxp, dy, czp, '#9b8368')

    // fluted classical corner & intermediate pilasters on drum
    const xStops = addJaali ? [-1, -0.34, 0.34, 1] : [-1, 1]
    for (const sx of xStops) {
      for (const sz of [-1, 1]) {
        tr.box(0.44, drum + 0.14, 0.44, cxp + sx * (sideW / 2 - 0.16), dy, czp + sz * (sideD / 2 - 0.16), WHITE)
      }
    }
    if (addJaali) {
      jaalis.push({ x: cxp, y: dy - 0.25, z: czp + sideD / 2 - 0.04, w: sideW - 0.9, h: drum - 1.1, ry: 0 })
      jaalis.push({ x: cxp, y: dy - 0.25, z: czp - sideD / 2 + 0.04, w: sideW - 0.9, h: drum - 1.1, ry: Math.PI })
      jaalis.push({ x: cxp + sideW / 2 - 0.04, y: dy - 0.25, z: czp, w: sideD - 0.9, h: drum - 1.1, ry: Math.PI / 2 })
      jaalis.push({ x: cxp - sideW / 2 + 0.04, y: dy - 0.25, z: czp, w: sideD - 0.9, h: drum - 1.1, ry: -Math.PI / 2 })
    }

    // bold 2-tier classical white eave cornice
    const eaveY = baseY + 0.4 + drum
    tr.box(sideW + 1.0, 0.26, sideD + 1.0, cxp, eaveY + 0.13, czp, WHITE)
    tr.box(sideW + 1.38, 0.24, sideD + 1.38, cxp, eaveY + 0.36, czp, WHITE)

    // tiled terracotta pyramid with crisp clay tile repeat
    const side = Math.max(sideW, sideD)
    const radius = (side + 1.2) / Math.SQRT2
    const pyrY = eaveY + 0.48
    const g = new THREE.ConeGeometry(radius, height, 4, 1)
    g.rotateY(Math.PI / 4)
    g.scale((sideW + 1.2) / (side + 1.2), 1, (sideD + 1.2) / (side + 1.2))
    g.translate(cxp, pyrY + height / 2, czp)
    const uv = g.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5.0, uv.getY(i) * 3.0)
    rf.add(g, '#c25438')

    // crisp white hip-ridge ribs along all 4 corners of the pyramid roof
    const hx = (sideW + 1.2) / 2, hz = (sideD + 1.2) / 2
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const dx = sx * hx, dz = sz * hz
        const len = Math.hypot(dx, height, dz)
        const rib = new THREE.BoxGeometry(0.16, len, 0.16)
        const dir = new THREE.Vector3(-dx, height, -dz).normalize()
        rib.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir))
        rib.translate(cxp + dx * 0.5, pyrY + height * 0.5, czp + dz * 0.5)
        tr.add(rib, WHITE)
      }
    }

    // finial spire(s)
    const tipY = pyrY + height
    if (twinSpires) {
      for (const ox of [-1.4, 1.4]) {
        tr.box(0.45, 0.34, 0.45, cxp + ox, tipY - 0.4, czp, WHITE)
        const sp = new THREE.ConeGeometry(0.08, 3.8, 8)
        sp.translate(cxp + ox, tipY - 0.2 + 1.9, czp)
        rl.add(sp, '#f2eee6')
      }
      tr.box(3.1, 0.22, 0.28, cxp, tipY - 0.48, czp, WHITE)
    } else {
      tr.box(0.52, 0.36, 0.52, cxp, tipY + 0.14, czp, WHITE)
      const sp = new THREE.ConeGeometry(0.09, 3.5, 8)
      sp.translate(cxp, tipY + 0.32 + 1.75, czp)
      rl.add(sp, '#f2eee6')
    }

    if (signW) signs.push({ text: 'DDSR HEIGHTS', x: cxp, y: eaveY - 0.38, z: czp + sideD / 2 + 0.14, w: signW, h: 0.76, ry: 0 })
  }

  if (m.id === 'bay') crown(cx, cz, 8.6, 8.0, 4.4, 6.2, 7.6, true, true)
  else if (m.id === 'wing-r') crown(cx, cz, 6.6, 6.6, 2.6, 4.8)
  else if (m.id === 'wing-l') crown(cx, cz, 6.4, 6.4, 2.4, 4.6)
  else if (m.id === 'strip-l' || m.id === 'strip-r') crown(cx, cz, 3.8, 4.4, 1.8, 3.6)

  void hero
  void n
  void SAND
  void TAUPE
}

/** Podium: grand curved-corner double-height commercial arcade with recessed dark bronze glazing, backlit DDSR sign & jaali frieze. */
export function buildPodium(spec: BuildingSpec): {
  body: THREE.BufferGeometry
  trim: THREE.BufferGeometry
  glass: THREE.BufferGeometry
  rail: THREE.BufferGeometry
  signs: FloorGeo['extras']['signs']
} {
  const hw = spec.width / 2 + 1.9, hd = spec.depth / 2 + 1.6, h = spec.podiumHeight
  const r = 7.2
  const s = new THREE.Shape()
  s.moveTo(-hw, hd)
  s.lineTo(hw, hd)
  s.lineTo(hw, -hd + r)
  s.quadraticCurveTo(hw, -hd, hw - r, -hd)
  s.lineTo(-hw, -hd)
  s.closePath()
  const body = new THREE.ExtrudeGeometry(s, { depth: h - 0.55, bevelEnabled: false, curveSegments: 24 })
  body.rotateX(-Math.PI / 2)
  const bodyC = new Acc(); bodyC.add(body, '#bfa788', 4.0)

  const tr = new Acc(), gl = new Acc(), rl = new Acc()

  // bold 2-tier classical podium cornice
  tr.box(hw * 2 - r + 0.4, 0.34, 0.72, -r / 2, h - 0.17, hd + 0.08, WHITE)
  tr.box(hw * 2 - r + 0.16, 0.22, 0.5, -r / 2, h - 0.45, hd + 0.02, '#dfd6c8')
  tr.box(hw * 2 + 0.55, 0.36, 0.6, 0, h - 0.18, -hd, WHITE)
  tr.box(0.6, 0.36, hd * 2 + 0.55, -hw, h - 0.18, 0, WHITE)
  tr.box(0.6, 0.36, hd * 2 - r + 0.4, hw, h - 0.18, -r / 2, WHITE)

  // dark granite plinth base
  rl.box(hw * 2 - r + 0.3, 0.32, 0.4, -r / 2, 0.16, hd + 0.1, '#2f2a26')

  // front luxury commercial arcade bays with recessed columns, stone plinths & glowing signage fascia
  const R = rand(4242)
  const shopW = 3.8
  const x0 = -hw + 0.8, x1 = hw - r - 0.4
  const count = Math.floor((x1 - x0) / shopW)
  const step = (x1 - x0) / count
  for (let i = 0; i < count; i++) {
    const x = x0 + (i + 0.5) * step
    gl.box(step - 0.52, 3.35, 0.1, x, 1.98, hd + 0.04, R() < 0.9 ? LIT[(R() * LIT.length) | 0] : '#ffefc8', 0, 'unit')
    // dark bronze storefront header + crisp illuminated boutique fascia band
    rl.box(step - 0.36, 0.52, 0.24, x, 3.88, hd + 0.12, '#2a2420')
    tr.box(step - 0.48, 0.34, 0.26, x, 3.88, hd + 0.13, '#f3ebd8')
    // classical travertine piers with base plinth & capital
    bodyC.box(0.48, h - 0.55, 0.52, x - step / 2, (h - 0.55) / 2, hd + 0.18, '#a68e70')
    tr.box(0.62, 0.26, 0.64, x - step / 2, 0.13, hd + 0.18, WHITE)
    tr.box(0.6, 0.22, 0.62, x - step / 2, h - 0.62, hd + 0.18, WHITE)
  }

  // curved south-east corner grand showroom glazing (12 smooth chords + bronze mullions + cornice)
  const cxArc = hw - r, czArc = hd - r
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * (Math.PI / 2), a1 = ((i + 1) / 12) * (Math.PI / 2), am = (a0 + a1) / 2
    const chord = 2 * (r + 0.05) * Math.sin((a1 - a0) / 2)
    const x = cxArc + Math.sin(am) * (r + 0.05), z = czArc + Math.cos(am) * (r + 0.05)
    gl.box(chord - 0.12, 3.45, 0.1, x, 1.98, z, LIT[(R() * LIT.length) | 0], am, 'unit')
    const px = cxArc + Math.sin(a0) * (r + 0.16), pz = czArc + Math.cos(a0) * (r + 0.16)
    rl.box(0.2, 3.85, 0.26, px, 2.0, pz, '#2e2722', a0)
    // curved white upper cornice + dark signage backing band
    tr.box(chord + 0.12, 0.34, 0.66, cxArc + Math.sin(am) * (r + 0.14), h - 0.17, czArc + Math.cos(am) * (r + 0.14), WHITE, am)
    rl.box(chord + 0.08, 0.92, 0.22, cxArc + Math.sin(am) * (r + 0.06), h - 0.92, czArc + Math.cos(am) * (r + 0.06), '#2f2924', am)
  }

  // right & left side commercial bays
  for (let i = 0; i < 4; i++) {
    const z = -hd + 3.0 + i * 3.6
    gl.box(0.1, 3.35, 3.1, hw + 0.04, 1.98, z, LIT[(R() * LIT.length) | 0], 0, 'unit')
    bodyC.box(0.46, h - 0.55, 0.46, hw + 0.16, (h - 0.55) / 2, z - 1.8, '#a68e70')
  }
  for (let i = 0; i < 6; i++) gl.box(2.0, 1.5, 0.1, -hw + 4 + i * 5.4, 2.9, -hd - 0.05, DARK_GLASS[(R() * 3) | 0], 0, 'unit')
  for (let i = 0; i < 3; i++) gl.box(0.1, 3.2, 3.4, -hw - 0.04, 1.95, -hd + 3.2 + i * 5.2, LIT[(R() * LIT.length) | 0], 0, 'unit')

  // grand residential lobby portico with double bronze columns & warm recessed soffit
  tr.box(7.8, 0.32, 3.2, 0, 3.92, hd + 1.55, WHITE)
  rl.box(7.5, 0.14, 3.0, 0, 3.72, hd + 1.5, '#2b241f')
  for (const cxp of [-3.5, -3.1, 3.1, 3.5]) rl.box(0.22, 3.72, 0.22, cxp, 1.86, hd + 2.8, '#2f2822')
  gl.box(5.8, 3.55, 0.12, 0, 1.95, hd + 0.14, '#fff1cf', 0, 'unit')

  // dark bronze fascia backing + illuminated "DDSR" letters on the curved corner (matching ddsr-heights.webp!)
  rl.box(5.8, 1.15, 0.18, hw - 5.2, h - 0.96, hd + 0.22, '#2a241f')
  const signs = [{ text: 'DDSR', x: hw - 5.2, y: h - 0.96, z: hd + 0.38, w: 4.8, h: 1.15, ry: 0 }]
  return { body: bodyC.build()!, trim: tr.build()!, glass: gl.build()!, rail: rl.build()!, signs }
}
