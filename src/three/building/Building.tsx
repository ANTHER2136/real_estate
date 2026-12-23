import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useAppStore } from '@/store/useAppStore'
import { buildFloorGeometry, buildPodium, type FloorGeo } from './floorGeometry'
import { facadePlaster, facadeWindowAtlas, glow, plasterBump, terracottaRoof } from '@/three/materials/textures'

interface FloorMats {
  clad: THREE.MeshStandardMaterial
  trim: THREE.MeshStandardMaterial
  glassLit: THREE.MeshPhysicalMaterial
  glassDark: THREE.MeshPhysicalMaterial
  soffitGlow: THREE.MeshStandardMaterial
  balconyGlass: THREE.MeshPhysicalMaterial
  rail: THREE.MeshStandardMaterial
  roof: THREE.MeshStandardMaterial
  all: THREE.Material[]
}

const ACCENT = new THREE.Color('#d6a85c')
const WARM_EMISSIVE = new THREE.Color('#ffd382')
const DAY_TINT = new THREE.Color('#7f9db8')
const DUSK_TINT = new THREE.Color('#ffffff')

const photoLoader = new THREE.TextureLoader()
const photoCache = new Map<string, THREE.Texture>()
function loadRealTex(url: string, repeat = true) {
  let t = photoCache.get(url)
  if (!t) {
    t = photoLoader.load(url)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
    photoCache.set(url, t)
  }
  return t
}

function makeMats(isPodium = false): FloorMats {
  const plaster = facadePlaster()
  const roofBump = terracottaRoof().bump
  const realRoofMap = loadRealTex('/assets/textures/terracotta-roof.webp', true)
  const atlas = facadeWindowAtlas()
  const realShopTex = loadRealTex('/assets/textures/podium-shopfront.webp', false)
  const trimBump = plasterBump()

  const clad = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: plaster.map,
    bumpMap: plaster.bump,
    bumpScale: 0.09,
    roughness: 0.85,
    metalness: 0.02,
    emissive: ACCENT,
    emissiveIntensity: 0,
  })
  const trim = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: trimBump,
    bumpScale: 0.03,
    roughness: 0.56,
    metalness: 0.05,
    emissive: ACCENT,
    emissiveIntensity: 0,
  })
  const glassLit = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: isPodium ? realShopTex : atlas.map,
    emissiveMap: isPodium ? realShopTex : atlas.emissive,
    emissive: WARM_EMISSIVE,
    emissiveIntensity: isPodium ? 1.45 : 1.15,
    roughness: 0.08,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    envMapIntensity: 1.7,
  })
  const glassDark = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: atlas.map,
    roughness: 0.06,
    metalness: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    envMapIntensity: 2.2,
  })
  const soffitGlow = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: new THREE.Color('#ffcb75'),
    emissiveIntensity: 0.75,
    roughness: 0.85,
  })
  const balconyGlass = new THREE.MeshPhysicalMaterial({
    color: '#95b2c9',
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.38,
    envMapIntensity: 1.7,
  })
  const rail = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.72,
    envMapIntensity: 1.3,
  })
  const roof = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: realRoofMap,
    bumpMap: roofBump,
    bumpScale: 0.16,
    roughness: 0.68,
    metalness: 0.05,
    emissive: ACCENT,
    emissiveIntensity: 0,
  })
  return {
    clad, trim, glassLit, glassDark, soffitGlow, balconyGlass, rail, roof,
    all: [clad, trim, glassLit, glassDark, soffitGlow, balconyGlass, rail, roof],
  }
}

