import { assetById } from '@/data/asset-manifest'
import { openBrochure } from '@/lib/brochure'
import { ordinalFloor } from '@/lib/format'
import { useAppStore, type CameraPreset } from '@/store/useAppStore'

const CAM_VIEWS: { id: CameraPreset; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'aerial', label: 'Aerial' },
  { id: 'street', label: 'Street' },
  { id: 'crown', label: 'Crown' },
  { id: 'rear', label: 'Rear' },
]

/** Top bar + floor selector + camera view switcher shown while exploring the 3D exterior. */
export default function BuildingHud() {
  const stage = useAppStore((s) => s.stage)
  const project = useAppStore((s) => s.project)
  const sel = useAppStore((s) => s.selectedFloor)
  const hov = useAppStore((s) => s.hoveredFloor)
  const explode = useAppStore((s) => s.explode)
  const tod = useAppStore((s) => s.timeOfDay)
  const unit = useAppStore((s) => s.areaUnit)
  const showRef = useAppStore((s) => s.showBuildingRef)
  const preset = useAppStore((s) => s.cameraPreset)
  const s = useAppStore.getState
  if (stage !== 'building' && stage !== 'floor') return null
  const res = project.floors.filter((f) => f.kind !== 'ground').reverse()
  const label = (i: number | null) => (i == null ? null : project.floors[i])
  const cur = label(sel ?? hov)
  const facadeRef = assetById(tod === 'day' ? 'ddsr-heights-day' : project.building.facadeReferenceId) ?? assetById(project.building.facadeReferenceId)

  return (
    <>
      <div className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between gap-3 p-4 md:p-6">
        <button className="serif text-2xl" onClick={() => s().set({ stage: 'hero', selectedFloor: null, selectedApartmentId: null })}>{project.project.name}</button>
        <nav className="flex flex-wrap items-center justify-end gap-2 text-xs">
          <button className="btn !px-3 !py-2" onClick={() => s().set({ viewMode: 'cinema' })}>Photorealistic</button>
          <button className="btn !px-3 !py-2" onClick={() => s().openPanel('gallery')}>Gallery</button>
          <button className="btn !px-3 !py-2" onClick={() => s().openPanel('specs')}>Specifications</button>
          <button className="btn !px-3 !py-2" onClick={() => s().openPanel('amenities')}>Amenities</button>
          <button className="btn !px-3 !py-2" onClick={() => s().openPanel('location')}>Location</button>
          <button className="btn !px-3 !py-2" onClick={() => openBrochure(project, unit)}>Brochure</button>
          <button className="btn btn-primary !px-3 !py-2" onClick={() => s().openPanel('enquiry', { intent: 'enquiry' })}>Enquire</button>
        </nav>
      </div>

      <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2 text-xs md:bottom-6 md:left-6">
        {stage === 'building' && (
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Camera views">
            <span className="mr-1.5 text-[0.62rem] uppercase tracking-[0.2em] text-white/55">Camera</span>
            {CAM_VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => s().setCameraPreset(v.id)}
                className={`border px-2.5 py-1 text-[0.68rem] uppercase tracking-wider backdrop-blur-md transition-colors ${
                  preset === v.id
                    ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]'
                    : 'border-white/15 bg-black/50 text-white/80 hover:border-white/40'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="btn !bg-black/50 !px-3 !py-2 backdrop-blur-md" onClick={() => s().set({ explode: !explode })} aria-pressed={explode}>{explode ? 'Close exploded view' : 'Exploded view'}</button>
          <button className="btn !bg-black/50 !px-3 !py-2 backdrop-blur-md" onClick={() => s().set({ timeOfDay: tod === 'dusk' ? 'day' : 'dusk' })}>{tod === 'dusk' ? 'Switch to day' : 'Switch to dusk'}</button>
          <button className="btn !bg-black/50 !px-3 !py-2 backdrop-blur-md" onClick={() => s().set({ areaUnit: unit === 'sqft' ? 'sqm' : 'sqft' })}>{unit === 'sqft' ? 'sq ft' : 'sq m'}</button>
          {facadeRef && (
            <button className="btn !bg-black/50 !px-3 !py-2 backdrop-blur-md" onClick={() => s().set({ showBuildingRef: !showRef })} aria-pressed={showRef}>
              {showRef ? 'Hide render' : 'Compare render'}
            </button>
          )}
          {stage === 'floor' && <button className="btn !bg-black/50 !px-3 !py-2 backdrop-blur-md" onClick={() => s().backToBuilding()}>← Whole building</button>}
        </div>
      </div>

      {showRef && facadeRef && stage === 'building' && (
        <figure className="panel absolute bottom-20 left-4 z-20 w-64 p-2 md:bottom-20 md:left-6 md:w-80">
          <img src={facadeRef.optimised} alt={facadeRef.title} className="max-h-72 w-full object-cover" />
          <figcaption className="px-1 pt-1.5 text-[0.68rem] text-white/60">
            {facadeRef.title}. Interactive 3D elevation modeled from this render.
          </figcaption>
        </figure>
      )}

      {cur && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2 text-center">
          <div className="eyebrow">{cur.kind === 'residential' ? 'Residential floor' : cur.label}</div>
          <div className="serif text-3xl">{cur.kind === 'residential' ? ordinalFloor(cur.index) : cur.label}</div>
        </div>
      )}

      {/* floor selector: vertical rail on desktop, scrolling strip on mobile */}
      <div role="listbox" aria-label="Select a floor" className="scroll-thin absolute z-20 flex max-md:bottom-16 max-md:left-0 max-md:right-0 max-md:flex-row max-md:overflow-x-auto max-md:px-4 md:right-5 md:top-1/2 md:max-h-[70vh] md:-translate-y-1/2 md:flex-col md:overflow-y-auto">
        {[...res, project.floors[0]].map((f) => (
          <button
            key={f.index}
            role="option"
            aria-selected={sel === f.index}
            onMouseEnter={() => s().set({ hoveredFloor: f.index })}
            onMouseLeave={() => s().set({ hoveredFloor: null })}
            onClick={() => s().selectFloor(f.index)}
            className={`shrink-0 border px-3 py-1.5 text-xs tabular-nums transition-colors md:w-20 md:text-center ${sel === f.index ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] text-[#1b1510]' : 'border-white/10 bg-black/40 hover:border-[var(--color-bronze-soft)]'}`}
          >
            {f.kind === 'ground' ? 'Podium' : f.kind === 'terrace' ? 'Terrace' : f.index}
          </button>
        ))}
      </div>
    </>
  )
}
