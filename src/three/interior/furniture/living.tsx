import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { M } from '@/three/materials/materials'
import { scaleUV } from '../geometry'
import { Bx, Cyl, G, Sph, num, seeded, str, type FurnitureProps } from './kit'

// ───────────────────────── Sofa (L-shaped bouclé corner sofa with chaise)
export function Sofa(p: FurnitureProps) {
  const L = num(p.length, 2.8), D = 0.95
  const color = str(p.color, '#d9d0c1')
  const chaise = p.chaise as 'left' | 'right' | undefined
  const chaiseLen = num(p.chaiseLen, 1.5)
  const mat = M.fabric(color)
  const dark = M.fabric(new THREE.Color(color).multiplyScalar(0.92).getStyle())
  const n = Math.max(2, Math.round(L / 0.95))
  const cw = L / n
  const side = chaise === 'left' ? -1 : 1
  const armSide = -side // arm on the end without chaise
  const cw2 = 0.98
  return (
    <G>
      {/* legs */}
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
        <Cyl key={`${sx}${sz}`} r={0.025} h={0.1} p={[sx * (L / 2 - 0.12), 0.05, sz * (D / 2 - 0.12)]} m={M.black()} seg={8} />
      )))}
      {/* plinth + seat deck (inset 6 mm from arm outer faces to prevent coplanar z-fighting) */}
      <Bx s={[L - 0.012, 0.24, D - 0.012]} p={[0, 0.22, 0]} m={dark} round={0.05} />
      {/* seat cushions */}
      {Array.from({ length: n }, (_, i) => (
        <Bx key={i} s={[cw - 0.015, 0.17, D - 0.3]} p={[-L / 2 + cw * (i + 0.5), 0.425, 0.13]} m={mat} round={0.06} />
      ))}
      {/* back cushions (slightly reclined) */}
      {Array.from({ length: n }, (_, i) => (
        <Bx key={i} s={[cw - 0.015, 0.5, 0.26]} p={[-L / 2 + cw * (i + 0.5), 0.68, -D / 2 + 0.16]} r={[-0.12, 0, 0]} m={mat} round={0.09} />
      ))}
      {/* back shell */}
      <Bx s={[L - 0.014, 0.62, 0.12]} p={[0, 0.56, -D / 2 + 0.06]} m={dark} round={0.04} />
      {/* arm opposite the chaise */}
      <Bx s={[0.17, 0.58, D]} p={[armSide * (L / 2 - 0.085), 0.48, 0]} m={mat} round={0.07} />
      {/* chaise */}
      {chaise && (
        <G p={[side * (L / 2 - cw2 / 2), 0, D / 2 + chaiseLen / 2 - 0.01]}>
          <Bx s={[cw2 - 0.012, 0.24, chaiseLen - 0.012]} p={[0, 0.22, 0]} m={dark} round={0.05} />
          <Bx s={[cw2 - 0.02, 0.17, chaiseLen - 0.06]} p={[0, 0.425, 0]} m={mat} round={0.06} />
          <Bx s={[0.17, 0.42, chaiseLen]} p={[side * (cw2 / 2 - 0.085), 0.4, 0]} m={mat} round={0.07} />
          {[-1, 1].map((sx) => (
            <Cyl key={sx} r={0.025} h={0.1} p={[sx * (cw2 / 2 - 0.1), 0.05, chaiseLen / 2 - 0.12]} m={M.black()} seg={8} />
          ))}
          {/* knitted throw */}
          <Bx s={[0.62, 0.025, 0.95]} p={[-side * 0.12, 0.525, 0.05]} r={[0, 0.12, 0]} m={M.fabric('#b9ad96')} round={0.012} />
        </G>
      )}
      {/* scatter cushions */}
      <Bx s={[0.46, 0.4, 0.14]} p={[-side * 0.55, 0.66, -0.1]} r={[-0.3, 0.2, 0]} m={M.fabric('#a98a64')} round={0.06} />
      <Bx s={[0.5, 0.42, 0.14]} p={[side * 0.05, 0.67, -0.13]} r={[-0.35, -0.15, 0.04]} m={M.fabric('#eee7da')} round={0.06} />
      <Bx s={[0.46, 0.4, 0.14]} p={[side * 0.85, 0.66, -0.12]} r={[-0.32, 0.12, -0.05]} m={M.fabric('#cdb9a0')} round={0.06} />
    </G>
  )
}

