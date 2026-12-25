import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getInterior } from '@/data/interiors'
import { useAppStore } from '@/store/useAppStore'
import type { InteriorLayout, RoomKind } from '@/types/interior'
import type { Apartment, Availability } from '@/types/property'
import { Acc } from '@/three/building/floorGeometry'
import { aptTransform } from '@/three/building/massing'
import { PodiumParkingPlan } from '@/three/building/PodiumParking'
import { buildWalls } from '@/three/interior/walls'
import { formatArea } from '@/lib/format'
import { computeCarpetSqm } from '@/data/interiors'

export const STATUS_COLOR: Record<Availability, string> = { available: '#7fb88a', reserved: '#e0b04a', booked: '#d9824a', sold: '#8c8a86' }
const ROOM_TINT: Record<RoomKind, string> = {
  living: '#e6d7bb', dining: '#e6d7bb', kitchen: '#d9d5cd', bedroom: '#d9d3dc', bathroom: '#cfd8da', balcony: '#bda884', hall: '#e2dccf', utility: '#d9d5cd', passage: '#e2dccf',
}
const FURN_H: Record<string, number> = { Sofa: 0.5, Bed: 0.5, Wardrobe: 1.1, KitchenRun: 0.9, Peninsula: 0.9, Fridge: 1.3, TVWall: 0.45, CoffeeTable: 0.32, Stool: 0.4, Vanity: 0.7, WC: 0.45, Desk: 0.55, Nightstand: 0.4, BistroTable: 0.5, RattanChair: 0.45, Planter: 0.45, Plant: 0.5, Console: 0.7, Armchair: 0.5, Nothing: 0 }
const FURN_COL: Record<string, string> = { Sofa: '#b9b2a4', Bed: '#c8bfae', Wardrobe: '#a98a64', KitchenRun: '#6b6d70', Peninsula: '#8a8b8c', Fridge: '#4a4b4d', TVWall: '#a98a64', CoffeeTable: '#a98a64', Vanity: '#a98a64', WC: '#f2f0ec', Planter: '#6b8a55', Plant: '#6b8a55' }

const cache = new Map<string, { walls: THREE.BufferGeometry; floors: THREE.BufferGeometry; furn: THREE.BufferGeometry }>()

/** Plan model of an interior layout — low cut-away walls, tinted room floors, blocked-out furniture. */
function planModel(layout: InteriorLayout) {
  const hit = cache.get(layout.id)
  if (hit) return hit
  const built = buildWalls(layout)
  const w = new Acc(), f = new Acc(), fu = new Acc()
  for (const p of built.pieces) {
    if (p.kind !== 'solid') continue
    w.box(p.w, 1.0, p.d, p.cx, 0.5, p.cz, p.exterior ? '#34312d' : '#f2eee6')
  }
  for (const wl of layout.walls.filter((x) => x.railing)) {
    const cx = (wl.from[0] + wl.to[0]) / 2, cz = (wl.from[1] + wl.to[1]) / 2
    w.box(Math.abs(wl.to[0] - wl.from[0]) + 0.05, 0.5, Math.abs(wl.to[1] - wl.from[1]) + 0.05, cx, 0.25, cz, '#5a5651')
  }
  for (const r of layout.rooms) {
    const [x0, z0, x1, z1] = r.rect
    f.box(x1 - x0, 0.06, z1 - z0, (x0 + x1) / 2, 0.03, (z0 + z1) / 2, ROOM_TINT[r.kind])
  }
  for (const it of layout.furniture) {
    if (!it.blocks || it.blocks[0] <= 0) continue
    const h = FURN_H[it.type] ?? 0.4
    if (!h) continue
    fu.box(it.blocks[0], h, it.blocks[1], it.pos[0], 0.06 + h / 2, it.pos[1], FURN_COL[it.type] ?? '#a89c88', -(it.rot ?? 0))
  }
  const m = { walls: w.build()!, floors: f.build()!, furn: fu.build()! }
  cache.set(layout.id, m)
  return m
}

