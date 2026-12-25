import { ContactShadows, Environment, Html, Lightformer, useTexture } from '@react-three/drei'
import { Suspense, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import type { InteriorLayout } from '@/types/interior'
import { M, finishMaterial, type FinishKey, type FloorKey } from '@/three/materials/materials'
import { Bx } from './furniture/kit'
import { ABSOLUTE, furnitureRegistry } from './furniture'
import { worldBox, worldPlane } from './geometry'
import { buildWalls, type Placed } from './walls'

export const INTERIOR_ORIGIN: [number, number, number] = [2000, 0, 0]

// Preload skyline backdrop so entering an apartment never suspends
useTexture.preload('/assets/reference/backdrop-city.webp')

interface Props {
  layout: InteriorLayout
  bathFinish: 'terrazzo' | 'white'
  emptyRoom: boolean
  showHotspots: boolean
  quality: 'high' | 'low'
  onGoto: (stationId: string) => void
}

const remap = (k: string, bath: 'terrazzo' | 'white') => (bath === 'white' && k === 'tile-beige' ? 'tile-white' : k)

export default function Interior({ layout, bathFinish, emptyRoom, showHotspots, quality, onGoto }: Props) {
  const built = useMemo(() => buildWalls(layout), [layout])
  const H = layout.wallHeight
  const cx = layout.size[0] / 2, cz = layout.size[1] / 2

  return (
    <group position={INTERIOR_ORIGIN}>
      <Shell layout={layout} built={built} bathFinish={bathFinish} />
      {built.openings.map((o, i) => <OpeningHardware key={i} o={o} H={H} emptyRoom={emptyRoom} />)}

      {layout.furniture.map((f) => {
        // In Empty Room mode, keep only permanent architectural wall finishes (e.g. bathroom tiles)
        if (emptyRoom && f.type !== 'FinishPanel') return null
        const C = furnitureRegistry[f.type]
        if (!C) return null
        // quality gate: furniture-mounted point lights are a big fragment cost on weak GPUs
        const abs = ABSOLUTE.has(f.type)
        const props = { ...(f.props ?? {}) } as Record<string, unknown>
        if (f.type === 'FinishPanel' && bathFinish === 'white') props.mat = 'tile-white'
        return (
          <group key={f.id} position={abs ? [0, 0, 0] : [f.pos[0], 0, f.pos[1]]} rotation-y={abs ? 0 : f.rot ?? 0}>
            <C {...props} />
          </group>
        )
      })}

      <DownlightDiscs layout={layout} />
      <CeilingCove layout={layout} />
      <InteriorLights layout={layout} quality={quality} emptyRoom={emptyRoom} cx={cx} cz={cz} />
      <Suspense fallback={null}>
        <Outdoor layout={layout} />
      </Suspense>
      {showHotspots && layout.hotspots.map((h) => (
        <Html key={h.id} position={[h.pos[0], h.pos[1], h.pos[2]]} center zIndexRange={[20, 0]} distanceFactor={undefined}>
          <button className="hotspot" onClick={() => onGoto(h.goto)} aria-label={`Go to ${h.label}`}>
            <span className="hotspot-dot" />
            <span className="hotspot-label">{h.label}</span>
          </button>
        </Html>
      ))}
    </group>
  )
}

// ───────────────────────── floors, ceilings, walls
function Shell({ layout, built, bathFinish }: { layout: InteriorLayout; built: ReturnType<typeof buildWalls>; bathFinish: 'terrazzo' | 'white' }) {
  const H = layout.wallHeight
  const floors = useMemo(() => layout.rooms.map((r) => {
    const [x0, z0, x1, z1] = r.rect
    return { id: r.id, geo: worldPlane(x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, 0, r.floor, 'up'), mat: finishMaterial(r.floor as FloorKey) }
  }), [layout])
  const ceilings = useMemo(() => layout.rooms.filter((r) => r.ceiling).map((r) => {
    const [x0, z0, x1, z1] = r.rect
    return { id: r.id, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }
  }), [layout])

  const pieces = useMemo(() => built.pieces.map((p, i) => {
    const f = (p.finish.map((k) => remap(k, bathFinish)) as [string, string])
    const faces: [string, string, string, string, string, string] = p.axis === 'x'
      ? ['paint', 'paint', 'paint', 'paint', f[1], f[0]]
      : [f[1], f[0], 'paint', 'paint', 'paint', 'paint']
    // Trim interior partitions by 2mm on length & height so T-junctions & ceilings never z-fight
    const w = !p.exterior && p.axis === 'x' ? Math.max(0.01, p.w - 0.004) : p.w
    const d = !p.exterior && p.axis === 'z' ? Math.max(0.01, p.d - 0.004) : p.d
    const h = !p.exterior ? Math.max(0.01, p.h - 0.003) : p.h
    const geo = worldBox(w, h, d, [p.cx, p.cy, p.cz], faces)
    const mats = faces.map((k) => finishMaterial(k as FinishKey))
    return { i, p, geo, mats }
  }), [built, bathFinish])

  return (
    <group>
      {floors.map((f) => <mesh key={f.id} geometry={f.geo} material={f.mat} receiveShadow />)}
      {/* Exact non-overlapping room ceiling slabs (eliminates coplanar ceiling z-fighting across room seams) */}
      {ceilings.map((c) => (
        <mesh key={c.id} position={[c.x, H + 0.1, c.z]} material={M.ceiling()} castShadow receiveShadow>
          <boxGeometry args={[c.w, 0.2, c.d]} />
        </mesh>
      ))}
      {/* Single light-tight roof cap slightly above the room ceilings so no daylight leaks through wall tops */}
      <mesh position={[layout.size[0] / 2, H + 0.215, layout.size[1] / 2]} material={M.ceiling()} castShadow>
        <boxGeometry args={[layout.size[0] + 0.6, 0.04, layout.size[1] + 0.6]} />
      </mesh>
      {pieces.map(({ i, p, geo, mats }) => (
        <mesh key={i} geometry={geo} material={mats} position={[p.cx, p.cy, p.cz]} castShadow receiveShadow />
      ))}
      {/* skirting on painted faces (inset slightly from ends & offset off wall/floor to prevent corner z-fighting) */}
      {pieces.filter(({ p }) => p.kind === 'solid').flatMap(({ i, p }) => {
        const out: ReactNode[] = []
        const len = Math.max(0.04, (p.axis === 'x' ? p.w : p.d) - 0.03)
        ;([0, 1] as const).forEach((side) => {
          const key = remap(p.finish[side], bathFinish)
          if (key !== 'paint') return
          const n = side === 0 ? -1 : 1
          const off = (p.axis === 'x' ? p.d / 2 : p.w / 2) + 0.009
          out.push(
            <mesh key={`${i}-${side}`} material={M.trim()} receiveShadow
              position={p.axis === 'x' ? [p.cx, 0.052, p.cz + n * off] : [p.cx + n * off, 0.052, p.cz]}>
              <boxGeometry args={p.axis === 'x' ? [len, 0.098, 0.014] : [0.014, 0.098, len]} />
            </mesh>,
          )
        })
        return out
      })}
      {built.corners.map((c, i) => (
        <mesh key={i} position={[c.cx, H / 2, c.cz]} material={M.stucco()} castShadow receiveShadow>
          <boxGeometry args={[Math.max(0.01, c.w - 0.004), H - 0.002, Math.max(0.01, c.d - 0.004)]} />
        </mesh>
      ))}
      {/* railings */}
      {layout.walls.filter((w) => w.railing).map((w) => <Railing key={w.id} w={w} />)}
    </group>
  )
}

function Railing({ w }: { w: InteriorLayout['walls'][number] }) {
  const dx = w.to[0] - w.from[0], dz = w.to[1] - w.from[1]
  const L = Math.hypot(dx, dz)
  const h = w.height ?? 1.05
  const ang = Math.atan2(dz, dx)
  const bars = w.railStyle === 'bars'
  const posts = Math.max(2, Math.round(L / 1.1) + 1)
  return (
    <group position={[w.from[0], 0, w.from[1]]} rotation-y={-ang}>
      {/* handrail + base channel */}
      <Bx s={[L, 0.045, 0.07]} p={[L / 2, h, 0]} m={M.charcoal()} />
      <Bx s={[L, 0.06, 0.05]} p={[L / 2, 0.03, 0]} m={M.charcoal()} />
      {Array.from({ length: posts }, (_, i) => <Bx key={i} s={[0.045, h, 0.045]} p={[(i * L) / (posts - 1), h / 2, 0]} m={M.charcoal()} />)}
      {bars
        ? Array.from({ length: Math.round(L / 0.12) }, (_, i) => <Bx key={i} s={[0.014, h - 0.08, 0.014]} p={[0.06 + i * 0.12, h / 2, 0]} m={M.charcoal()} shadow={false} />)
        : <mesh position={[L / 2, h / 2 + 0.01, 0]} material={M.glass()}><boxGeometry args={[L - 0.06, h - 0.12, 0.012]} /></mesh>}
    </group>
  )
}

// ───────────────────────── doors / sliding doors / windows
function OpeningHardware({ o, H, emptyRoom }: { o: Placed; H: number; emptyRoom: boolean }) {
  const { opening: op, wall: w, axis, sill, head, width: W, t } = o
  const f = w.finish ?? ['paint', 'paint']
  // sign of the wall-normal that points to the INTERIOR face (local +z = south for x-walls, west for z-walls)
  const interior = axis === 'x' ? (f[1] !== 'stucco' ? 1 : -1) : (f[0] !== 'stucco' ? 1 : -1)
  const swing = (op.swing ?? 1) * (axis === 'z' ? -1 : 1)
  const rotY = axis === 'x' ? 0 : -Math.PI / 2
  const trimT = t + 0.05

  const jambs = (h0: number, h1: number, mat: THREE.Material) => (
    <>
      <Bx s={[0.05, h1 - h0, trimT]} p={[-W / 2 - 0.025, (h0 + h1) / 2, 0]} m={mat} />
      <Bx s={[0.05, h1 - h0, trimT]} p={[W / 2 + 0.025, (h0 + h1) / 2, 0]} m={mat} />
      <Bx s={[W + 0.1, 0.05, trimT]} p={[0, h1 + 0.025, 0]} m={mat} />
    </>
  )

  return (
    <group position={[o.cx, 0, o.cz]} rotation-y={rotY}>
      {(op.kind === 'door' || op.kind === 'door-closed') && (() => {
        const closed = op.kind === 'door-closed'
        const lw = W - 0.03, lh = head - 0.02
        const leafMat = closed ? M.solid('#2a2b2e', 0.45) : M.trim()
        return (
          <>
            {jambs(0, head, M.trim())}
            <group position={[-W / 2 + 0.015, 0, 0]} rotation-y={closed ? 0 : -1.52 * swing}>
              <Bx s={[lw, lh, 0.042]} p={[lw / 2, lh / 2 + 0.01, 0]} m={leafMat} />
              {!closed && [0.62, 1.45].map((y, i) => (
                <Bx key={i} s={[lw - 0.22, i ? 0.62 : 0.7, 0.008]} p={[lw / 2, y + (i ? 0.06 : 0.04), 0.027]} m={M.trim()} />
              ))}
              {/* lever handle on both faces */}
              {[-1, 1].map((s) => (
                <group key={s} position={[lw - 0.07, 1.02, s * 0.03]}>
                  <Bx s={[0.12, 0.018, 0.018]} p={[-0.045, 0, s * 0.03]} m={M.steel()} />
                  <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, s * 0.008]} material={M.steel()}><cylinderGeometry args={[0.025, 0.025, 0.012, 16]} /></mesh>
                </group>
              ))}
            </group>
          </>
        )
      })()}

      {op.kind === 'archway' && jambs(0, head, M.trim())}

      {op.kind === 'sliding' && (() => {
        const bar = 0.06, d = t + 0.02
        const pw = (W - 2 * bar) / 3 + 0.06
        const ph = head - sill - 2 * bar
        const Panel = ({ x, z, handle }: { x: number; z: number; handle?: 'l' | 'r' }) => (
          <group position={[x, sill + bar + ph / 2, z]}>
            <mesh material={M.glass()}><boxGeometry args={[pw - 0.1, ph - 0.11, 0.008]} /></mesh>
            <Bx s={[pw, 0.05, 0.035]} p={[0, ph / 2 - 0.025, 0]} m={M.charcoal()} />
            <Bx s={[pw, 0.06, 0.035]} p={[0, -ph / 2 + 0.03, 0]} m={M.charcoal()} />
            {/* vertical stiles butt cleanly between top & bottom rails (zero corner z-fighting) */}
            <Bx s={[0.05, ph - 0.112, 0.035]} p={[-pw / 2 + 0.025, 0.005, 0]} m={M.charcoal()} />
            <Bx s={[0.05, ph - 0.112, 0.035]} p={[pw / 2 - 0.025, 0.005, 0]} m={M.charcoal()} />
            {handle && <Bx s={[0.022, 0.32, 0.03]} p={[handle === 'l' ? -pw / 2 + 0.06 : pw / 2 - 0.06, 0, 0.04]} m={M.black()} />}
          </group>
        )
        return (
          <>
            <Bx s={[bar, head - sill - bar - 0.032, d]} p={[-W / 2 + bar / 2, (sill + head) / 2 - 0.015, 0]} m={M.charcoal()} />
            <Bx s={[bar, head - sill - bar - 0.032, d]} p={[W / 2 - bar / 2, (sill + head) / 2 - 0.015, 0]} m={M.charcoal()} />
            <Bx s={[W, bar, d]} p={[0, head - bar / 2, 0]} m={M.charcoal()} />
            <Bx s={[W, 0.03, d]} p={[0, sill + 0.015, 0]} m={M.charcoal()} />
            {/* open balcony slider: 2 right panels neatly stacked so the left-centre walkway is wide open */}
            <Panel x={-W / 2 + bar + pw / 2} z={-0.03} handle="r" />
            <Panel x={W / 2 - bar - pw / 2 - 0.02} z={0.03} handle="l" />
            <Panel x={W / 2 - bar - pw / 2 - 0.08} z={-0.03} handle="l" />
            {/* floor-to-ceiling pleated sheer linen drapes flanking the balcony slider (hidden in Empty Room mode) */}
            {!emptyRoom && [-1, 1].map((side) => (
              <group key={side} position={[side * (W / 2 + 0.08), (H - 0.04) / 2, interior * (t / 2 + 0.08)]}>
                {[0, 1, 2, 3].map((fold) => (
                  <mesh key={fold} position={[-side * fold * 0.06, 0, fold % 2 ? 0.016 : -0.016]} receiveShadow>
                    <cylinderGeometry args={[0.034, 0.04, H - 0.06, 10]} />
                    <meshPhysicalMaterial color="#efe9de" roughness={0.92} transparent opacity={0.82} side={THREE.DoubleSide} />
                  </mesh>
                ))}
              </group>
            ))}
          </>
        )
      })()}

      {op.kind === 'window' && (() => {
        const wh = head - sill, bar = 0.055
        const two = W > 1.15
        return (
          <>
            <group position={[0, 0, 0]}>
              <mesh position={[0, (sill + head) / 2, 0]} material={M.glass()}><boxGeometry args={[W - 0.11, wh - 0.11, 0.012]} /></mesh>
              <Bx s={[W, bar, t * 0.6]} p={[0, head - bar / 2, 0]} m={M.white()} />
              <Bx s={[W, bar, t * 0.6]} p={[0, sill + bar / 2, 0]} m={M.white()} />
              <Bx s={[bar, wh - bar * 2 - 0.002, t * 0.6]} p={[-W / 2 + bar / 2, (sill + head) / 2, 0]} m={M.white()} />
              <Bx s={[bar, wh - bar * 2 - 0.002, t * 0.6]} p={[W / 2 - bar / 2, (sill + head) / 2, 0]} m={M.white()} />
              {two && <Bx s={[0.07, wh - bar * 2 - 0.002, t * 0.6]} p={[0, (sill + head) / 2, 0]} m={M.white()} />}
              {/* tilt-turn handle */}
              <Bx s={[0.02, 0.1, 0.03]} p={[two ? 0.06 : W / 2 - 0.09, (sill + head) / 2, interior * 0.03]} m={M.steel()} />
            </group>
            {/* inner reveal + stone sill */}
            <Bx s={[W + 0.12, 0.03, 0.14]} p={[0, sill - 0.016, interior * (t / 2 + 0.03)]} m={M.stone()} />
            <Bx s={[0.03, wh - 0.004, t - 0.004]} p={[-W / 2 - 0.015, (sill + head) / 2, 0]} m={M.paint()} />
            <Bx s={[0.03, wh - 0.004, t - 0.004]} p={[W / 2 + 0.015, (sill + head) / 2, 0]} m={M.paint()} />
          </>
        )
      })()}
    </group>
  )
}

