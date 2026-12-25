import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { getInterior } from '@/data/interiors'
import { podiumParkingLayout } from '@/data/parking/podiumParking'
import { selectApartmentObj, selectTypeObj, useAppStore } from '@/store/useAppStore'
import Building from './building/Building'
import SkyLights from './building/SkyLights'
import Surroundings from './building/Surroundings'
import CameraRig from './camera/CameraRig'
import WalkController from './camera/WalkController'
import { walk } from './camera/walkApi'
import FloorPlan3D from './floor/FloorPlan3D'
import { buildCollision } from './interior/collision'
import Interior from './interior/Interior'
import PanoInterior from './interior/PanoInterior'
import ParkingInterior from './parking/ParkingWalkthrough'

export const isLowPower = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8) <= 4)

function isSoftwareWebGL(gl: THREE.WebGLRenderer) {
  try {
    const ctx = gl.getContext()
    const ext = ctx.getExtension('WEBGL_debug_renderer_info')
    const renderer = String(ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER) ?? '')
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)
  } catch { return false }
}

export default function Scene() {
  const [lowGpu, setLowGpu] = useState(isLowPower)
  const [dpr, setDpr] = useState<[number, number]>(isLowPower() ? [1, 1.25] : [1, 2])
  return (
    <Canvas
      shadows
      dpr={dpr}
      camera={{ fov: 35, near: 0.3, far: 3000, position: [26, 15, 88] }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.shadowMap.type = THREE.PCFShadowMap
        if (isSoftwareWebGL(gl)) {
          setLowGpu(true)
          setDpr([0.75, 1])
        }
        useAppStore.getState().set({ loading: { active: true, progress: 0.4, label: 'Raising the tower' } })
      }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <PerformanceMonitor
        onDecline={() => { setLowGpu(true); setDpr([0.8, 1]) }}
        onIncline={() => { if (!isLowPower()) setDpr([1, 1.5]) }}
      >
        <AdaptiveDpr />
      </PerformanceMonitor>
      <Suspense fallback={null}>
        <Exterior />
      </Suspense>
      <Suspense fallback={null}>
        <InteriorScene lowGpu={lowGpu} />
      </Suspense>
      <CameraRig />
      <Effects lowGpu={lowGpu} />
      <Ready />
    </Canvas>
  )
}

function Ready() {
  const active = useAppStore((s) => s.loading.active)
  const done = useRef(0)
  useEffect(() => {
    if (!active) return
    done.current = 0
    // Failsafe so HMR or mode transitions can never leave the splash screen stuck
    const t = window.setTimeout(() => useAppStore.getState().set({ loading: { active: false, progress: 1, label: 'Ready' } }), 1200)
    return () => window.clearTimeout(t)
  }, [active])
  useFrame(() => {
    if (!useAppStore.getState().loading.active) return
    done.current++
    if (done.current === 1) useAppStore.getState().set({ loading: { active: true, progress: 0.8, label: 'Lighting the façade' } })
    if (done.current >= 3) useAppStore.getState().set({ loading: { active: false, progress: 1, label: 'Ready' } })
  })
  return null
}

function Exterior() {
  const stage = useAppStore((s) => s.stage)
  const selectedFloor = useAppStore((s) => s.selectedFloor)
  const hidden = stage === 'interior'
  return (
    <group visible={!hidden}>
      <SkyLights />
      <Surroundings />
      <Building />
      {selectedFloor != null && (stage === 'floor' || stage === 'entering' || stage === 'exiting') && <FloorPlan3D floorIndex={selectedFloor} />}
    </group>
  )
}