// ───────────────────────── TV unit + wall-mounted TV
export function TVWall(p: FurnitureProps) {
  const w = num(p.w, 1.75), d = 0.42, h = 0.46
  return (
    <G>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
        <Bx key={`${sx}${sz}`} s={[0.03, 0.1, 0.03]} p={[sx * (w / 2 - 0.08), 0.05, sz * (d / 2 - 0.06)]} m={M.black()} />
      )))}
      <Bx s={[w, h - 0.1, d]} p={[0, 0.1 + (h - 0.1) / 2, 0]} m={M.veneer()} />
      {/* drawer fronts + open media bay */}
      <Bx s={[0.62, h - 0.16, 0.02]} p={[-w / 2 + 0.34, 0.1 + (h - 0.1) / 2, d / 2 + 0.008]} m={M.veneer()} />
      <Bx s={[0.62, h - 0.16, 0.02]} p={[w / 2 - 0.34, 0.1 + (h - 0.1) / 2, d / 2 + 0.008]} m={M.veneer()} />
      <Bx s={[w - 1.4, h - 0.18, 0.02]} p={[0, 0.1 + (h - 0.1) / 2, d / 2 - 0.04]} m={M.solid('#1b1a19', 0.9)} />
      <Bx s={[0.18, 0.06, 0.16]} p={[0.02, 0.26, 0.05]} m={M.black()} />
      {/* books in the bay */}
      <Bx s={[0.3, 0.05, 0.2]} p={[-0.1, 0.19, 0.05]} m={M.solid('#cfc6b6', 0.9)} />
      {/* TV */}
      <Bx s={[1.24, 0.72, 0.035]} p={[0, 1.38, -d / 2 + 0.05 - 0.03]} m={M.tv()} round={0.008} />
      {/* decor on unit */}
      <Cyl r={0.05} rb={0.04} h={0.2} p={[-w / 2 + 0.22, h + 0.1, 0]} m={M.ceramic()} />
      <Pampas p={[-w / 2 + 0.22, h + 0.2, 0]} />
      <Bx s={[0.22, 0.06, 0.16]} p={[w / 2 - 0.35, h + 0.03, 0.02]} m={M.solid('#2a2724', 0.7)} />
      <Bx s={[0.2, 0.04, 0.15]} p={[w / 2 - 0.35, h + 0.08, 0.02]} m={M.solid('#cfc6b6', 0.8)} />
      <Cyl r={0.045} h={0.12} p={[w / 2 - 0.35, h + 0.16, 0.02]} m={M.ceramic()} />
      <Cyl r={0.04} h={0.16} p={[w / 2 - 0.72, h + 0.08, 0.04]} m={M.solid('#e8dfd0', 0.5)} />
    </G>
  )
}

function Pampas({ p }: { p: [number, number, number] }) {
  const R = useMemo(() => seeded(5), [])
  const stems = useMemo(() => Array.from({ length: 11 }, () => ({ a: R() * Math.PI * 2, t: 0.1 + R() * 0.2, h: 0.28 + R() * 0.12 })), [R])
  return (
    <group position={p}>
      {stems.map((s, i) => (
        <group key={i} rotation={[Math.sin(s.a) * s.t, 0, Math.cos(s.a) * s.t]}>
          <Cyl r={0.004} h={s.h} p={[0, s.h / 2, 0]} m={M.solid('#b79c78', 0.9)} seg={5} shadow={false} />
          <Sph r={0.03} p={[0, s.h, 0]} s={[0.7, 2.2, 0.7]} m={M.solid('#d8c3a2', 1)} shadow={false} />
        </group>
      ))}
    </group>
  )
}