export default function FloorPlan3D({ floorIndex }: { floorIndex: number }) {
  const project = useAppStore((s) => s.project)
  const floor = project.floors[floorIndex]
  const selected = useAppStore((s) => s.selectedApartmentId)
  const hovered = useAppStore((s) => s.hoveredApartmentId)
  const unit = useAppStore((s) => s.areaUnit)
  const root = useRef<THREE.Group>(null)
  const t = useRef(0)
  const apts = useMemo(() => project.apartments.filter((a) => a.floor === floorIndex), [project.apartments, floorIndex])
  const core = project.building.core

  useFrame((_, dt) => {
    t.current = Math.min(1, t.current + dt * 2.2)
    const e = 1 - Math.pow(1 - t.current, 3)
    if (root.current) root.current.scale.y = Math.max(0.001, e)
  })

  if (!floor) return null
  if (floor.kind === 'ground') return <PodiumParkingPlan />
  if (floor.kind !== 'residential') return null
  return (
    <group position={[0, floor.elevation + 0.02, 0]}>
      <group ref={root}>
        {/* corridor + lift core */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[project.building.width - 0.4, 0.08, 3.0]} />
          <meshStandardMaterial color="#d8d0c1" roughness={0.9} />
        </mesh>
        <mesh position={[core.x + core.w / 2, 0.5, core.z + core.d / 2]} castShadow>
          <boxGeometry args={[core.w, 1.0, core.d]} />
          <meshStandardMaterial color="#8d8478" roughness={0.85} />
        </mesh>
        <Html position={[core.x + core.w / 2, 1.4, core.z + core.d / 2]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="plan-tag plan-tag--core">Lifts · Stairs</div>
        </Html>
        {apts.map((a) => <AptPlan key={a.id} apt={a} selected={selected === a.id} hovered={hovered === a.id} dim={!!selected && selected !== a.id} unit={unit} />)}
      </group>
    </group>
  )
}

function AptPlan({ apt, selected, hovered, dim, unit }: { apt: Apartment; selected: boolean; hovered: boolean; dim: boolean; unit: 'sqft' | 'sqm' }) {
  const project = useAppStore((s) => s.project)
  const type = project.apartmentTypes.find((t) => t.id === apt.typeId)!
  const layout = getInterior(type.interiorId)
  const model = useMemo(() => planModel(layout), [layout])
  const tf = aptTransform(apt)
  const [ox, oz] = tf.toBuilding(0, 0)
  const fp = apt.footprint
  const col = STATUS_COLOR[apt.status]
  const overlay = useRef<THREE.MeshBasicMaterial>(null)

  useFrame((_, dt) => {
    if (!overlay.current) return
    const target = selected ? 0.5 : hovered ? 0.38 : dim ? 0.08 : 0.18
    overlay.current.opacity += (target - overlay.current.opacity) * (1 - Math.pow(0.001, dt))
  })

  const carpet = apt.carpetSqm ?? computeCarpetSqm(layout)
  return (
    <group>
      <group position={[ox, 0, oz]} rotation-y={tf.rot180 ? Math.PI : 0}>
        <mesh geometry={model.floors} receiveShadow><meshStandardMaterial vertexColors roughness={0.9} /></mesh>
        <mesh geometry={model.walls} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.85} /></mesh>
        <mesh geometry={model.furn} castShadow><meshStandardMaterial vertexColors roughness={0.8} /></mesh>
      </group>
      {/* status wash + hit area */}
      <mesh
        position={[fp.x + fp.w / 2, 0.55, fp.z + fp.d / 2]}
        onPointerOver={(e) => { e.stopPropagation(); useAppStore.getState().set({ hoveredApartmentId: apt.id }); document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { useAppStore.getState().set({ hoveredApartmentId: null }); document.body.style.cursor = '' }}
        onClick={(e) => { if ((e.delta ?? 0) > 6) return; e.stopPropagation(); useAppStore.getState().selectApartment(apt.id) }}
      >
        <boxGeometry args={[fp.w, 1.1, fp.d]} />
        <meshBasicMaterial ref={overlay} color={selected ? '#d6a85c' : col} transparent opacity={0.18} depthWrite={false} />
      </mesh>
      <Html position={[fp.x + fp.w / 2, 1.9, fp.z + fp.d / 2]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`plan-tag${selected ? ' is-selected' : ''}`}>
          <i style={{ background: col }} />
          <b>{apt.number}</b>
          <span>{type.bhk} BHK · {formatArea(carpet, unit)}</span>
        </div>
      </Html>
    </group>
  )
}