// ───────────────────────── architectural ceiling cove (warm indirect recessed LED trough in living & master bedroom)
function CeilingCove({ layout }: { layout: InteriorLayout }) {
  const rooms = layout.rooms.filter((r) => r.kind === 'living' || r.kind === 'bedroom')
  if (!rooms.length) return null
  const y = layout.wallHeight - 0.045
  return (
    <>
      {rooms.map((room) => {
        const [x0, z0, x1, z1] = room.rect
        const inset = 0.28
        const w = Math.max(1, x1 - x0 - inset * 2)
        const d = Math.max(1, z1 - z0 - inset * 2)
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
        return (
          <group key={room.id} position={[cx, y, cz]}>
            {/* dropped perimeter bulkhead frame (side bars butt cleanly between front/back bars — zero corner overlap) */}
            <Bx s={[w + 0.07, 0.08, 0.07]} p={[0, 0, -d / 2]} m={M.ceiling()} shadow={false} />
            <Bx s={[w + 0.07, 0.08, 0.07]} p={[0, 0, d / 2]} m={M.ceiling()} shadow={false} />
            <Bx s={[0.07, 0.08, Math.max(0.1, d - 0.072)]} p={[-w / 2, 0, 0]} m={M.ceiling()} shadow={false} />
            <Bx s={[0.07, 0.08, Math.max(0.1, d - 0.072)]} p={[w / 2, 0, 0]} m={M.ceiling()} shadow={false} />
            {/* warm recessed LED cove strips */}
            <Bx s={[w - 0.08, 0.012, 0.014]} p={[0, 0.015, -d / 2 + 0.045]} m={M.ledGlow()} shadow={false} />
            <Bx s={[w - 0.08, 0.012, 0.014]} p={[0, 0.015, d / 2 - 0.045]} m={M.ledGlow()} shadow={false} />
            <Bx s={[0.014, 0.012, Math.max(0.1, d - 0.1)]} p={[-w / 2 + 0.045, 0.015, 0]} m={M.ledGlow()} shadow={false} />
            <Bx s={[0.014, 0.012, Math.max(0.1, d - 0.1)]} p={[w / 2 - 0.045, 0.015, 0]} m={M.ledGlow()} shadow={false} />
          </group>
        )
      })}
    </>
  )
}

