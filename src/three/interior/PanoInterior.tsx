import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useAppStore } from '@/store/useAppStore'
import { INTERIOR_ORIGIN } from './Interior'
import { walk } from '@/three/camera/walkApi'

export type PanoRoomId = 'living' | 'kitchen' | 'bedroom' | 'bathroom' | 'balcony'

interface PanoHotspot {
  id: string
  label: string
  /** Spherical angles in radians (yaw around Y, pitch up/down) */
  yaw: number
  pitch: number
  gotoStation: string
}

interface PanoRoomDef {
  id: PanoRoomId
  stationId: string
  url: string
  initialYaw: number
  initialPitch: number
  hotspots: PanoHotspot[]
}

const STATION_TO_PANO: Record<string, PanoRoomId> = {
  's-hall': 'living',
  's-living': 'living',
  's-kitchen': 'kitchen',
  's-bedroom': 'bedroom',
  's-bath': 'bathroom',
  's-balcony': 'balcony',
}

const PANO_SEQUENCE: string[] = ['s-living', 's-kitchen', 's-bedroom', 's-bath', 's-balcony']

function getPanoRooms(bathFinish: 'terrazzo' | 'white'): Record<PanoRoomId, PanoRoomDef> {
  return {
    living: {
      id: 'living',
      stationId: 's-living',
      url: '/assets/pano/living-360.webp',
      initialYaw: 0,
      initialPitch: -0.02,
      hotspots: [
        { id: 'p-to-kitchen', label: 'Kitchen', yaw: -0.82, pitch: -0.08, gotoStation: 's-kitchen' },
        { id: 'p-to-balcony', label: 'Balcony', yaw: 0.92, pitch: -0.06, gotoStation: 's-balcony' },
        { id: 'p-to-bedroom', label: 'Master Bedroom', yaw: -1.95, pitch: -0.06, gotoStation: 's-bedroom' },
        { id: 'p-to-bath', label: 'Bathroom', yaw: -2.45, pitch: -0.06, gotoStation: 's-bath' },
      ],
    },
    kitchen: {
      id: 'kitchen',
      stationId: 's-kitchen',
      url: '/assets/pano/kitchen-360.webp',
      initialYaw: 0,
      initialPitch: -0.04,
      hotspots: [
        { id: 'pk-to-bath', label: 'Bathroom', yaw: -1.15, pitch: -0.06, gotoStation: 's-bath' },
        { id: 'pk-to-living', label: 'Living & Dining', yaw: 2.95, pitch: -0.08, gotoStation: 's-living' },
        { id: 'pk-to-bedroom', label: 'Master Bedroom', yaw: 1.35, pitch: -0.06, gotoStation: 's-bedroom' },
      ],
    },
    bedroom: {
      id: 'bedroom',
      stationId: 's-bedroom',
      url: '/assets/pano/bedroom-360.webp',
      initialYaw: 0,
      initialPitch: -0.04,
      hotspots: [
        { id: 'pb-to-living', label: 'Living & Dining', yaw: -2.35, pitch: -0.06, gotoStation: 's-living' },
        { id: 'pb-to-bath', label: 'Bathroom', yaw: -1.8, pitch: -0.06, gotoStation: 's-bath' },
      ],
    },
    bathroom: {
      id: 'bathroom',
      stationId: 's-bath',
      url: bathFinish === 'white' ? '/assets/pano/bathroom-white-360.webp' : '/assets/pano/bathroom-terrazzo-360.webp',
      initialYaw: 0,
      initialPitch: -0.04,
      hotspots: [
        { id: 'pba-to-kitchen', label: 'Kitchen & Living', yaw: 2.5, pitch: -0.06, gotoStation: 's-kitchen' },
      ],
    },
    balcony: {
      id: 'balcony',
      stationId: 's-balcony',
      url: '/assets/pano/balcony-360.webp',
      initialYaw: 0,
      initialPitch: -0.05,
      hotspots: [
        { id: 'pbal-to-living', label: 'Step Inside Living', yaw: Math.PI, pitch: -0.06, gotoStation: 's-living' },
      ],
    },
  }
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

function sphericalToCartesian(yaw: number, pitch: number, radius = 9.5): [number, number, number] {
  const cp = Math.cos(pitch)
  return [-Math.sin(yaw) * cp * radius, Math.sin(pitch) * radius, -Math.cos(yaw) * cp * radius]
}

const texCache = new Map<string, THREE.Texture>()
const loader = new THREE.TextureLoader()

function loadPanoTexture(url: string): Promise<THREE.Texture> {
  const existing = texCache.get(url)
  if (existing) return Promise.resolve(existing)
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.mapping = THREE.EquirectangularReflectionMapping
        t.minFilter = THREE.LinearFilter
        t.magFilter = THREE.LinearFilter
        t.generateMipmaps = false
        t.needsUpdate = true
        texCache.set(url, t)
        resolve(t)
      },
      undefined,
      reject,
    )
  })
}