// ───────────────────────── Coffee table (round, 4 block legs) or rectangular
export function CoffeeTable(p: FurnitureProps) {
  const rect = p.shape === 'rect'
  const r = num(p.r, 0.46), w = num(p.w, 1), d = num(p.d, 0.6)
  return (
    <G>
      {rect ? (
        <>
          <Bx s={[w, 0.05, d]} p={[0, 0.4, 0]} m={M.veneer()} round={0.01} />
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} s={[0.05, 0.38, 0.05]} p={[sx * (w / 2 - 0.06), 0.19, sz * (d / 2 - 0.06)]} m={M.veneer()} />))}
        </>
      ) : (
        <>
          <Cyl r={r} h={0.05} p={[0, 0.405, 0]} m={M.veneer()} seg={40} />
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2 + Math.PI / 4
            return <Bx key={i} s={[0.1, 0.36, 0.1]} p={[Math.cos(a) * r * 0.55, 0.18, Math.sin(a) * r * 0.55]} r={[0, -a, 0]} m={M.veneer()} />
          })}
        </>
      )}
      {/* books, cup & saucer, vase */}
      <Bx s={[0.3, 0.025, 0.22]} p={[-0.1, 0.442, 0.04]} r={[0, 0.2, 0]} m={M.solid('#d9d1c3', 0.8)} />
      <Bx s={[0.27, 0.022, 0.2]} p={[-0.1, 0.465, 0.04]} r={[0, 0.5, 0]} m={M.solid('#8b7456', 0.8)} />
      <Cyl r={0.05} h={0.012} p={[0.2, 0.436, -0.05]} m={M.ceramic()} />
      <Cyl r={0.032} rb={0.026} h={0.045} p={[0.2, 0.462, -0.05]} m={M.solid('#9a7550', 0.5)} />
      <Sph r={0.065} p={[0.12, 0.5, 0.18]} s={[1, 1.35, 1]} m={M.ceramic()} />
      <Pampas p={[0.12, 0.58, 0.18]} />
    </G>
  )
}

// ───────────────────────── Rug (jute / wool) — flat slab with tiled weave
export function Rug(p: FurnitureProps) {
  const w = num(p.w, 2), d = num(p.d, 2.6)
  const color = str(p.color, '#b9a583')
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(w, 0.014, d)
    scaleUV(g, w / 0.7, d / 0.7)
    return g
  }, [w, d])
  // sits cleanly above floor (y = 0) and ContactShadows (y = 0.002)
  return (
    <mesh geometry={geo} material={M.rug(color)} position={[0, 0.012, 0]} receiveShadow castShadow={false} />
  )
}

// ───────────────────────── Plants
const leafGeo = new Map<string, THREE.BufferGeometry>()
function getLeaf(kind: 'fiddle' | 'monstera' | 'small'): THREE.BufferGeometry {
  let g = leafGeo.get(kind)
  if (g) return g
  const s = new THREE.Shape()
  if (kind === 'monstera') {
    // heart-shaped leaf with deep notches along each flank
    s.moveTo(0, -0.03)
    s.bezierCurveTo(0.16, -0.12, 0.3, 0.0, 0.26, 0.16)
    s.lineTo(0.2, 0.15); s.lineTo(0.24, 0.22)
    s.bezierCurveTo(0.2, 0.34, 0.1, 0.4, 0, 0.44)
    s.bezierCurveTo(-0.1, 0.4, -0.2, 0.34, -0.24, 0.22)
    s.lineTo(-0.2, 0.15); s.lineTo(-0.26, 0.16)
    s.bezierCurveTo(-0.3, 0.0, -0.16, -0.12, 0, -0.03)
  } else if (kind === 'fiddle') {
    s.moveTo(0, 0)
    s.bezierCurveTo(0.12, 0.03, 0.2, 0.12, 0.17, 0.24)
    s.bezierCurveTo(0.14, 0.34, 0.06, 0.4, 0, 0.42)
    s.bezierCurveTo(-0.06, 0.4, -0.14, 0.34, -0.17, 0.24)
    s.bezierCurveTo(-0.2, 0.12, -0.12, 0.03, 0, 0)
  } else {
    s.moveTo(0, 0)
    s.bezierCurveTo(0.05, 0.03, 0.08, 0.08, 0.06, 0.13)
    s.bezierCurveTo(0.04, 0.17, 0.02, 0.19, 0, 0.2)
    s.bezierCurveTo(-0.02, 0.19, -0.04, 0.17, -0.06, 0.13)
    s.bezierCurveTo(-0.08, 0.08, -0.05, 0.03, 0, 0)
  }
  g = new THREE.ShapeGeometry(s, 10)
  // fold along the midrib and curl the tip so leaves catch light
  const pos = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i)
    pos.setZ(i, Math.abs(x) * 0.5 + y * y * 0.35)
  }
  g.computeVertexNormals()
  leafGeo.set(kind, g)
  return g
}

const leafMat = new THREE.MeshPhysicalMaterial({
  color: '#ffffff',
  roughness: 0.42,
  metalness: 0.02,
  clearcoat: 0.42,
  clearcoatRoughness: 0.32,
  side: THREE.DoubleSide,
})

