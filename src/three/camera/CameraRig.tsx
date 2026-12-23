import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { getInterior } from '@/data/interiors'
import { exitTarget, useAppStore, type CameraPreset, type Stage } from '@/store/useAppStore'
import { apartmentFacadeAnchor } from '@/three/building/massing'
import { flyTo, killFlight, type V3 } from './transitions'
import { walk } from './walkApi'

const HERO: { pos: V3; target: V3; fov: number } = { pos: [26, 15, 88], target: [0, 29, 0], fov: 35 }
const OVERVIEW: { pos: V3; target: V3; fov: number } = { pos: [36, 19, 92], target: [0, 28, 0], fov: 37 }

const PRESETS: Record<CameraPreset, { pos: V3; target: V3; fov: number }> = {
  hero: OVERVIEW,
  aerial: { pos: [62, 74, 78], target: [0, 24, 0], fov: 38 },
  street: { pos: [30, 8.5, 84], target: [0, 27, 0], fov: 42 },
  crown: { pos: [26, 60, 48], target: [0, 52, 0], fov: 34 },
  rear: { pos: [-38, 26, -86], target: [0, 28, 0], fov: 37 },
}

// Keep transitions bound to wall-clock time so slow frames never stretch a 1s transition into 10s+
gsap.ticker.lagSmoothing(0)

const fadeTo = (t: gsap.core.Timeline, from: number, to: number, duration: number, delay = 0) => {
  const o = { f: from }
  t.to(o, { f: to, duration, delay, ease: 'power1.inOut', onUpdate: () => useAppStore.getState().set({ fade: o.f }) })
}

