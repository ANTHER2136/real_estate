import { useAppStore } from '@/store/useAppStore'
import { ordinalFloor } from '@/lib/format'

/** Top bar + floor selector shown while exploring the exterior. */
export default function BuildingHud() {
  const stage = useAppStore((s) => s.stage)
  const project = useAppStore((s) => s.project)
  const sel = useAppStore((s) => s.selectedFloor)
  const hov = useAppStore((s) => s.hoveredFloor)
  const explode = useAppStore((s) => s.explode)
  const tod = useAppStore((s) => s.timeOfDay)
  const unit = useAppStore((s) => s.areaUnit)
  const s = useAppStore.getState
  if (stage !== 'building' && stage !== 'floor') return null
  const res = project.floors.filter((f) => f.kind !== 'ground').reverse()
  const label = (i: number | null) => (i == null ? null : project.floors[i])
  const cur = label(sel ?? hov)
  return (
    <>
      <div className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between gap-3 p-4 md:p-6">
        <button className="serif text-2xl" onClick={() => s().set({ stage: 'hero', selectedFloor: null, selectedApartmentId: null })}>{project.project.name}</button>
        <nav className="flex flex-wrap items-center justify-end gap-2 text-xs">
          <button className="btn !px-3 !py-2" onClick={() => s().openPanel('specs')}>Specifications</button>
          <button className="btn !px-3 !py-2" onClick={() => s().openPanel('amenities')}>Amenities</button>
          <button className="btn !px-3 !py-2" onClick={() => s().openPanel('location')}>Location</button>
          <button className="btn btn-primary !px-3 !py-2" onClick={() => s().openPanel('enquiry', { intent: 'enquiry' })}>Enquire</button>
        </nav>
      </div>

      <div className="absolute bottom-4 left-4 z-20 flex flex-wrap gap-2 text-xs md:bottom-6 md:left-6">
        <button className="btn !px-3 !py-2" onClick={() => s().set({ explode: !explode })} aria-pressed={explode}>{explode ? 'Close exploded view' : 'Exploded view'}</button>
        <button className="btn !px-3 !py-2" onClick={() => s().set({ timeOfDay: tod === 'dusk' ? 'day' : 'dusk' })}>{tod === 'dusk' ? 'Switch to day' : 'Switch to dusk'}</button>
        <button className="btn !px-3 !py-2" onClick={() => s().set({ areaUnit: unit === 'sqft' ? 'sqm' : 'sqft' })}>{unit === 'sqft' ? 'sq ft' : 'sq m'}</button>
        {stage === 'floor' && <button className="btn !px-3 !py-2" onClick={() => s().backToBuilding()}>← Whole building</button>}
      </div>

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
            className={`shrink-0 border px-3 py-1.5 text-xs tabular-nums transition-colors md:w-16 md:text-center ${sel === f.index ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] text-[#1b1510]' : 'border-white/10 bg-black/40 hover:border-[var(--color-bronze-soft)]'}`}
          >
            {f.kind === 'ground' ? 'Podium' : f.kind === 'terrace' ? 'Terrace' : f.index}
          </button>
        ))}
      </div>
    </>
  )
}