export function Plant(p: FurnitureProps) {
  const kind = str(p.kind, 'fiddle') as 'fiddle' | 'monstera' | 'small'
  const h = num(p.h, 1.5)
  const potColor = str(p.pot, '#e2d9ca')
  const lift = num(p.y, 0) // sits on a surface
  const stand = !!p.stand
  const pr = kind === 'small' ? 0.065 : Math.min(0.24, 0.1 + h * 0.07)
  const ph = kind === 'small' ? 0.09 : pr * 1.15
  const standH = stand ? 0.32 : 0
  const ref = useRef<THREE.InstancedMesh>(null)
  const count = kind === 'fiddle' ? 26 : kind === 'monstera' ? 15 : 9
  const data = useMemo(() => {
    const R = seeded(Math.round(h * 1000) + (kind === 'fiddle' ? 7 : 3))
    const greens = kind === 'monstera' ? ['#2f5a33', '#3a6a3a', '#244a2b'] : ['#46703a', '#3a6232', '#58803f', '#2f5a2e']
    return Array.from({ length: count }, (_, i) => {
      const t = i / count
      const y = kind === 'fiddle' ? ph + h * 0.32 + t * h * 0.62 : kind === 'monstera' ? ph + 0.1 + R() * h * 0.3 : ph + 0.02 + R() * 0.05
      const rad = kind === 'fiddle' ? 0.05 + R() * 0.07 : kind === 'monstera' ? 0.12 + R() * 0.2 : 0.02
      const a = R() * Math.PI * 2
      const sc = kind === 'fiddle' ? 0.8 + R() * 0.6 : kind === 'monstera' ? 0.9 + R() * 0.7 : 1 + R() * 0.7
      return { y, x: Math.cos(a) * rad, z: Math.sin(a) * rad, a, tilt: kind === 'monstera' ? 0.9 + R() * 0.5 : 0.7 + R() * 0.6, sc, col: greens[(R() * greens.length) | 0], spin: R() * 0.6 }
    })
  }, [h, kind, count, ph])
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    data.forEach((d, i) => {
      o.position.set(d.x, d.y, d.z)
      o.rotation.set(-d.tilt, -d.a + Math.PI / 2 + d.spin, 0, 'YXZ')
      o.scale.setScalar(d.sc)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, c.set(d.col))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [data])
  return (
    <group position={[0, lift, 0]}>
      {stand && (
        <group>
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.012} h={standH + 0.02} p={[sx * 0.14, standH / 2, sz * 0.14]} m={M.veneer()} seg={6} rot={[sz * 0.06, 0, -sx * 0.06]} />))}
          <Bx s={[0.34, 0.025, 0.34]} p={[0, standH, 0]} m={M.veneer()} />
        </group>
      )}
      <group position={[0, standH, 0]}>
        <Cyl r={pr * 0.82} rb={pr * 0.62} h={ph} p={[0, ph / 2, 0]} m={potColor === 'terracotta' ? M.terracotta() : M.solid(potColor, 0.55)} seg={28} />
        <Cyl r={pr * 0.74} h={0.014} p={[0, ph - 0.014, 0]} m={M.soil()} seg={20} shadow={false} />
        {kind !== 'small' && <Cyl r={0.013} rb={0.02} h={h * 0.75} p={[0, ph + h * 0.375, 0]} m={M.trunk()} seg={6} />}
        <instancedMesh ref={ref} args={[getLeaf(kind), leafMat, count]} castShadow receiveShadow frustumCulled={false} />
      </group>
    </group>
  )
}

export function FloorLamp() {
  return (
    <G>
      <Cyl r={0.14} h={0.025} p={[0, 0.0125, 0]} m={M.black()} />
      <Cyl r={0.011} h={1.55} p={[0, 0.8, 0]} m={M.black()} seg={8} />
      <mesh position={[0.28, 1.6, 0]} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[0.28, 0.011, 8, 24, Math.PI * 0.62]} />
        <meshStandardMaterial color="#161718" roughness={0.5} />
      </mesh>
      <Cyl r={0.02} rb={0.13} h={0.2} p={[0.54, 1.5, 0]} m={M.black()} rot={[0, 0, 0.3]} />
      <Sph r={0.04} p={[0.54, 1.44, 0]} m={M.ledGlow()} shadow={false} />
    </G>
  )
}