/** Owns the exterior camera: hero orbit, building overview, floor focus, apartment focus, and the entry/exit cinematics. */
export default function CameraRig() {
  const { camera } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const controls = useRef<OrbitControlsImpl>(null)
  const prevStage = useRef<Stage | null>(null)
  const seq = useRef<gsap.core.Timeline | null>(null)

  const stage = useAppStore((s) => s.stage)
  const selectedFloor = useAppStore((s) => s.selectedFloor)
  const selectedApt = useAppStore((s) => s.selectedApartmentId)
  const cameraPreset = useAppStore((s) => s.cameraPreset)
  const cameraPresetSeq = useAppStore((s) => s.cameraPresetSeq)

  // Fly smoothly to user-selected exterior camera views (Hero, Aerial, Street, Crown, Rear)
  useEffect(() => {
    if (cameraPresetSeq === 0 || stage !== 'building') return
    const c = controls.current
    if (!c) return
    const to = PRESETS[cameraPreset] ?? OVERVIEW
    enable(false)
    flyTo(cam, c, to, {
      duration: 1.65,
      arc: 3,
      reduced: useAppStore.getState().reducedMotion,
      onComplete: () => { enable(true); snap('orbit') },
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraPreset, cameraPresetSeq])

  const snap = (mode: 'orbit' | 'flying') => {
    const c = controls.current
    useAppStore.getState().set({ camera: { mode, position: cam.position.toArray() as V3, target: (c ? c.target.toArray() : [0, 0, 0]) as V3 } })
  }

  const enable = (on: boolean) => { if (controls.current) controls.current.enabled = on }

  // initial placement
  useEffect(() => {
    cam.position.set(...HERO.pos); cam.fov = HERO.fov; cam.near = 0.3; cam.far = 3000; cam.updateProjectionMatrix()
    if (controls.current) { controls.current.target.set(...HERO.target); controls.current.update() }
    return () => { killFlight(); seq.current?.kill() }
  }, [cam])

  useEffect(() => {
    const st = useAppStore.getState()
    const c = controls.current
    const reduced = st.reducedMotion
    const from = prevStage.current
    prevStage.current = stage
    if (stage === 'interior') {
      killFlight()
      enable(false)
      if (st.fade > 0 && !seq.current?.isActive()) {
        const t = gsap.timeline()
        seq.current = t
        fadeTo(t, st.fade, 0, reduced ? 0.01 : 0.35)
      }
      return
    }
    if (!c) return
    if (from !== 'exiting' && from !== 'entering') seq.current?.kill()

    if (stage === 'hero') {
      enable(false)
      c.autoRotate = !reduced
      c.autoRotateSpeed = 0.35
      if (from && from !== 'hero') flyTo(cam, c, HERO, { duration: 2.2, reduced })
      return
    }
    c.autoRotate = false

    if (stage === 'building') {
      enable(false)
      flyTo(cam, c, OVERVIEW, { duration: from === 'hero' ? 2.6 : 1.9, arc: 4, reduced, onComplete: () => { enable(true); snap('orbit') } })
      return
    }

    if (stage === 'floor') {
      const floor = st.project.floors[st.selectedFloor ?? 0]
      if (!floor) return
      const el = floor.elevation
      const apt = st.project.apartments.find((a) => a.id === st.selectedApartmentId)
      let to: { pos: V3; target: V3; fov: number }
      if (apt) {
        const fp = apt.footprint
        const cx = fp.x + fp.w / 2, cz = fp.z + fp.d / 2
        to = { pos: [cx * 0.7, el + 17, cz + 22 + (apt.frontage === 'N' ? 8 : 0)], target: [cx, el + 0.5, cz], fov: 36 }
      } else if (floor.kind === 'residential') {
        to = { pos: [0, el + 34, 44], target: [0, el, 0], fov: 38 }
      } else if (floor.kind === 'terrace') {
        to = { pos: [26, el + 20, 44], target: [0, el + 3, 0], fov: 38 }
      } else {
        to = { pos: [26, 13, 56], target: [0, 3, 0], fov: 38 }
      }
      enable(false)
      flyTo(cam, c, to, { duration: from === 'floor' ? 1.3 : 2.0, arc: from === 'floor' ? 0 : 3, reduced, onComplete: () => { enable(true); snap('orbit') } })
      return
    }

    if (stage === 'entering') {
      const apt = st.project.apartments.find((a) => a.id === st.selectedApartmentId)
      if (!apt) { useAppStore.getState().set({ stage: 'floor' }); return }
      const type = st.project.apartmentTypes.find((t) => t.id === apt.typeId)!
      const layout = getInterior(type.interiorId)
      const floor = st.project.floors[apt.floor]
      const a = apartmentFacadeAnchor(apt, layout)
      const L: V3 = [a.look[0], floor.elevation + 1.6, a.look[2]]
      const n = a.normal
      const near: V3 = [L[0] + n[0] * 4.5, L[1] + 0.3, L[2] + n[1] * 4.5]
      const into: V3 = [L[0] - n[0] * 3, L[1], L[2] - n[1] * 3]
      enable(false)
      seq.current?.kill()
      const t = gsap.timeline()
      seq.current = t
      st.set({ fade: 0 })
      t.call(() => { flyTo(cam, c, { pos: near, target: into, fov: 50 }, { duration: 0.8, arc: 1.2, ease: 'power2.inOut', reduced }) })
      t.to({}, { duration: reduced ? 0.01 : 0.45 })
      fadeTo(t, 0, 1, reduced ? 0.01 : 0.28)
      t.call(() => {
        const s = useAppStore.getState()
        const first = layout.stations[0]
        s.set({ stage: 'interior', interiorMode: '3d', walkMode: 'free', stationId: first.id, roomId: first.roomId })
      })
      fadeTo(t, 1, 0, reduced ? 0.01 : 0.38, 0.05)
      return
    }

    if (stage === 'exiting') {
      const apt = st.project.apartments.find((a) => a.id === st.selectedApartmentId)
      if (!apt) { useAppStore.getState().set({ stage: 'building' }); return }
      const type = st.project.apartmentTypes.find((t) => t.id === apt.typeId)!
      const layout = getInterior(type.interiorId)
      const floor = st.project.floors[apt.floor]
      const a = apartmentFacadeAnchor(apt, layout)
      const L: V3 = [a.look[0], floor.elevation + 1.6, a.look[2]]
      const n = a.normal
      const near: V3 = [L[0] + n[0] * 3.4, L[1] + 0.15, L[2] + n[1] * 3.4]
      walk.api?.stop()
      seq.current?.kill()
      const t = gsap.timeline()
      seq.current = t
      fadeTo(t, st.fade, 1, reduced ? 0.01 : 0.25)
      t.call(() => {
        cam.position.set(...near); cam.fov = 52; cam.updateProjectionMatrix()
        if (controls.current) { controls.current.target.set(L[0] - n[0] * 3, L[1], L[2] - n[1] * 3); controls.current.update() }
        const s = useAppStore.getState()
        if (exitTarget.to === 'building') s.set({ stage: 'building', selectedFloor: null, selectedApartmentId: null })
        else s.set({ stage: 'floor' })
      })
      fadeTo(t, 1, 0, reduced ? 0.01 : 0.35, 0.05)
    }
  }, [stage, selectedFloor, selectedApt, cam])

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.55}
      zoomSpeed={0.7}
      panSpeed={0.6}
      minDistance={10}
      maxDistance={190}
      maxPolarAngle={Math.PI * 0.495}
      enabled={false}
    />
  )
}