// ───────────────────────── light
function DownlightDiscs({ layout }: { layout: InteriorLayout }) {
  const pts = layout.lights.filter((l) => l.pos[1] >= 2.4)
  return (
    <>
      {pts.map((l, i) => (
        <group key={i} position={[l.pos[0], layout.wallHeight - 0.008, l.pos[2]]}>
          {/* brushed metal recessed trim bezel */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={M.steel()}>
            <ringGeometry args={[0.048, 0.068, 24]} />
          </mesh>
          {/* glowing warm diffuser lens */}
          <mesh position={[0, -0.002, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.ledGlow()}>
            <circleGeometry args={[0.048, 20]} />
          </mesh>
        </group>
      ))}
    </>
  )
}

function InteriorLights({ layout, quality, emptyRoom, cx, cz }: { layout: InteriorLayout; quality: 'high' | 'low'; emptyRoom: boolean; cx: number; cz: number }) {
  const target = useMemo(() => new THREE.Object3D(), [])
  target.position.set(cx, 0, cz)
  const mapRes = quality === 'high' ? 2048 : 1024
  const span = Math.max(layout.size[0], layout.size[1]) + 2
  return (
    <>
      {/* dedicated balanced daylight interior IBL so oak, terrazzo, glass, mirrors, and chrome reflect naturally */}
      <Environment resolution={256} environmentIntensity={0.62}>
        <Lightformer form="rect" intensity={2.6} color="#e6f1fc" position={[0, 4, 14]} scale={[16, 8, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#fff0d6" position={[10, 6, 8]} scale={[12, 8, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#fff7ea" position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[18, 18, 1]} />
        <Lightformer form="rect" intensity={0.65} color="#bfa889" position={[0, -4, 0]} rotation-x={-Math.PI / 2} scale={[18, 18, 1]} />
      </Environment>
      {/* baked single-frame global contact shadows — remounts cleanly on emptyRoom toggle so no ghost shadows remain */}
      <ContactShadows
        key={`${layout.id}-${emptyRoom ? 'empty' : 'furnished'}`}
        position={[cx, 0.002, cz]}
        opacity={0.48}
        scale={span}
        blur={2.1}
        far={2.6}
        resolution={quality === 'high' ? 512 : 256}
        frames={1}
        color="#2a1e14"
      />
      <hemisphereLight args={['#f5efe6', '#9e8868', 0.48]} />
      <primitive object={target} />
      {/* warm natural daylight sun pouring through balcony & facade windows */}
      <directionalLight
        position={[cx + 5.5, 13.5, layout.size[1] + 9.5]}
        target={target}
        intensity={quality === 'high' ? 3.2 : 2.5}
        color="#fff0d2"
        castShadow
        shadow-mapSize={[mapRes, mapRes]}
        shadow-camera-left={-9.5} shadow-camera-right={9.5} shadow-camera-top={9.5} shadow-camera-bottom={-9.5}
        shadow-camera-near={1} shadow-camera-far={48}
        shadow-bias={-0.00035} shadow-normalBias={0.03}
      />
      {/* subtle cool sky bounce from balcony */}
      <directionalLight position={[cx - 4, 5, layout.size[1] + 6]} intensity={0.42} color="#cce0f5" />
      {/* warm diffused ceiling downlights lowered slightly off the ceiling plane to avoid harsh white ceiling hotspots */}
      {layout.lights.map((l, i) => (
        <pointLight
          key={i}
          position={[l.pos[0], Math.min(l.pos[1], 2.28), l.pos[2]]}
          intensity={l.intensity * 0.42}
          distance={(l.distance ?? 6) + 2}
          decay={1.8}
          color={l.color ?? '#ffe2b8'}
        />
      ))}
    </>
  )
}

// ───────────────────────── outdoors: sky, distant skyline backdrop, ground
function Outdoor({ layout }: { layout: InteriorLayout }) {
  const tex = useTexture('/assets/reference/backdrop-city.webp')
  tex.colorSpace = THREE.SRGBColorSpace
  const cx = layout.size[0] / 2, cz = layout.size[1] / 2
  const dome = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#8fb4da') }, mid: { value: new THREE.Color('#cfdde6') }, hor: { value: new THREE.Color('#e7eae8') }, low: { value: new THREE.Color('#9aa38f') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h>0.0 ? mix(hor, mix(mid, top, smoothstep(0.25,0.9,h)), smoothstep(0.0,0.35,h)) : mix(hor, low, smoothstep(0.0,-0.25,h)); gl_FragColor = vec4(c,1.0);\n#include <colorspace_fragment>\n}',
  }), [])
  const R = 62, pw = 110, ph = pw * (410 / 680)
  const ring: [number, number, number][] = [[0, 0, R], [Math.PI, 0, -R], [Math.PI / 2, R, 0], [-Math.PI / 2, -R, 0]]
  return (
    <group position={[cx, 0, cz]}>
      <mesh material={dome} renderOrder={-10}><sphereGeometry args={[300, 24, 16]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -14, 0]}>
        <circleGeometry args={[320, 32]} />
        <meshBasicMaterial color="#8a9582" />
      </mesh>
      {ring.map(([ry, x, z], i) => (
        <mesh key={i} position={[x, -14 + ph / 2, z]} rotation-y={ry === 0 ? Math.PI : ry === Math.PI ? 0 : ry > 0 ? -Math.PI / 2 : Math.PI / 2}>
          <planeGeometry args={[pw, ph]} />
          <meshBasicMaterial map={tex} toneMapped={false} fog={false} side={THREE.FrontSide} />
        </mesh>
      ))}
    </group>
  )
}