function InteriorScene({ lowGpu }: { lowGpu: boolean }) {
  const stage = useAppStore((s) => s.stage)
  const walkthroughTarget = useAppStore((s) => s.walkthroughTarget)
  const apt = useAppStore(selectApartmentObj)
  const type = useAppStore(selectTypeObj)
  const bathFinish = useAppStore((s) => s.bathFinish)
  const emptyRoom = useAppStore((s) => s.emptyRoom)
  const walkMode = useAppStore((s) => s.walkMode)
  const interiorMode = useAppStore((s) => s.interiorMode)
  const stationId = useAppStore((s) => s.stationId)
  const stationSeq = useAppStore((s) => s.stationSeq)
  const playing = useAppStore((s) => s.guidedPlaying)
  const isParking = walkthroughTarget === 'parking'
  const layout = useMemo(
    () => (isParking ? podiumParkingLayout : type ? getInterior(type.interiorId) : null),
    [isParking, type],
  )
  const collision = useMemo(() => (layout ? buildCollision(layout, { includeFurniture: !emptyRoom }) : null), [layout, emptyRoom])
  const timer = useRef<number | null>(null)

  // walk to whichever station the UI selects (stationSeq ensures re-clicking a room after free-walking still triggers)
  useEffect(() => {
    if (stage !== 'interior' || !stationId) return
    walk.api?.goToStation(stationId)
  }, [stationId, stationSeq, stage, layout, interiorMode])

  // guided tour auto-advance for 3D walk mode (PanoInterior handles its own smooth dwell advance)
  useEffect(() => {
    if (!isParking && interiorMode === 'pano') return
    walk.onArrive = () => {
      if (timer.current) window.clearTimeout(timer.current)
      if (useAppStore.getState().guidedPlaying) timer.current = window.setTimeout(() => useAppStore.getState().stepStation(1), 3400)
    }
    return () => { walk.onArrive = null; if (timer.current) window.clearTimeout(timer.current) }
  }, [interiorMode, isParking])
  useEffect(() => { if ((isParking || interiorMode === '3d') && playing && stationId && !walk.moving) walk.onArrive?.(stationId) }, [isParking, interiorMode, playing, stationId])

  if (stage !== 'interior' || !layout || !collision) return null
  if (isParking) {
    return (
      <>
        <ParkingInterior
          emptyDeck={emptyRoom}
          showHotspots={walkMode === 'free'}
          quality={lowGpu ? 'low' : 'high'}
          onGoto={(id) => useAppStore.getState().goStation(id)}
        />
        <WalkController layout={layout} collision={collision} />
      </>
    )
  }
  if (!apt) return null
  if (interiorMode === 'pano') {
    return (
      <PanoInterior
        bathFinish={bathFinish}
        onGoto={(id) => useAppStore.getState().goStation(id)}
      />
    )
  }
  return (
    <>
      <Interior
        layout={layout}
        bathFinish={bathFinish}
        emptyRoom={emptyRoom}
        showHotspots={walkMode === 'free'}
        quality={lowGpu ? 'low' : 'high'}
        onGoto={(id) => useAppStore.getState().goStation(id)}
      />
      <WalkController layout={layout} collision={collision} />
    </>
  )
}

function Effects({ lowGpu }: { lowGpu: boolean }) {
  const stage = useAppStore((s) => s.stage)
  const interiorMode = useAppStore((s) => s.interiorMode)
  const inside = stage === 'interior'
  // Keep 360° photorealistic panoramas crisp and un-bloomed
  if (inside && interiorMode === 'pano') return null
  return (
    <EffectComposer multisampling={lowGpu ? 0 : 4} enableNormalPass={false}>
      {!lowGpu ? (
        <N8AO
          aoRadius={inside ? 0.95 : 2.2}
          distanceFalloff={inside ? 1.15 : 1.35}
          intensity={inside ? 3.0 : 1.85}
          quality="performance"
          halfRes
        />
      ) : <></>}
      <Bloom
        mipmapBlur
        intensity={inside ? 0.16 : 0.36}
        luminanceThreshold={inside ? 1.0 : 0.94}
        luminanceSmoothing={0.28}
        radius={0.65}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
