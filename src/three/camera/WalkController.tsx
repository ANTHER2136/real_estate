import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { InteriorLayout } from '@/types/interior'
import type { Collision } from '@/three/interior/collision'
import { INTERIOR_ORIGIN } from '@/three/interior/Interior'
import { useAppStore } from '@/store/useAppStore'
import { walk } from './walkApi'

const SPEED = 1.55 // m/s — an unhurried walking pace
const RUN = 2.8
const TURN = 1.9 // rad/s for arrow keys
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const yawTo = (fx: number, fz: number, tx: number, tz: number) => Math.atan2(-(tx - fx), -(tz - fz))

/**
 * First-person controller: WASD / arrows / drag-look / touch joystick with circle-vs-OBB collision,
 * plus collision-aware guided moves (A* path, eased walk, then a turn to face the room).
 */
export default function WalkController({ layout, collision }: { layout: InteriorLayout; collision: Collision }) {
  const { camera, gl } = useThree()
  const keys = useRef(new Set<string>())
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const bob = useRef(0)
  const stationsById = useMemo(() => Object.fromEntries(layout.stations.map((s) => [s.id, s])), [layout])

  // Initialise the player at the spawn point
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    walk.x = layout.spawn.pos[0]; walk.z = layout.spawn.pos[1]
    walk.yaw = yawTo(walk.x, walk.z, layout.spawn.look[0], layout.spawn.look[1]); walk.pitch = -0.02
    walk.fov = 68
    cam.fov = walk.fov; cam.near = 0.05; cam.updateProjectionMatrix()
    useAppStore.getState().set({ camera: { mode: 'walk', position: [walk.x, walk.eye, walk.z], target: [layout.spawn.look[0], walk.eye, layout.spawn.look[1]] } })
    return () => { tl.current?.kill() }
  }, [camera, layout])

  // API used by the UI
  useEffect(() => {
    const stop = () => { tl.current?.kill(); tl.current = null; walk.moving = false }
    walk.api = {
      stop,
      teleport(pos, look) {
        stop(); walk.x = pos[0]; walk.z = pos[1]; walk.yaw = yawTo(pos[0], pos[1], look[0], look[1]); walk.pitch = 0
      },
      goToStation(id, opts) {
        const st = stationsById[id]
        if (!st) return
        stop()
        const reduced = useAppStore.getState().reducedMotion || opts?.instant
        const finalYaw = yawTo(st.pos[0], st.pos[1], st.look[0], st.look[1])
        if (reduced) {
          walk.x = st.pos[0]; walk.z = st.pos[1]; walk.yaw = finalYaw; walk.pitch = 0
          walk.onArrive?.(id)
          return
        }
        const pts = collision.path([walk.x, walk.z], st.pos)
        const seg: number[] = [0]
        for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
        const total = seg[seg.length - 1]
        const dur = Math.min(8, Math.max(total < 0.3 ? 0.01 : 1.2, total / 1.25))
        const at = (d: number): [number, number, number] => {
          let i = 1
          while (i < seg.length - 1 && seg[i] < d) i++
          const u = (d - seg[i - 1]) / Math.max(1e-6, seg[i] - seg[i - 1])
          const a = pts[i - 1], b = pts[i]
          return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))]
        }
        walk.moving = true
        const s = { d: 0, turn: 0 }
        const y0 = walk.yaw, p0 = walk.pitch
        const t = gsap.timeline({ onComplete: () => { walk.moving = false; tl.current = null; walk.onArrive?.(id) } })
        if (total > 0.05) {
          t.to(s, {
            d: total, duration: dur, ease: 'power1.inOut',
            onUpdate: () => {
              const [x, z, h] = at(s.d)
              walk.x = x; walk.z = z
              if (total > 0.6) walk.yaw += wrap(h - walk.yaw) * 0.09 // look where we're going
              walk.pitch += (0 - walk.pitch) * 0.1
            },
          })
        }
        const ya = walk.yaw
        t.to(s, {
          turn: 1, duration: 0.95, ease: 'power2.inOut',
          onStart: () => { /* heading at the end of the walk */ },
          onUpdate: () => { walk.yaw = ya + wrap(finalYaw - ya) * s.turn; walk.pitch = p0 * (1 - s.turn) * 0 },
        })
        void y0
        tl.current = t
      },
      setScrollProgress(p) {
        const stations = layout.stations
        if (!stations.length) return
        const f = Math.max(0, Math.min(1, p)) * (stations.length - 1)
        const i = Math.min(stations.length - 2, Math.floor(f))
        const u = f - i
        const A = stations[i], B = stations[Math.max(0, i + 1)]
        const pts = collision.path(A.pos, B.pos)
        const seg: number[] = [0]
        for (let k = 1; k < pts.length; k++) seg.push(seg[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]))
        const total = seg[seg.length - 1] || 1
        // walk the first 70% of the scroll span, then settle & turn
        const w = Math.min(1, u / 0.7)
        const d = w * total
        let k = 1
        while (k < seg.length - 1 && seg[k] < d) k++
        const uu = (d - seg[k - 1]) / Math.max(1e-6, seg[k] - seg[k - 1])
        const a = pts[k - 1] ?? A.pos, b = pts[k] ?? B.pos
        walk.x = a[0] + (b[0] - a[0]) * uu; walk.z = a[1] + (b[1] - a[1]) * uu
        const ya = yawTo(A.pos[0], A.pos[1], A.look[0], A.look[1]), yb = yawTo(B.pos[0], B.pos[1], B.look[0], B.look[1])
        const turn = Math.max(0, Math.min(1, (u - 0.55) / 0.45))
        const travel = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))
        const head = total > 0.6 && w < 1 ? travel : ya
        const base = u < 0.1 ? ya + wrap(head - ya) * (u / 0.1) : head
        walk.yaw = base + wrap(yb - base) * turn
        walk.pitch = 0
        const sid = u > 0.5 ? B.id : A.id
        if (useAppStore.getState().stationId !== sid) useAppStore.getState().set({ stationId: sid, roomId: stationsById[sid]?.roomId ?? null })
      },
    }
    return () => { walk.api = null }
  }, [collision, layout, stationsById])

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return
      const k = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        if (useAppStore.getState().walkMode === 'scroll') return
        keys.current.add(k)
        if (k !== 'shift' && walk.moving) walk.api?.stop() // taking the controls cancels the auto-walk
        if (k.startsWith('arrow')) e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase())
    const blur = () => keys.current.clear()
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [])

  // drag-to-look (mouse + touch)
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
      if (walk.moving && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) { /* looking around mid-walk is fine */ }
      walk.yaw -= dx * 0.0042
      walk.pitch = Math.max(-1.25, Math.min(1.25, walk.pitch - dy * 0.0036))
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
    if (!walk.moving && s.walkMode !== 'scroll') {
      const k = keys.current
      const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0)
      const str = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0)
      const turn = (k.has('arrowleft') ? 1 : 0) - (k.has('arrowright') ? 1 : 0)
      walk.yaw += turn * TURN * dt
      const jx = s.joystick.x, jy = s.joystick.y
      const mx = str + jx, mz = fwd + jy
      const len = Math.hypot(mx, mz)
      if (len > 0.01) {
        const sp = (k.has('shift') ? RUN : SPEED) * Math.min(1, len)
        const nx = mx / len, nz = mz / len
        const sin = Math.sin(walk.yaw), cos = Math.cos(walk.yaw)
        // forward = (−sin, −cos), right = (cos, −sin)
        const dx = (nx * cos - nz * sin) * sp * dt
        const dz = (-nx * sin - nz * cos) * sp * dt
        const [x, z] = collision.move([walk.x, walk.z], [dx, dz])
        const moved = Math.hypot(x - walk.x, z - walk.z)
        walk.x = x; walk.z = z
        bob.current += moved * 5.2
      }
    }
    const b = Math.sin(bob.current) * 0.011
    cam.position.set(INTERIOR_ORIGIN[0] + walk.x, walk.eye + b, INTERIOR_ORIGIN[2] + walk.z)
    cam.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ')
    if (Math.abs(cam.fov - walk.fov) > 0.01) { cam.fov += (walk.fov - cam.fov) * 0.1; cam.updateProjectionMatrix() }
  })

  return null
}
