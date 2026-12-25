import { create } from 'zustand'
import type { AreaUnit, PropertyConfig } from '@/types/property'
import { defaultProject } from '@/data/projects'
import { getInterior } from '@/data/interiors'
import { podiumParkingLayout } from '@/data/parking/podiumParking'

export type Stage = 'hero' | 'building' | 'floor' | 'entering' | 'interior' | 'exiting'
export type Panel = 'none' | 'specs' | 'amenities' | 'location' | 'enquiry' | 'gallery'
export type ViewMode = 'cinema' | '3d'
export type InteriorMode = 'pano' | '3d'
export type WalkthroughTarget = 'apartment' | 'parking'
export type WalkMode = 'guided' | 'free' | 'scroll'
export type TimeOfDay = 'dusk' | 'day'
export type CamMode = 'orbit' | 'flying' | 'walk'
export type CameraPreset = 'hero' | 'aerial' | 'street' | 'crown' | 'rear'

interface CameraSnapshot { mode: CamMode; position: [number, number, number]; target: [number, number, number] }
export interface EnquiryPrefill { apartmentId?: string; floor?: number; intent?: 'enquiry' | 'visit' | 'callback' | 'brochure' }

interface AppState {
  project: PropertyConfig
  viewMode: ViewMode
  stage: Stage
  selectedFloor: number | null
  hoveredFloor: number | null
  selectedApartmentId: string | null
  hoveredApartmentId: string | null
  explode: boolean
  timeOfDay: TimeOfDay
  areaUnit: AreaUnit
  panel: Panel
  enquiryPrefill: EnquiryPrefill

  loading: { active: boolean; progress: number; label: string }
  webgl: boolean
  reducedMotion: boolean

  walkMode: WalkMode
  interiorMode: InteriorMode
  walkthroughTarget: WalkthroughTarget
  stationId: string | null
  stationSeq: number
  roomId: string | null
  guidedPlaying: boolean
  showReference: boolean
  showBuildingRef: boolean
  camera: CameraSnapshot
  cameraPreset: CameraPreset
  cameraPresetSeq: number
  /** Incremented to cancel in-flight camera tweens. */
  cameraToken: number
  fade: number // 0..1 full-screen fade (apartment entry/exit)
  joystick: { x: number; y: number }
  bathFinish: 'terrazzo' | 'white'
  emptyRoom: boolean

  set: (p: Partial<AppState>) => void
  exploreBuilding: () => void
  selectFloor: (i: number | null) => void
  selectApartment: (id: string | null) => void
  enterApartment: () => void
  enterParking: () => void
  exitInterior: (to: 'floor' | 'building') => void
  backToBuilding: () => void
  openPanel: (p: Panel, prefill?: EnquiryPrefill) => void
  closePanel: () => void
  setWalkMode: (m: WalkMode) => void
  setCameraPreset: (preset: CameraPreset) => void
  goStation: (id: string) => void
  stepStation: (d: 1 | -1) => void
  bumpCamera: () => number
}

/** Where an in-progress "exit apartment" transition should land. */
export const exitTarget: { to: 'floor' | 'building' } = { to: 'floor' }

