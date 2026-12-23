import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { getInterior } from '@/data/interiors'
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

export const isLowPower = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8) <= 4)

export default function Scene() {
  const [dpr, setDpr] = useState<[number, number]>(isLowPower() ? [1, 1.25] : [1, 1.75])
  return (
    <Canvas
      shadows
      dpr={dpr}
      camera={{ fov: 34, near: 0.3, far: 3000, position: [34, 30, 104] }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.shadowMap.type = THREE.PCFSoftShadowMap
        useAppStore.getState().set({ loading: { active: true, progress: 0.4, label: 'Raising the tower' } })
      }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <PerformanceMonitor onDecline={() => setDpr([0.85, 1.1])} onIncline={() => setDpr(isLowPower() ? [1, 1.25] : [1, 1.75])}>
        <AdaptiveDpr />
      </PerformanceMonitor>
      <Suspense fallback={null}>
        <Exterior />
        <InteriorScene />
        <CameraRig />
        <Effects />
        <Ready />
      </Suspense>
    </Canvas>
  )
}

function Ready() {
  const done = useRef(0)
  useFrame(() => {
    if (done.current > 3) return
    done.current++
    if (done.current === 1) useAppStore.getState().set({ loading: { active: true, progress: 0.8, label: 'Lighting the façade' } })
    if (done.current === 3) useAppStore.getState().set({ loading: { active: false, progress: 1, label: 'Ready' } })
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

function InteriorScene() {
  const stage = useAppStore((s) => s.stage)
  const apt = useAppStore(selectApartmentObj)
  const type = useAppStore(selectTypeObj)
  const bathFinish = useAppStore((s) => s.bathFinish)
  const walkMode = useAppStore((s) => s.walkMode)
  const stationId = useAppStore((s) => s.stationId)
  const playing = useAppStore((s) => s.guidedPlaying)
  const layout = useMemo(() => (type ? getInterior(type.interiorId) : null), [type])
  const collision = useMemo(() => (layout ? buildCollision(layout) : null), [layout])
  const timer = useRef<number | null>(null)

  // walk to whichever station the UI selects
  useEffect(() => {
    if (stage !== 'interior' || !stationId) return
    walk.api?.goToStation(stationId)
  }, [stationId, stage, layout])

  // guided tour auto-advance: dwell, then step to the next room
  useEffect(() => {
    walk.onArrive = () => {
      if (timer.current) window.clearTimeout(timer.current)
      if (useAppStore.getState().guidedPlaying) timer.current = window.setTimeout(() => useAppStore.getState().stepStation(1), 3400)
    }
    return () => { walk.onArrive = null; if (timer.current) window.clearTimeout(timer.current) }
  }, [])
  useEffect(() => { if (playing && stationId && !walk.moving) walk.onArrive?.(stationId) }, [playing, stationId])

  if (stage !== 'interior' || !apt || !layout || !collision) return null
  return (
    <>
      <Interior
        layout={layout}
        bathFinish={bathFinish}
        showHotspots={walkMode === 'free'}
        quality={isLowPower() ? 'low' : 'high'}
        onGoto={(id) => useAppStore.getState().goStation(id)}
      />
      <WalkController layout={layout} collision={collision} />
    </>
  )
}

function Effects() {
  const stage = useAppStore((s) => s.stage)
  const inside = stage === 'interior'
  const low = isLowPower()
  return (
    <EffectComposer multisampling={low ? 0 : 4} enableNormalPass={false}>
      {inside && !low ? <N8AO aoRadius={0.9} distanceFalloff={1.2} intensity={2.4} quality="medium" halfRes /> : <></>}
      <Bloom mipmapBlur intensity={inside ? 0.18 : 0.62} luminanceThreshold={inside ? 1.0 : 0.82} luminanceSmoothing={0.25} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