/**
 * True 360° Photorealistic Three.js Interior Experience.
 * Renders seamless 360° equirectangular room photospheres inside the WebGL Canvas with:
 * - Inertial 360° drag-to-look, keyboard arrow look, and scroll-wheel FOV zoom
 * - Dual-sphere silky zoom-dolly cross-fade transitions between rooms
 * - 3D spatial doorway hotspots floating in spherical space
 * - Full Guided Auto-Tour & Free Scroll Tour integration
 */
export default function PanoInterior({
  bathFinish,
  onGoto,
}: {
  bathFinish: 'terrazzo' | 'white'
  onGoto: (stationId: string) => void
}) {
  const { camera, gl } = useThree()
  const stationId = useAppStore((s) => s.stationId)
  const walkMode = useAppStore((s) => s.walkMode)
  const guidedPlaying = useAppStore((s) => s.guidedPlaying)

  const rooms = useMemo(() => getPanoRooms(bathFinish), [bathFinish])
  const targetRoomId: PanoRoomId = STATION_TO_PANO[stationId ?? 's-living'] ?? 'living'
  const targetUrl = rooms[targetRoomId].url

  const [activeTex, setActiveTex] = useState<THREE.Texture | null>(() => texCache.get(targetUrl) ?? null)
  const [prevTex, setPrevTex] = useState<THREE.Texture | null>(null)
  const [activeRoom, setActiveRoom] = useState<PanoRoomId>(targetRoomId)
  const fadeRef = useRef(1)
  const activeMat = useRef<THREE.MeshBasicMaterial>(null)
  const prevMat = useRef<THREE.MeshBasicMaterial>(null)

  const look = useRef({ yaw: 0, pitch: -0.02, targetYaw: 0, targetPitch: -0.02, fov: 72, targetFov: 72 })
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const keys = useRef(new Set<string>())
  const dwell = useRef(0)

  // Preload all 6 360° panoramas immediately so room switching is instantaneous
  useEffect(() => {
    const urls = [
      '/assets/pano/living-360.webp',
      '/assets/pano/kitchen-360.webp',
      '/assets/pano/bedroom-360.webp',
      '/assets/pano/bathroom-terrazzo-360.webp',
      '/assets/pano/bathroom-white-360.webp',
      '/assets/pano/balcony-360.webp',
    ]
    urls.forEach((u) => { loadPanoTexture(u).catch(() => {}) })
  }, [])

  // Cross-fade seamlessly with subtle dolly zoom whenever room or bathroom finish changes
  useEffect(() => {
    let cancelled = false
    loadPanoTexture(targetUrl)
      .then((nextTex) => {
        if (cancelled) return
        setActiveTex((cur) => {
          if (cur && cur !== nextTex) {
            setPrevTex(cur)
            fadeRef.current = 0
            // subtle cinematic dolly zoom kick into the new room
            look.current.fov = 64
            look.current.targetFov = 72
          }
          return nextTex
        })
        if (targetRoomId !== activeRoom) {
          const def = rooms[targetRoomId]
          look.current.yaw = def.initialYaw
          look.current.targetYaw = def.initialYaw
          look.current.pitch = def.initialPitch
          look.current.targetPitch = def.initialPitch
          setActiveRoom(targetRoomId)
          dwell.current = 0
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [targetUrl, targetRoomId, activeRoom, rooms])

  // Wire walk.api so Guided Tour, Scroll Tour, and InteriorHud work seamlessly in 360° mode
  useEffect(() => {
    walk.api = {
      stop() {},
      teleport() {},
      goToStation(id) {
        const rid = STATION_TO_PANO[id] ?? 'living'
        const def = rooms[rid]
        look.current.targetYaw = def.initialYaw
        look.current.targetPitch = def.initialPitch
        dwell.current = 0
      },
      setScrollProgress(p) {
        const clamped = Math.max(0, Math.min(1, p))
        const f = clamped * (PANO_SEQUENCE.length - 1)
        const idx = Math.min(PANO_SEQUENCE.length - 1, Math.round(f))
        const localU = f - Math.floor(f)
        const sid = PANO_SEQUENCE[idx]
        const curSid = useAppStore.getState().stationId
        if (curSid !== sid) {
          const roomMap: Record<string, string> = {
            's-living': 'living', 's-kitchen': 'kitchen', 's-bedroom': 'bedroom', 's-bath': 'bathroom', 's-balcony': 'balcony',
          }
          useAppStore.getState().set({ stationId: sid, roomId: roomMap[sid] ?? 'living' })
        }
        // Gentle panoramic sweep while scrolling through each room
        look.current.targetYaw = (localU - 0.5) * 1.35
        look.current.targetPitch = -0.03
      },
    }
    return () => { walk.api = null }
  }, [rooms])

  // Pointer drag-to-look 360° + mouse wheel FOV zoom
  useEffect(() => {
    const el = gl.domElement
    const down = (e: PointerEvent) => {
      if (useAppStore.getState().walkMode === 'scroll') return
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
      el.setPointerCapture(e.pointerId)
      el.style.cursor = 'grabbing'
    }
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d || d.id !== e.pointerId) return
      const dx = e.clientX - d.x, dy = e.clientY - d.y
      d.x = e.clientX; d.y = e.clientY
      look.current.targetYaw += dx * 0.0042
      look.current.targetPitch = Math.max(-1.05, Math.min(1.05, look.current.targetPitch + dy * 0.0036))
    }
    const up = (e: PointerEvent) => {
      if (drag.current?.id === e.pointerId) { drag.current = null; el.style.cursor = 'grab' }
    }
    const wheel = (e: WheelEvent) => {
      if (useAppStore.getState().walkMode === 'scroll') return
      look.current.targetFov = Math.max(48, Math.min(84, look.current.targetFov + e.deltaY * 0.025))
    }
    const keyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) keys.current.add(k)
    }
    const keyUp = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase())

    el.style.cursor = 'grab'
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      el.style.cursor = ''
    }
  }, [gl])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const cam = camera as THREE.PerspectiveCamera
    const l = look.current

    // Keyboard smooth 360° look
    if (walkMode !== 'scroll') {
      const k = keys.current
      const turnY = (k.has('arrowleft') || k.has('a') ? 1 : 0) - (k.has('arrowright') || k.has('d') ? 1 : 0)
      const turnP = (k.has('arrowup') || k.has('w') ? 1 : 0) - (k.has('arrowdown') || k.has('s') ? 1 : 0)
      l.targetYaw += turnY * 1.45 * dt
      l.targetPitch = Math.max(-1.05, Math.min(1.05, l.targetPitch + turnP * 1.0 * dt))
    }

    // Gentle panoramic orbit during Guided Play Tour + auto-advance
    if (guidedPlaying && !drag.current) {
      l.targetYaw -= 0.14 * dt
      dwell.current += dt
      if (dwell.current > 7.5) {
        dwell.current = 0
        useAppStore.getState().stepStation(1)
      }
    }

    const damp = 1 - Math.exp(-10 * dt)
    l.yaw += wrap(l.targetYaw - l.yaw) * damp
    l.pitch += (l.targetPitch - l.pitch) * damp
    l.fov += (l.targetFov - l.fov) * (1 - Math.exp(-6 * dt))

    // Cross-fade sphere transition
    if (fadeRef.current < 1) {
      fadeRef.current = Math.min(1, fadeRef.current + dt * 2.1)
      if (activeMat.current) activeMat.current.opacity = fadeRef.current
      if (prevMat.current) prevMat.current.opacity = 1 - fadeRef.current
    }

    cam.position.set(INTERIOR_ORIGIN[0], INTERIOR_ORIGIN[1] + 1.6, INTERIOR_ORIGIN[2])
    cam.rotation.set(l.pitch, l.yaw, 0, 'YXZ')
    if (Math.abs(cam.fov - l.fov) > 0.02) {
      cam.fov = l.fov
      cam.updateProjectionMatrix()
    }
  })

  const currentRoomDef = rooms[activeRoom]

  return (
    <group position={[INTERIOR_ORIGIN[0], INTERIOR_ORIGIN[1] + 1.6, INTERIOR_ORIGIN[2]]}>
      {/* Previous sphere (cross-fades out smoothly during room transition) */}
      {prevTex && fadeRef.current < 0.99 && (
        <mesh scale={[-1, 1, 1]} renderOrder={1}>
          <sphereGeometry args={[21, 64, 48]} />
          <meshBasicMaterial ref={prevMat} map={prevTex} side={THREE.BackSide} transparent opacity={1 - fadeRef.current} toneMapped={false} depthWrite={false} />
        </mesh>
      )}
      {/* Active photorealistic 360° sphere */}
      {activeTex && (
        <mesh scale={[-1, 1, 1]} renderOrder={2}>
          <sphereGeometry args={[20, 64, 48]} />
          <meshBasicMaterial ref={activeMat} map={activeTex} side={THREE.BackSide} transparent opacity={fadeRef.current} toneMapped={false} />
        </mesh>
      )}

      {/* 3D spatial doorway hotspots floating in spherical space */}
      {walkMode !== 'scroll' && currentRoomDef.hotspots.map((h) => {
        const pos = sphericalToCartesian(h.yaw, h.pitch, 9.5)
        return (
          <Html key={h.id} position={pos} center zIndexRange={[20, 0]}>
            <button
              className="group flex items-center gap-2 rounded-full border border-white/40 bg-[#14110e]/75 px-3 py-1.5 text-[0.68rem] uppercase tracking-[0.16em] text-white shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md transition-all hover:scale-105 hover:border-[var(--color-bronze-soft)] hover:bg-[var(--color-bronze)] hover:text-[#1b1510]"
              onClick={() => onGoto(h.gotoStation)}
              aria-label={`Enter ${h.label}`}
            >
              <span className="h-2 w-2 rounded-full bg-[var(--color-bronze-soft)] transition-colors group-hover:bg-[#1b1510]" />
              <span className="whitespace-nowrap font-medium">{h.label}</span>
            </button>
          </Html>
        )
      })}
    </group>
  )
}