function signTexture(text: string, kind: 'crown' | 'podium') {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 256
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)
  g.font = kind === 'crown' ? '700 116px "Inter", Arial, sans-serif' : '800 185px "Inter", Arial, sans-serif'
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const colour = kind === 'crown' ? '#f6f28a' : '#fff8e8'
  g.shadowColor = kind === 'crown' ? 'rgba(245,235,110,.95)' : 'rgba(255,222,155,.9)'
  g.shadowBlur = 30
  g.fillStyle = colour
  const chars = text.split('')
  const sp = kind === 'crown' ? 14 : 32
  const widths = chars.map((ch) => g.measureText(ch).width + sp)
  let x = c.width / 2 - widths.reduce((a, b) => a + b, 0) / 2 + sp / 2
  chars.forEach((ch, i) => { g.fillText(ch, x + widths[i] / 2 - sp / 2, c.height / 2); x += widths[i] })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export default function Building() {
  const project = useAppStore((s) => s.project)
  const spec = project.building
  const group = useRef<THREE.Group>(null)

  const floors = project.floors
  const data = useMemo(() => floors.map((f) => {
    if (f.kind === 'ground') return null
    const apts = project.apartments.filter((a) => a.floor === f.index)
    return buildFloorGeometry(spec, f, apts)
  }), [floors, project.apartments, spec])
  const podium = useMemo(() => buildPodium(spec), [spec])
  const mats = useMemo(() => floors.map(() => makeMats(false)), [floors])
  const podMats = useMemo(() => makeMats(true), [])
  const refs = useRef<(THREE.Group | null)[]>([])
  const anim = useRef(floors.map(() => ({ op: 1, em: 0, y: 0 })))

  const signTex = useMemo(() => ({
    crown: signTexture('DDSR HEIGHTS', 'crown'),
    podium: signTexture('DDSR', 'podium'),
    jaali: loadRealTex('/assets/textures/jaali-real.webp', true),
  }), [])
  useEffect(() => () => {
    mats.forEach((m) => m.all.forEach((x) => x.dispose()))
    podMats.all.forEach((x) => x.dispose())
    data.forEach((d) => d && Object.values(d).forEach((g) => g && 'dispose' in g && (g as THREE.BufferGeometry).dispose()))
  }, [mats, podMats, data])

  useFrame((state, dt) => {
    const s = useAppStore.getState()
    const k = 1 - Math.pow(0.0015, dt)
    const day = s.timeOfDay === 'day'
    const hidden = s.stage === 'interior'
    if (group.current) group.current.visible = !hidden
    if (hidden) return
    const sel = s.selectedFloor
    const focused = s.stage === 'floor' || s.stage === 'entering' || s.stage === 'exiting'
    const reduced = s.reducedMotion

    floors.forEach((f, i) => {
      const a = anim.current[i]
      let op = 1
      if (focused && sel != null) op = i === sel ? 0.22 : i > sel ? 0 : 0.16
      const em = (i === sel && focused) ? 0 : s.hoveredFloor === i ? 0.34 : 0
      const y = s.explode && !focused ? i * 1.1 : s.explode && sel != null ? (i > sel ? (i - sel) * 4 : 0) : 0
      const kk = reduced ? 1 : k
      a.op += (op - a.op) * kk
      a.em += (em - a.em) * kk
      a.y += (y - a.y) * kk
      const g = refs.current[i]
      if (g) {
        g.visible = a.op > 0.012
        g.position.y = f.elevation + a.y
      }
      const list = [mats[i], f.kind === 'ground' ? podMats : null].filter(Boolean) as FloorMats[]
      for (const mm of list) {
        const isPod = mm === podMats
        const transparent = a.op < 0.995
        for (const x of mm.all) {
          if (x === mm.balconyGlass) {
            x.opacity = 0.38 * a.op
            x.transparent = true
            x.depthWrite = false
          } else {
            x.opacity = a.op
            if (x.transparent !== transparent) { x.transparent = transparent; x.needsUpdate = true }
            x.depthWrite = a.op > 0.5
          }
        }
        mm.roof.visible = !(focused && i === sel)
        mm.clad.emissiveIntensity = a.em
        mm.trim.emissiveIntensity = a.em * 0.8
        mm.roof.emissiveIntensity = a.em * 0.55

        const targetEmissive = day ? (isPod ? 0.22 : 0.08) : (isPod ? 1.55 : 1.28)
        mm.glassLit.emissiveIntensity += (targetEmissive - mm.glassLit.emissiveIntensity) * kk
        mm.glassLit.color.lerp(day ? DAY_TINT : DUSK_TINT, kk)
        mm.glassLit.metalness = day ? 0.72 : 0.28
        mm.soffitGlow.emissiveIntensity += ((day ? 0.0 : 0.78) - mm.soffitGlow.emissiveIntensity) * kk
      }
    })
    void state
  })

  const pointerHandlers = (i: number) => ({
    onPointerOver: (e: { stopPropagation: () => void }) => {
      const st = useAppStore.getState()
      if (st.stage !== 'building' && st.stage !== 'floor') return
      e.stopPropagation()
      st.set({ hoveredFloor: i })
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      useAppStore.getState().set({ hoveredFloor: null })
      document.body.style.cursor = ''
    },
    onClick: (e: { stopPropagation: () => void; delta?: number }) => {
      const st = useAppStore.getState()
      if (st.stage !== 'building' && st.stage !== 'floor') return
      if ((e.delta ?? 0) > 6) return
      e.stopPropagation()
      st.selectFloor(i)
    },
  })

  return (
    <group ref={group}>
      {floors.map((f, i) => {
        const d = data[i] as FloorGeo | null
        const h = pointerHandlers(i)
        return (
          <group key={f.index} ref={(g) => { refs.current[i] = g }} position={[0, f.elevation, 0]} {...h}>
            {f.kind === 'ground' ? (
              <>
                <mesh geometry={podium.body} material={podMats.clad} castShadow receiveShadow />
                <mesh geometry={podium.trim} material={podMats.trim} castShadow receiveShadow />
                <mesh geometry={podium.glass} material={podMats.glassLit} />
                <mesh geometry={podium.rail} material={podMats.rail} castShadow />
                {podium.signs.map((sg, k) => (
                  <mesh key={k} position={[sg.x, sg.y, sg.z]}>
                    <planeGeometry args={[sg.w, sg.h]} />
                    <meshBasicMaterial map={signTex.podium} transparent toneMapped={false} depthWrite={false} />
                  </mesh>
                ))}
                {/* backlit carved jaali frieze wrapping above the commercial shopfronts */}
                <mesh position={[-3.6, spec.podiumHeight - 0.98, spec.depth / 2 + 1.6 + 0.16]}>
                  <planeGeometry args={[spec.width - 4.2, 0.94]} />
                  <meshStandardMaterial map={signTex.jaali} emissiveMap={signTex.jaali} emissive="#ffd995" emissiveIntensity={0.55} roughness={0.55} />
                </mesh>
              </>
            ) : d && (
              <>
                {d.cladding && <mesh geometry={d.cladding} material={mats[i].clad} castShadow receiveShadow />}
                {d.trim && <mesh geometry={d.trim} material={mats[i].trim} castShadow receiveShadow />}
                {d.glassLit && <mesh geometry={d.glassLit} material={mats[i].glassLit} />}
                {d.glassDark && <mesh geometry={d.glassDark} material={mats[i].glassDark} />}
                {d.soffitGlow && <mesh geometry={d.soffitGlow} material={mats[i].soffitGlow} />}
                {d.balconyGlass && <mesh geometry={d.balconyGlass} material={mats[i].balconyGlass} />}
                {d.rail && <mesh geometry={d.rail} material={mats[i].rail} castShadow />}
                {d.roof && <mesh geometry={d.roof} material={mats[i].roof} castShadow receiveShadow />}
                {d.extras.signs.map((sg, k) => (
                  <mesh key={k} position={[sg.x, sg.y, sg.z]}>
                    <planeGeometry args={[sg.w, sg.h]} />
                    <meshBasicMaterial map={signTex.crown} transparent toneMapped={false} depthWrite={false} />
                  </mesh>
                ))}
                {d.extras.jaalis.map((jl, k) => (
                  <mesh key={`j-${k}`} position={[jl.x, jl.y, jl.z]} rotation-y={jl.ry}>
                    <planeGeometry args={[jl.w, jl.h]} />
                    <meshStandardMaterial map={signTex.jaali} emissiveMap={signTex.jaali} emissive="#ffdf9e" emissiveIntensity={0.78} roughness={0.5} />
                  </mesh>
                ))}
              </>
            )}
          </group>
        )
      })}
      <FacadeGlow />
    </group>
  )
}

