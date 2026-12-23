import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Apartment, BuildingSpec, FloorDef } from '@/types/property'
import { getInterior } from '@/data/interiors'
import { apartmentBalcony, apartmentFacadeOpenings, BROWN, SAND, TAUPE, WHITE, facadeMasses, type Mass } from './massing'

/** Collects coloured boxes and merges them into a single BufferGeometry with vertex colours. */
export class Acc {
  private parts: THREE.BufferGeometry[] = []
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, rotY = 0) {
    const g = new THREE.BoxGeometry(w, h, d)
    if (rotY) g.rotateY(rotY)
    g.translate(x, y, z)
    const c = new THREE.Color(color)
    const n = g.attributes.position.count
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
    this.parts.push(g)
  }
  add(g: THREE.BufferGeometry, color: string) {
    const c = new THREE.Color(color)
    const ng = g.index ? g.toNonIndexed() : g
    ng.deleteAttribute('uv')
    const n = ng.attributes.position.count
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b }
    ng.setAttribute('color', new THREE.BufferAttribute(arr, 3))
    this.parts.push(ng)
  }
  get empty() { return this.parts.length === 0 }
  build(): THREE.BufferGeometry | null {
    if (!this.parts.length) return null
    // unify attribute sets (box geometries carry uv; added geometries have it stripped)
    const norm = this.parts.map((g) => { const c = g.index ? g.toNonIndexed() : g; c.deleteAttribute('uv'); return c })
    return mergeGeometries(norm, false)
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

export const LIT = ['#ffcf72', '#ffc15a', '#ffd88a', '#ffb94e']
export const DARK_GLASS = ['#2b3a4b', '#33465a', '#263444']

export interface FloorGeo {
  cladding: THREE.BufferGeometry | null
  trim: THREE.BufferGeometry | null
  glass: THREE.BufferGeometry | null
  rail: THREE.BufferGeometry | null
  roof: THREE.BufferGeometry | null
  extras: { signs: { text: string; x: number; y: number; z: number; w: number; h: number; ry: number }[] }
}

export function buildFloorGeometry(spec: BuildingSpec, floor: FloorDef, apts: Apartment[]): FloorGeo {
  const H = floor.height
  const cl = new Acc(), tr = new Acc(), gl = new Acc(), rl = new Acc(), rf = new Acc()
  const R = rand(floor.index * 977 + 13)
  const masses = facadeMasses(spec)
  const n = spec.residentialFloors
  const signs: FloorGeo['extras']['signs'] = []

  if (floor.kind === 'residential') {
    const idx = floor.index
    for (const m of masses) {
      if (idx > m.top) continue
      const w = m.x1 - m.x0, d = m.zFront - m.zBack
      const cx = (m.x0 + m.x1) / 2, cz = (m.zFront + m.zBack) / 2
      cl.box(w, H, d, cx, H / 2, cz, m.color)
      // slab edge (white band) + parapet cornice every 4th floor
      tr.box(w + 0.16, 0.26, d + 0.16, cx, -0.13, cz, WHITE)
      if (idx % 4 === 0 || idx === m.top) tr.box(w + 0.34, 0.34, d + 0.34, cx, H - 0.17, cz, WHITE)
      // chocolate fins on the façade
      if (m.fins) {
        for (const fx of [m.x0, m.x0 + 1.5, m.x1 - 1.5, m.x1]) {
          cl.box(0.45, H, 0.32, fx, H / 2, m.zFront + 0.12, BROWN)
          cl.box(0.45, H, 0.32, fx, H / 2, m.zBack - 0.12, BROWN)
        }
        // bay: lit stair/lobby windows
        for (const sx of [-2.2, 2.2]) for (const z of [m.zFront + 0.03, m.zBack - 0.03]) {
          const lit = R() < 0.7
          gl.box(1.2, 1.6, 0.06, sx, 1.4, z, lit ? LIT[(R() * LIT.length) | 0] : DARK_GLASS[0])
          tr.box(1.36, 1.76, 0.04, sx, 1.4, z + (z > 0 ? -0.02 : 0.02), '#5b4739')
        }
      } else {
        // pilasters on wings/strips
        cl.box(0.4, H, 0.28, m.x0 + 0.2, H / 2, m.zFront + 0.1, BROWN)
        cl.box(0.4, H, 0.28, m.x0 + 0.2, H / 2, m.zBack - 0.1, BROWN)
      }
    }

    // apartment-derived openings and balconies
    for (const apt of apts) {
      const type = getInterior(apt.typeId === 'type-a' ? 'type-a' : 'type-b')
      for (const o of apartmentFacadeOpenings(apt, type)) {
        const lit = R() < 0.72
        const isSlide = o.kind === 'sliding'
        const col = lit ? LIT[(R() * LIT.length) | 0] : DARK_GLASS[(R() * DARK_GLASS.length) | 0]
        const h = o.y1 - o.y0, cy = (o.y0 + o.y1) / 2
        const alongZ = Math.abs(o.nx) > 0.5 // normal along x → panel is thin in x
        const px = o.x + o.nx * 0.135, pz = o.z + o.nz * 0.135
        if (alongZ) {
          gl.box(0.06, h - 0.1, o.width - 0.12, px, cy, pz, col)
          tr.box(0.04, h + 0.12, o.width + 0.12, px - o.nx * 0.01, cy, pz, isSlide ? '#2b2a28' : '#5b4739')
        } else {
          gl.box(o.width - 0.12, h - 0.1, 0.06, px, cy, pz, col)
          tr.box(o.width + 0.12, h + 0.12, 0.04, px, cy, pz - o.nz * 0.01, isSlide ? '#2b2a28' : '#5b4739')
        }
      }
      const b = apartmentBalcony(apt, type)
      if (b) {
        const w = b.x1 - b.x0, d = b.z1 - b.z0
        const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2
        tr.box(w, 0.2, d, cx, -0.1, cz, '#d8d0c3')
        const sideZ = b.nz !== 0
        const outer = sideZ ? (b.nz > 0 ? b.z1 : b.z0) : 0
        // railing: handrail + glass/bars on three sides
        const rail = (rw: number, rd: number, x: number, z: number) => {
          rl.box(rw, 0.05, rd, x, 1.03, z, '#2b2c2e')
          gl.box(rw, 0.85, rd * 0.5, x, 0.58, z, '#8fa6b4')
        }
        if (sideZ) {
          rail(w, 0.06, cx, outer)
          rail(0.06, d, b.x0, cz)
          rail(0.06, d, b.x1, cz)
        }
        rl.box(w, 0.06, 0.06, cx, 0.03, sideZ ? outer : cz, '#2b2c2e')
      }
    }
  }

  // roof caps & crowns for the masses that top out on this floor
  if (floor.kind === 'residential') {
    for (const m of masses) {
      if (m.top !== floor.index) continue
      addCap(m, H, tr, cl, rf, signs, m.id === 'bay', n)
    }
  }
  if (floor.kind === 'terrace') {
    // terrace: lounge deck, planters, water tanks, stair head room
    cl.box(9, 0.12, 5, -9, 0.06, 2, '#9b8a73')
    for (let i = 0; i < 5; i++) cl.box(1.4, 0.5, 0.7, -12 + i * 1.8, 0.37, 4.5, '#6b8a55')
    tr.box(3.2, 3.0, 3.2, 12, 1.5, -3, WHITE)
    cl.box(2.4, 2.2, 2.4, 9.5, 1.1, 5, '#cfc7b9')
    for (const x of [-9, -6]) tr.box(0.12, 2.4, 0.12, x, 1.2, 4.6, '#cfc7b9')
    tr.box(7.4, 0.12, 0.2, -7.5, 2.4, 4.6, '#cfc7b9')
  }

  return { cladding: cl.build(), trim: tr.build(), glass: gl.build(), rail: rl.build(), roof: rf.build(), extras: { signs } }
}

/** Parapet + pyramid crown for a mass that ends on this floor. */
function addCap(m: Mass, H: number, tr: Acc, cl: Acc, rf: Acc, signs: FloorGeo['extras']['signs'], hero: boolean, n: number) {
  const w = m.x1 - m.x0, d = m.zFront - m.zBack
  const cx = (m.x0 + m.x1) / 2, cz = (m.zFront + m.zBack) / 2
  // parapet
  tr.box(w + 0.3, 0.9, 0.22, cx, H + 0.45, m.zFront + 0.1, WHITE)
  tr.box(w + 0.3, 0.9, 0.22, cx, H + 0.45, m.zBack - 0.1, WHITE)
  tr.box(0.22, 0.9, d + 0.3, m.x0 - 0.1, H + 0.45, cz, WHITE)
  tr.box(0.22, 0.9, d + 0.3, m.x1 + 0.1, H + 0.45, cz, WHITE)

  const crown = (cxp: number, czp: number, side: number, drum: number, height: number, signW = 0) => {
    // drum with corner columns + jaali infill
    tr.box(side + 0.5, 0.35, side + 0.5, cxp, H + 0.18, czp, WHITE)
    const dy = H + 0.35 + drum / 2
    cl.box(side - 0.2, drum, side - 0.2, cxp, dy, czp, '#a58f72')
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tr.box(0.5, drum + 0.1, 0.5, cxp + sx * (side / 2 - 0.15), dy, czp + sz * (side / 2 - 0.15), WHITE)
    tr.box(side + 0.9, 0.3, side + 0.9, cxp, H + 0.35 + drum + 0.15, czp, WHITE)
    // pyramid
    const g = new THREE.ConeGeometry((side + 1.1) / Math.SQRT2, height, 4, 1)
    g.rotateY(Math.PI / 4)
    g.translate(cxp, H + 0.35 + drum + 0.3 + height / 2, czp)
    rf.add(g, '#a4452f')
    // spire
    tr.box(0.12, 3.2, 0.12, cxp, H + 0.35 + drum + 0.3 + height + 1.4, czp, '#ece7dd')
    if (signW) signs.push({ text: 'DDSR HEIGHTS', x: cxp, y: H + 0.35 + drum * 0.5, z: czp + side / 2 + 0.08, w: signW, h: 0.75, ry: 0 })
  }

  if (m.id === 'bay') crown(cx, cz, 8.2, 3.4, 5.6, 7)
  else if (m.id === 'wing-r') crown(cx, cz, 6.2, 2.2, 4.2)
  else if (m.id === 'strip-l' || m.id === 'strip-r') crown(cx, cz, 3.4, 1.4, 3.0)
  else if (m.id === 'wing-l') {
    // flat terrace with a lift machine room
    tr.box(3, 2.4, 3, cx, H + 1.2, cz, WHITE)
  }
  void hero
  void n
  void SAND
  void TAUPE
}

/** Podium: commercial ground floor with a rounded south-east corner, shopfront glazing and a jaali fascia. */
export function buildPodium(spec: BuildingSpec): { body: THREE.BufferGeometry; trim: THREE.BufferGeometry; glass: THREE.BufferGeometry; signs: FloorGeo['extras']['signs'] } {
  const hw = spec.width / 2 + 1.6, hd = spec.depth / 2 + 1.3, h = spec.podiumHeight
  const r = 7
  const s = new THREE.Shape()
  // shape is (x, −z); front is −y.  Round the front-right corner.
  s.moveTo(-hw, hd)
  s.lineTo(hw, hd)
  s.lineTo(hw, -hd + r)
  s.quadraticCurveTo(hw, -hd, hw - r, -hd)
  s.lineTo(-hw, -hd)
  s.closePath()
  const body = new THREE.ExtrudeGeometry(s, { depth: h - 0.45, bevelEnabled: false, curveSegments: 14 })
  body.rotateX(-Math.PI / 2)
  const bodyC = new Acc(); bodyC.add(body, '#b9a283')

  const tr = new Acc(), gl = new Acc()
  // cornice band: front, back and sides (the rounded corner keeps the extruded body's own edge)
  tr.box(hw * 2 - r + 0.2, 0.45, 0.5, -r / 2, h - 0.22, hd, WHITE)
  tr.box(hw * 2 + 0.4, 0.45, 0.5, 0, h - 0.22, -hd, WHITE)
  tr.box(0.5, 0.45, hd * 2 + 0.4, -hw, h - 0.22, 0, WHITE)
  tr.box(0.5, 0.45, hd * 2 - r + 0.2, hw, h - 0.22, -r / 2, WHITE)
  // shopfront glazing along the −y/+z front (z = +hd), warm lit shops
  const R = rand(4242)
  const shopW = 4.2
  const x0 = -hw + 1, x1 = hw - r - 0.5
  const count = Math.floor((x1 - x0) / shopW)
  for (let i = 0; i < count; i++) {
    const x = x0 + (i + 0.5) * ((x1 - x0) / count)
    const w = (x1 - x0) / count
    gl.box(w - 0.45, 3.2, 0.1, x, 2.0, hd + 0.03, R() < 0.85 ? LIT[(R() * LIT.length) | 0] : '#ffe9b8')
    tr.box(w - 0.3, 0.2, 0.18, x, 3.75, hd + 0.08, '#5b4739') // sign board
    tr.box(0.4, 4.3, 0.4, x - w / 2, 2.15, hd + 0.2, '#a58f72')
  }
  // curved corner glazing (6 chords)
  const cxArc = hw - r, czArc = hd - r
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * (Math.PI / 2), a1 = ((i + 1) / 6) * (Math.PI / 2), am = (a0 + a1) / 2
    const x = cxArc + Math.sin(am) * (r + 0.04), z = czArc + Math.cos(am) * (r + 0.04)
    gl.box(2.0, 3.2, 0.1, x, 2.0, z, LIT[(R() * LIT.length) | 0], am)
  }
  // right side shops
  for (let i = 0; i < 3; i++) gl.box(0.1, 3.2, 3.4, hw + 0.03, 2.0, -hd + r + 2 + i * 4.2 - 2, LIT[(R() * LIT.length) | 0])
  // back & left sides: parking stilts / service windows
  for (let i = 0; i < 6; i++) gl.box(1.8, 1.4, 0.1, -hw + 4 + i * 5.5, 3.0, -hd - 0.03, DARK_GLASS[(R() * 3) | 0])
  for (let i = 0; i < 3; i++) gl.box(0.1, 3.0, 3.4, -hw - 0.03, 2.0, -hd + 3 + i * 5.2, LIT[(R() * LIT.length) | 0])
  // lobby canopy
  tr.box(7.0, 0.3, 2.6, 0, 3.7, hd + 1.2, WHITE)
  tr.box(5.6, 3.4, 0.12, 0, 1.9, hd + 0.12, '#ffe1a0')
  const signs = [{ text: 'DDSR', x: hw - 6, y: h - 1.0, z: hd + 0.32, w: 4.6, h: 1.3, ry: 0 }]
  return { body: bodyC.build()!, trim: tr.build()!, glass: gl.build()!, signs }
}
