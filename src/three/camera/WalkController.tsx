import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { InteriorLayout } from '@/types/interior'
import type { Collision } from '@/three/interior/collision'
import { INTERIOR_ORIGIN } from '@/three/interior/Interior'
import { useAppStore } from '@/store/useAppStore'
import { walk } from './walkApi'

const SPEED = 1.65 // m/s — smooth walking pace
const RUN = 2.9
const TURN = 1.9 // rad/s for arrow keys
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const yawTo = (fx: number, fz: number, tx: number, tz: number) => Math.atan2(-(tx - fx), -(tz - fz))
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

interface NavMove {
  id: string
  pts: [number, number][]
  seg: number[]
  total: number
  elapsed: number
  walkDur: number
  settleDur: number
  finalYaw: number
  finalPitch: number
  finalFov: number
  startYaw: number
  startPitch: number
  turnStartYaw: number | null
  turnStartPitch: number | null
}

function samplePolyline(pts: [number, number][], seg: number[], d: number): [number, number] {
  if (pts.length === 1) return pts[0]
  const total = seg[seg.length - 1]
  const clamped = Math.max(0, Math.min(total, d))
  let i = 1
  while (i < seg.length - 1 && seg[i] < clamped) i++
  const span = Math.max(1e-6, seg[i] - seg[i - 1])
  const u = (clamped - seg[i - 1]) / span
  const a = pts[i - 1], b = pts[i]
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
}

/**
 * Silky-smooth first-person walkthrough controller:
 * - Frame-rate-independent Steadicam glide along smoothed A* doorway paths
 * - Smooth look-ahead gaze blending into destination room view (zero end-of-walk yaw snap!)
 * - Damped drag-to-look & smooth WASD/joystick inertia with sliding collision
 * - Dynamic room detection in Free Explore mode
 */