/** Ground-hugging warm retail light-spill on the stone forecourt + soft crown dusk halo. */
function FacadeGlow() {
  const tex = useMemo(() => glow(), [])
  const spec = useAppStore((s) => s.project.building)
  const tod = useAppStore((s) => s.timeOfDay)
  if (tod === 'day') return null
  const z = spec.depth / 2 + 2.4
  return (
    <group>
      {/* real warm evening architectural wash lighting along the entrance portico & curved corner showroom */}
      <pointLight position={[0, 3.6, z + 1.2]} color="#ffd594" intensity={18} distance={26} decay={1.8} />
      <pointLight position={[14, 3.6, z + 0.6]} color="#ffd28a" intensity={16} distance={24} decay={1.8} />
      {/* warm light spill pools across the stone forecourt pavement in front of lit shops */}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-13.5 + i * 4.5, 0.14, z + 1.8]}>
          <planeGeometry args={[6.2, 5.2]} />
          <meshBasicMaterial map={tex} transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
      {/* gentle warm uplight halo at the illuminated jaali crown */}
      <sprite position={[0, spec.podiumHeight + spec.residentialFloors * spec.floorHeight + 3.4, spec.depth / 2 + 2.2]} scale={[13, 6.5, 1]}>
        <spriteMaterial map={tex} transparent opacity={0.14} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
    </group>
  )
}
