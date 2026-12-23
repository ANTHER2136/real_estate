import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useAppStore } from '@/store/useAppStore'
import { buildFloorGeometry, buildPodium, type FloorGeo } from './floorGeometry'
import { glow } from '@/three/materials/textures'

interface FloorMats {
  clad: THREE.MeshStandardMaterial
  trim: THREE.MeshStandardMaterial
  glass: THREE.MeshBasicMaterial
  rail: THREE.MeshStandardMaterial
  roof: THREE.MeshStandardMaterial
  all: THREE.Material[]
}

const ACCENT = new THREE.Color('#d6a85c')

function makeMats(): FloorMats {
  const clad = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, emissive: ACCENT, emissiveIntensity: 0 })
  const trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: ACCENT, emissiveIntensity: 0 })
  const glass = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const rail = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.5 })
  const roof = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, emissive: ACCENT, emissiveIntensity: 0 })
  return { clad, trim, glass, rail, roof, all: [clad, trim, glass, rail, roof] }
}

function signTexture(text: string, kind: 'crown' | 'podium') {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 256
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)
  g.font = kind === 'crown' ? '600 120px "Inter", Arial, sans-serif' : '800 190px "Inter", Arial, sans-serif'
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const colour = kind === 'crown' ? '#e8f15a' : '#f4f1ea'
  g.shadowColor = kind === 'crown' ? 'rgba(232,241,90,.9)' : 'rgba(255,230,170,.7)'
  g.shadowBlur = 24
  g.fillStyle = colour
  // letter-spacing
  const chars = text.split('')
  const sp = kind === 'crown' ? 14 : 28
  const widths = chars.map((ch) => g.measureText(ch).width + sp)
  let x = c.width / 2 - widths.reduce((a, b) => a + b, 0) / 2 + sp / 2
  chars.forEach((ch, i) => { g.fillText(ch, x + widths[i] / 2 - sp / 2, c.height / 2); x += widths[i] })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function jaaliTexture() {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#c4ad8a'; g.fillRect(0, 0, 512, 128)
  g.strokeStyle = '#f1ead9'; g.lineWidth = 3
  for (let x = -128; x < 640; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 128, 128); g.stroke(); g.beginPath(); g.moveTo(x + 128, 0); g.lineTo(x, 128); g.stroke() }
  g.fillStyle = 'rgba(40,28,18,.35)'
  for (let x = 0; x < 512; x += 32) for (let y = 0; y < 128; y += 32) { g.beginPath(); g.arc(x + 16, y + 16, 5, 0, 7); g.fill() }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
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
  const mats = useMemo(() => floors.map(makeMats), [floors])
  const podMats = useMemo(() => makeMats(), [])
  const refs = useRef<(THREE.Group | null)[]>([])
  const anim = useRef(floors.map(() => ({ op: 1, em: 0, y: 0 })))

  const signTex = useMemo(() => ({ crown: signTexture('DDSR HEIGHTS', 'crown'), podium: signTexture('DDSR', 'podium'), jaali: jaaliTexture() }), [])
  useEffect(() => () => { mats.forEach((m) => m.all.forEach((x) => x.dispose())); data.forEach((d) => d && Object.values(d).forEach((g) => g && 'dispose' in g && (g as THREE.BufferGeometry).dispose())) }, [mats, data])

  useFrame((state, dt) => {
    const s = useAppStore.getState()
    const k = 1 - Math.pow(0.0015, dt) // frame-rate independent smoothing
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
      const em = (i === sel && focused) ? 0 : s.hoveredFloor === i ? 0.42 : 0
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
      const m = [mats[i], f.kind === 'ground' ? podMats : null].filter(Boolean) as FloorMats[]
      for (const mm of m) {
        const transparent = a.op < 0.995
        for (const x of mm.all) {
          x.opacity = a.op
          if (x.transparent !== transparent) { x.transparent = transparent; x.needsUpdate = true }
          x.depthWrite = a.op > 0.5
        }
        mm.roof.visible = !(focused && i === sel)
        mm.clad.emissiveIntensity = a.em
        mm.trim.emissiveIntensity = a.em * 0.8
        mm.roof.emissiveIntensity = a.em * 0.6
        mm.glass.color.set(day ? '#8aa5bd' : '#ffffff')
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
      if ((e.delta ?? 0) > 6) return // it was a drag, not a click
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
                <mesh geometry={podium.glass} material={podMats.glass} />
                {podium.signs.map((sg, k) => (
                  <mesh key={k} position={[sg.x, sg.y, sg.z]}>
                    <planeGeometry args={[sg.w, sg.h]} />
                    <meshBasicMaterial map={signTex.podium} transparent toneMapped={false} depthWrite={false} />
                  </mesh>
                ))}
                {/* jaali fascia above the shopfront */}
                <mesh position={[-3.5, spec.podiumHeight - 1.15, spec.depth / 2 + 1.3 + 0.12]}>
                  <planeGeometry args={[spec.width - 4, 1.0]} />
                  <meshBasicMaterial map={signTex.jaali} toneMapped={false} />
                </mesh>
              </>
            ) : d && (
              <>
                {d.cladding && <mesh geometry={d.cladding} material={mats[i].clad} castShadow receiveShadow />}
                {d.trim && <mesh geometry={d.trim} material={mats[i].trim} castShadow receiveShadow />}
                {d.glass && <mesh geometry={d.glass} material={mats[i].glass} />}
                {d.rail && <mesh geometry={d.rail} material={mats[i].rail} castShadow />}
                {d.roof && <mesh geometry={d.roof} material={mats[i].roof} castShadow />}
                {d.extras.signs.map((sg, k) => (
                  <mesh key={k} position={[sg.x, sg.y, sg.z]}>
                    <planeGeometry args={[sg.w, sg.h]} />
                    <meshBasicMaterial map={signTex.crown} transparent toneMapped={false} depthWrite={false} />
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

/** Soft warm glow billboards at the podium to sell the dusk mood (cheap — no extra lights). */
function FacadeGlow() {
  const tex = useMemo(() => glow(), [])
  const spec = useAppStore((s) => s.project.building)
  const tod = useAppStore((s) => s.timeOfDay)
  if (tod === 'day') return null
  const z = spec.depth / 2 + 3
  return (
    <group>
      {Array.from({ length: 7 }, (_, i) => (
        <sprite key={i} position={[-14 + i * 4.2, 2.2, z]} scale={[7, 5, 1]}>
          <spriteMaterial map={tex} transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>
  )
}