export const useAppStore = create<AppState>((set, get) => ({
  project: defaultProject,
  viewMode: '3d',
  stage: 'hero',
  selectedFloor: null,
  hoveredFloor: null,
  selectedApartmentId: null,
  hoveredApartmentId: null,
  explode: false,
  timeOfDay: 'dusk',
  areaUnit: 'sqft',
  panel: 'none',
  enquiryPrefill: {},
  loading: { active: true, progress: 0, label: 'Preparing the building' },
  webgl: true,
  reducedMotion: typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  walkMode: 'free',
  interiorMode: '3d',
  walkthroughTarget: 'apartment',
  stationId: null,
  stationSeq: 0,
  roomId: null,
  guidedPlaying: false,
  showReference: false,
  showBuildingRef: false,
  camera: { mode: 'orbit', position: [0, 0, 0], target: [0, 0, 0] },
  cameraPreset: 'hero',
  cameraPresetSeq: 0,
  cameraToken: 0,
  fade: 0,
  joystick: { x: 0, y: 0 },
  bathFinish: 'terrazzo',
  emptyRoom: false,

  set: (p) => set(p),
  bumpCamera: () => {
    const t = get().cameraToken + 1
    set({ cameraToken: t })
    return t
  },

  exploreBuilding: () => set({ stage: 'building', selectedFloor: null, selectedApartmentId: null }),

  selectFloor: (i) => {
    const { project, stage } = get()
    if (i == null) {
      set({ selectedFloor: null, selectedApartmentId: null, stage: stage === 'floor' ? 'building' : stage })
      return
    }
    if (!project.floors[i]) return
    set({ selectedFloor: i, selectedApartmentId: null, stage: 'floor', panel: 'none' })
  },

  selectApartment: (id) => set({ selectedApartmentId: id }),

  enterApartment: () => {
    const { selectedApartmentId, project } = get()
    const apt = project.apartments.find((a) => a.id === selectedApartmentId)
    if (!apt || apt.status === 'sold') return
    set({ stage: 'entering', panel: 'none', walkthroughTarget: 'apartment', interiorMode: '3d', walkMode: 'free', emptyRoom: false })
  },

  enterParking: () => {
    set({
      stage: 'entering',
      selectedFloor: 0,
      selectedApartmentId: null,
      panel: 'none',
      walkthroughTarget: 'parking',
      interiorMode: '3d',
      walkMode: 'free',
      emptyRoom: false,
    })
  },

  exitInterior: (to) => {
    exitTarget.to = to
    set({ stage: 'exiting', stationId: null, roomId: null, guidedPlaying: false, emptyRoom: false })
  },

  backToBuilding: () => set({ stage: 'building', selectedFloor: null, selectedApartmentId: null, panel: 'none' }),

  openPanel: (p, prefill) => set({ panel: p, enquiryPrefill: prefill ?? get().enquiryPrefill }),
  closePanel: () => set({ panel: 'none' }),

  setWalkMode: (m) => set({ walkMode: m, guidedPlaying: false }),
  setCameraPreset: (preset) => set({ cameraPreset: preset, cameraPresetSeq: get().cameraPresetSeq + 1, stage: 'building', selectedFloor: null, selectedApartmentId: null }),

  goStation: (id) => {
    const { selectedApartmentId, project, walkthroughTarget } = get()
    const layout = walkthroughTarget === 'parking'
      ? podiumParkingLayout
      : (() => {
          const apt = project.apartments.find((a) => a.id === selectedApartmentId)
          const type = apt && project.apartmentTypes.find((t) => t.id === apt.typeId)
          return type ? getInterior(type.interiorId) : null
        })()
    if (!layout) return
    const st = layout.stations.find((s) => s.id === id)
    if (st) set({ stationId: id, stationSeq: get().stationSeq + 1, roomId: st.roomId })
  },

  stepStation: (d) => {
    const { selectedApartmentId, project, stationId, walkthroughTarget } = get()
    const layout = walkthroughTarget === 'parking'
      ? podiumParkingLayout
      : (() => {
          const apt = project.apartments.find((a) => a.id === selectedApartmentId)
          const type = apt && project.apartmentTypes.find((t) => t.id === apt.typeId)
          return type ? getInterior(type.interiorId) : null
        })()
    if (!layout) return
    const stations = layout.stations
    const idx = stations.findIndex((s) => s.id === stationId)
    const next = stations[(idx + d + stations.length) % stations.length]
    set({ stationId: next.id, stationSeq: get().stationSeq + 1, roomId: next.roomId })
  },
}))

// -------- selectors / helpers
export const selectApartmentObj = (s: AppState) => s.project.apartments.find((a) => a.id === s.selectedApartmentId) ?? null
export const selectTypeObj = (s: AppState) => {
  const a = selectApartmentObj(s)
  return a ? s.project.apartmentTypes.find((t) => t.id === a.typeId) ?? null : null
}