export default function WalkController({ layout, collision }: { layout: InteriorLayout; collision: Collision }) {
  const { camera, gl } = useThree()
  const keys = useRef(new Set<string>())
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const nav = useRef<NavMove | null>(null)
  const lookTarget = useRef({ yaw: 0, pitch: -0.02 })
  const vel = useRef({ x: 0, z: 0 })
  const bob = useRef(0)
  const bobAmp = useRef(0)
  const stationsById = useMemo(() => Object.fromEntries(layout.stations.map((s) => [s.id, s])), [layout])
  const roomsById = useMemo(() => Object.fromEntries(layout.rooms.map((r) => [r.id, r])), [layout])

  // Initialise player at spawn point
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    nav.current = null
    walk.moving = false
    walk.x = layout.spawn.pos[0]; walk.z = layout.spawn.pos[1]
    walk.yaw = yawTo(walk.x, walk.z, layout.spawn.look[0], layout.spawn.look[1])
    walk.pitch = -0.02
    walk.fov = 68
    lookTarget.current = { yaw: walk.yaw, pitch: walk.pitch }
    vel.current = { x: 0, z: 0 }
    cam.fov = walk.fov; cam.near = 0.12; cam.far = 450; cam.updateProjectionMatrix()
    cam.position.set(INTERIOR_ORIGIN[0] + walk.x, walk.eye, INTERIOR_ORIGIN[2] + walk.z)
    cam.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ')
    useAppStore.getState().set({
      camera: {
        mode: 'walk',
        position: [walk.x, walk.eye, walk.z],
        target: [layout.spawn.look[0], walk.eye, layout.spawn.look[1]],
      },
    })
    return () => {
      nav.current = null
      walk.moving = false
      cam.near = 0.3; cam.far = 3000; cam.updateProjectionMatrix()
    }
  }, [camera, layout])

  // When collision bounds change (e.g. toggling Empty Room -> Furnished), gently push player clear of newly restored furniture
  useEffect(() => {
    if (walk.moving) return
    const [nx, nz] = collision.move([walk.x, walk.z], [0, 0])
    walk.x = nx
    walk.z = nz
  }, [collision])

  // Navigation API used by UI buttons & guided tour
  useEffect(() => {
    const stop = () => {
      nav.current = null
      walk.moving = false
      lookTarget.current = { yaw: walk.yaw, pitch: walk.pitch }
    }

    walk.api = {
      stop,
      teleport(pos, look) {
        stop()
        walk.x = pos[0]; walk.z = pos[1]
        walk.yaw = yawTo(pos[0], pos[1], look[0], look[1])
        walk.pitch = -0.02
        lookTarget.current = { yaw: walk.yaw, pitch: walk.pitch }
      },
      goToStation(id, opts) {
        const st = stationsById[id]
        if (!st) return
        stop()
        const room = roomsById[st.roomId]
        // slightly wider architectural lens in compact rooms (bathroom/bedroom) so the full room reads clearly
        const targetFov = room?.kind === 'bathroom' ? 74 : room?.kind === 'bedroom' ? 71 : 68
        const finalYaw = yawTo(st.pos[0], st.pos[1], st.look[0], st.look[1])
        const finalPitch = room?.kind === 'bathroom' ? -0.06 : -0.02
        const reduced = useAppStore.getState().reducedMotion || opts?.instant
        if (reduced) {
          walk.x = st.pos[0]; walk.z = st.pos[1]
          walk.yaw = finalYaw; walk.pitch = finalPitch; walk.fov = targetFov
          lookTarget.current = { yaw: finalYaw, pitch: finalPitch }
          walk.onArrive?.(id)
          return
        }

        const dist = Math.hypot(st.pos[0] - walk.x, st.pos[1] - walk.z)
        const pts: [number, number][] = dist < 0.2 ? [[walk.x, walk.z], st.pos] : collision.path([walk.x, walk.z], st.pos)
        const seg: number[] = [0]
        for (let i = 1; i < pts.length; i++) {
          seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
        }
        const total = seg[seg.length - 1]
        const walkDur = total < 0.08 ? 0 : Math.min(4.8, Math.max(0.85, total / 1.65))
        const settleDur = total < 0.08 ? 0.55 : 0.45

        walk.moving = true
        nav.current = {
          id,
          pts,
          seg,
          total,
          elapsed: 0,
          walkDur,
          settleDur,
          finalYaw,
          finalPitch,
          finalFov: targetFov,
          startYaw: walk.yaw,
          startPitch: walk.pitch,
          turnStartYaw: null,
          turnStartPitch: null,
        }
      },
      setScrollProgress(p) {
        const stations = layout.stations
        if (stations.length < 2) return
        stop()
        const f = Math.max(0, Math.min(1, p)) * (stations.length - 1)
        const i = Math.min(stations.length - 2, Math.floor(f))
        const u = f - i
        const A = stations[i], B = stations[i + 1]
        const pts = collision.path(A.pos, B.pos)
        const seg: number[] = [0]
        for (let k = 1; k < pts.length; k++) seg.push(seg[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]))
        const total = seg[seg.length - 1] || 1
        const w = easeInOutCubic(Math.min(1, u / 0.78))
        const d = w * total
        const [px, pz] = samplePolyline(pts, seg, d)
        const [lx, lz] = samplePolyline(pts, seg, Math.min(total, d + 0.9))
        walk.x = px; walk.z = pz
        const ya = yawTo(A.pos[0], A.pos[1], A.look[0], A.look[1])
        const yb = yawTo(B.pos[0], B.pos[1], B.look[0], B.look[1])
        const travel = Math.hypot(lx - px, lz - pz) > 0.05 ? yawTo(px, pz, lx, lz) : yb
        const blendIn = Math.min(1, u / 0.15)
        const blendOut = Math.max(0, Math.min(1, (u - 0.55) / 0.45))
        const midYaw = ya + wrap(travel - ya) * blendIn
        walk.yaw = midYaw + wrap(yb - midYaw) * easeInOutCubic(blendOut)
        walk.pitch = -0.02
        lookTarget.current = { yaw: walk.yaw, pitch: walk.pitch }
        const sid = u > 0.5 ? B.id : A.id
        if (useAppStore.getState().stationId !== sid) useAppStore.getState().set({ stationId: sid, roomId: stationsById[sid]?.roomId ?? null })
      },
    }
    return () => { walk.api = null }
  }, [collision, layout, roomsById, stationsById])

  // keyboard controls
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return
      const k = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        if (useAppStore.getState().walkMode === 'scroll') return
        keys.current.add(k)
        if (k !== 'shift' && walk.moving) walk.api?.stop()
        if (k.startsWith('arrow')) e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase())
    const blur = () => keys.current.clear()
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [])

  // smooth damped drag-to-look (mouse + touch)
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
      // dragging during a guided move smoothly cancels auto-walk so the user has full control
      if (walk.moving && Math.hypot(dx, dy) > 3) walk.api?.stop()
      lookTarget.current.yaw -= dx * 0.0044
      lookTarget.current.pitch = Math.max(-1.18, Math.min(1.18, lookTarget.current.pitch - dy * 0.0036))
    }
    const up = (e: PointerEvent) => {
      if (drag.current?.id === e.pointerId) { drag.current = null; el.style.cursor = 'grab' }
    }
    el.style.cursor = 'grab'
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.style.cursor = '' }
  }, [gl])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const s = useAppStore.getState()
    const cam = camera as THREE.PerspectiveCamera
    const m = nav.current
    let movingSpeed = 0

    if (m) {
      // Smooth Steadicam guided glide along the smoothed doorway path
      m.elapsed += dt
      const totalDur = m.walkDur + m.settleDur

      if (m.walkDur > 0 && m.elapsed < m.walkDur) {
        const u = Math.min(1, m.elapsed / m.walkDur)
        const eased = easeInOutCubic(u)
        const d = eased * m.total
        const [nx, nz] = samplePolyline(m.pts, m.seg, d)
        movingSpeed = Math.hypot(nx - walk.x, nz - walk.z) / Math.max(1e-4, dt)
        walk.x = nx; walk.z = nz

        // Look ~1.1 m ahead along the smooth curve, then smoothly blend toward the destination room gaze over the last 45%
        const [lx, lz] = samplePolyline(m.pts, m.seg, Math.min(m.total, d + 1.1))
        const pathYaw = Math.hypot(lx - nx, lz - nz) > 0.08 ? yawTo(nx, nz, lx, lz) : m.finalYaw
        const endBlend = easeInOutCubic(Math.max(0, Math.min(1, (u - 0.52) / 0.48)))
        const desiredYaw = pathYaw + wrap(m.finalYaw - pathYaw) * endBlend
        const yawRate = 1 - Math.exp(-6.5 * dt)
        walk.yaw += wrap(desiredYaw - walk.yaw) * yawRate
        walk.pitch += (m.finalPitch - walk.pitch) * (1 - Math.exp(-5.0 * dt))
      } else {
        // Place cleanly at exact destination & smoothly settle final framing (no snap!)
        const endPt = m.pts[m.pts.length - 1]
        walk.x = endPt[0]; walk.z = endPt[1]
        if (m.turnStartYaw === null) {
          m.turnStartYaw = walk.yaw
          m.turnStartPitch = walk.pitch
        }
        const tu = m.settleDur > 0 ? Math.min(1, (m.elapsed - m.walkDur) / m.settleDur) : 1
        const te = easeInOutCubic(tu)
        walk.yaw = m.turnStartYaw + wrap(m.finalYaw - m.turnStartYaw) * te
        walk.pitch = (m.turnStartPitch ?? 0) + (m.finalPitch - (m.turnStartPitch ?? 0)) * te
      }

      walk.fov += (m.finalFov - walk.fov) * (1 - Math.exp(-5 * dt))
      lookTarget.current = { yaw: walk.yaw, pitch: walk.pitch }

      if (m.elapsed >= totalDur) {
        const arrivedId = m.id
        walk.yaw = m.finalYaw
        walk.pitch = m.finalPitch
        walk.fov = m.finalFov
        lookTarget.current = { yaw: walk.yaw, pitch: walk.pitch }
        nav.current = null
        walk.moving = false
        walk.onArrive?.(arrivedId)
      }
    } else if (s.walkMode !== 'scroll') {
      // Smooth free-explore movement with damped look & gentle velocity inertia
      const k = keys.current
      const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0)
      const str = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0)
      const turn = (k.has('arrowleft') ? 1 : 0) - (k.has('arrowright') ? 1 : 0)
      lookTarget.current.yaw += turn * TURN * dt

      const lookK = 1 - Math.exp(-18 * dt)
      walk.yaw += wrap(lookTarget.current.yaw - walk.yaw) * lookK
      walk.pitch += (lookTarget.current.pitch - walk.pitch) * lookK

      const jx = s.joystick.x, jy = s.joystick.y
      const mx = str + jx, mz = fwd + jy
      const len = Math.hypot(mx, mz)
      let tvx = 0, tvz = 0
      if (len > 0.01) {
        const sp = (k.has('shift') ? RUN : SPEED) * Math.min(1, len)
        const nx = mx / len, nz = mz / len
        const sin = Math.sin(walk.yaw), cos = Math.cos(walk.yaw)
        tvx = (nx * cos - nz * sin) * sp
        tvz = (-nx * sin - nz * cos) * sp
      }
      const accel = 1 - Math.exp(-12 * dt)
      vel.current.x += (tvx - vel.current.x) * accel
      vel.current.z += (tvz - vel.current.z) * accel
      if (Math.hypot(vel.current.x, vel.current.z) > 0.005) {
        const [x, z] = collision.move([walk.x, walk.z], [vel.current.x * dt, vel.current.z * dt])
        const moved = Math.hypot(x - walk.x, z - walk.z)
        movingSpeed = moved / Math.max(1e-4, dt)
        walk.x = x; walk.z = z

        // Auto-update active room header as you walk freely between rooms
        const inRoom = layout.rooms.find((r) => x >= r.rect[0] && x <= r.rect[2] && z >= r.rect[1] && z <= r.rect[3])
        if (inRoom && s.roomId !== inRoom.id) {
          const st = layout.stations.find((st) => st.roomId === inRoom.id)
          useAppStore.getState().set({ roomId: inRoom.id, ...(st ? { stationId: st.id } : {}) })
        }
      }
    }

    // Subtle smooth head-bob that gently fades to zero when stationary
    const targetBobAmp = s.reducedMotion ? 0 : Math.min(1, movingSpeed / 1.5) * 0.009
    bobAmp.current += (targetBobAmp - bobAmp.current) * (1 - Math.exp(-8 * dt))
    bob.current += movingSpeed * dt * 4.6
    const b = Math.sin(bob.current) * bobAmp.current

    cam.position.set(INTERIOR_ORIGIN[0] + walk.x, walk.eye + b, INTERIOR_ORIGIN[2] + walk.z)
    cam.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ')
    if (Math.abs(cam.fov - walk.fov) > 0.02) {
      cam.fov += (walk.fov - cam.fov) * (1 - Math.exp(-8 * dt))
      cam.updateProjectionMatrix()
    }
  })

  return null
}