export function Armchair(p: FurnitureProps) {
  const color = str(p.color, '#c9bfae')
  const mat = M.fabric(color)
  return (
    <G>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.02} h={0.18} p={[sx * 0.3, 0.09, sz * 0.28]} m={M.veneer()} seg={8} />))}
      <Bx s={[0.78, 0.22, 0.74]} p={[0, 0.27, 0]} m={mat} round={0.06} />
      <Bx s={[0.64, 0.14, 0.58]} p={[0, 0.45, 0.06]} m={mat} round={0.05} />
      <Bx s={[0.78, 0.5, 0.16]} p={[0, 0.58, -0.32]} r={[-0.15, 0, 0]} m={mat} round={0.06} />
      <Bx s={[0.12, 0.3, 0.7]} p={[-0.34, 0.5, 0]} m={mat} round={0.05} />
      <Bx s={[0.12, 0.3, 0.7]} p={[0.34, 0.5, 0]} m={mat} round={0.05} />
    </G>
  )
}

export function Frame(p: FurnitureProps) {
  const w = num(p.w, 0.5), h = num(p.h, 0.7), y = num(p.y, 1.5)
  const art = str(p.art, 'warm')
  const colors = art === 'sage' ? ['#d9d6c4', '#8fa07f', '#c7b697'] : ['#ead9c0', '#c98a5f', '#7f6e55']
  return (
    <G p={[0, y, 0]}>
      <Bx s={[w, h, 0.03]} p={[0, 0, 0.018]} m={M.veneer()} />
      <Bx s={[w - 0.06, h - 0.06, 0.005]} p={[0, 0, 0.037]} m={M.solid('#f1ece2', 0.9)} />
      <Sph r={w * 0.18} p={[w * 0.05, h * 0.08, 0.043]} s={[1, 1, 0.04]} m={M.solid(colors[1], 0.9)} />
      <Bx s={[w * 0.45, h * 0.12, 0.004]} p={[-w * 0.05, -h * 0.25, 0.043]} r={[0, 0, 0.2]} m={M.solid(colors[0] === '#d9d6c4' ? '#6f7f60' : colors[2], 0.9)} />
    </G>
  )
}

export function Pendant(p: FurnitureProps) {
  const drop = num(p.drop, 0.85)
  const H = 2.75
  return (
    <group position={[0, H - drop, 0]}>
      <Cyl r={0.003} h={drop} p={[0, drop / 2, 0]} m={M.black()} seg={4} shadow={false} />
      <Sph r={0.11} p={[0, -0.02, 0]} m={M.glass()} shadow={false} />
      <Sph r={0.045} p={[0, -0.02, 0]} m={M.ledGlow()} shadow={false} />
    </group>
  )
}

export function CoatHooks() {
  // wall at local z = 0, hooks protrude toward +z
  return (
    <G>
      <Bx s={[0.5, 0.08, 0.02]} p={[0, 1.65, 0.014]} m={M.veneer()} />
      {[-0.18, -0.06, 0.06, 0.18].map((x) => <Cyl key={x} r={0.007} h={0.06} p={[x, 1.65, 0.05]} rot={[Math.PI / 2, 0, 0]} m={M.black()} seg={6} />)}
      {/* a linen coat + tote */}
      <Bx s={[0.3, 0.8, 0.08]} p={[-0.05, 1.22, 0.08]} r={[0, 0, 0.03]} m={M.fabric('#b8a88c')} round={0.03} />
      <Bx s={[0.2, 0.24, 0.06]} p={[0.18, 1.0, 0.07]} m={M.rattan()} round={0.02} />
    </G>
  )
}

export function Console(p: FurnitureProps) {
  const w = num(p.w, 0.9)
  return (
    <G>
      <Bx s={[w, 0.04, 0.3]} p={[0, 0.8, 0]} m={M.veneer()} />
      <Bx s={[w - 0.1, 0.03, 0.26]} p={[0, 0.25, 0]} m={M.veneer()} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.012} h={0.8} p={[sx * (w / 2 - 0.04), 0.4, sz * 0.11]} m={M.black()} seg={6} />))}
      <Bx s={[0.16, 0.09, 0.12]} p={[w / 2 - 0.2, 0.865, 0]} m={M.solid('#2a2724', 0.7)} />
      <Cyl r={0.04} h={0.14} p={[-w / 4, 0.89, 0]} m={M.ceramic()} />
      <G p={[w / 4, 0, 0]}>
        <Plant kind="small" h={0.3} pot="#e2d9ca" y={0.82} />
      </G>
    </G>
  )
}

export function Basket() {
  return (
    <G>
      <Cyl r={0.2} rb={0.16} h={0.38} p={[0, 0.19, 0]} m={M.rattan()} seg={20} />
      <Bx s={[0.28, 0.1, 0.22]} p={[0.02, 0.4, 0]} r={[0.1, 0.4, 0.2]} m={M.fabric('#b7ab97')} round={0.04} />
    </G>
  )
}

export function Nothing() { return null }
