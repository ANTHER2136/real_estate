import { useState } from 'react'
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
  const [menuOpen, setMenuOpen] = useState(false)
  const s = useAppStore.getState

  if (stage !== 'building' && stage !== 'floor') return null
  const res = project.floors.filter((f) => f.kind !== 'ground').reverse()
  const label = (i: number | null) => (i == null ? null : project.floors[i])
  const cur = label(sel ?? hov)
  const facadeRef = assetById(tod === 'day' ? 'ddsr-heights-day' : project.building.facadeReferenceId) ?? assetById(project.building.facadeReferenceId)

  return (
    <>
      {/* ─── TOP HEADER (Desktop: full nav · Mobile: brand + Enquire + Menu dropdown so nothing overlaps!) ─── */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 z-30 flex items-center justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 md:p-6">
        <button
          className="serif pointer-events-auto shrink-0 text-xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] md:text-2xl"
          onClick={() => { setMenuOpen(false); s().set({ stage: 'hero', selectedFloor: null, selectedApartmentId: null }) }}
        >
          {project.project.name}
        </button>

        {/* Desktop full navigation */}
        <nav className="pointer-events-auto hidden flex-wrap items-center justify-end gap-2 text-xs md:flex">
          <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => s().set({ viewMode: 'cinema' })}>Photorealistic</button>
          <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => s().openPanel('gallery')}>Gallery</button>
          <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => s().openPanel('specs')}>Specifications</button>
          <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => s().openPanel('amenities')}>Amenities</button>
          <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => s().openPanel('location')}>Location</button>
          <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => openBrochure(project, unit)}>Brochure</button>
          <button className="btn btn-primary !px-3 !py-2" onClick={() => s().openPanel('enquiry', { intent: 'enquiry' })}>Enquire</button>
        </nav>

        {/* Mobile compact actions + collapsible menu */}
        <div className="pointer-events-auto flex items-center gap-1.5 md:hidden">
          {stage === 'floor' && (
            <button
              className="btn !bg-black/65 !px-2.5 !py-1.5 !text-[0.65rem] backdrop-blur-md"
              onClick={() => { setMenuOpen(false); s().backToBuilding() }}
            >
              ← Tower
            </button>
          )}
          <button
            className="btn btn-primary !px-2.5 !py-1.5 !text-[0.65rem]"
            onClick={() => { setMenuOpen(false); s().openPanel('enquiry', { intent: 'enquiry' }) }}
          >
            Enquire
          </button>
          <button
            className="btn !bg-black/65 !px-2.5 !py-1.5 !text-[0.68rem] backdrop-blur-md"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? '✕' : '☰ Menu'}
          </button>
        </div>
      </div>

      {/* Mobile collapsible navigation drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/35 md:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <nav
            onClick={(e) => e.stopPropagation()}
            className="panel absolute right-3 top-14 grid w-52 gap-1.5 p-3 text-xs"
          >
            <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); s().enterParking() }}>Parking Walkthrough</button>
            <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); s().set({ viewMode: 'cinema' }) }}>Photorealistic View</button>
            <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); s().openPanel('gallery') }}>Render Gallery</button>
            <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); s().openPanel('specs') }}>Specifications</button>
            <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); s().openPanel('amenities') }}>Amenities</button>
            <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); s().openPanel('location') }}>Location & Map</button>
            <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); openBrochure(project, unit) }}>Download Brochure</button>
          </nav>
        </div>
      )}

      {/* ─── CENTER FLOOR LABEL (hidden on mobile during floor view because ApartmentPanel displays it) ─── */}
      {cur && (
        <div className={`pointer-events-none absolute left-1/2 top-14 z-20 -translate-x-1/2 text-center md:top-20 ${stage === 'floor' ? 'hidden md:block' : ''}`}>
          <div className="eyebrow">{cur.kind === 'residential' ? 'Residential floor' : cur.label}</div>
          <div className="serif text-2xl drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)] md:text-3xl">
            {cur.kind === 'residential' ? ordinalFloor(cur.index) : cur.label}
          </div>
        </div>
      )}

      {/* ─── DESKTOP BOTTOM-LEFT CONTROLS (unchanged luxury desktop layout) ─── */}
      <div className="absolute bottom-6 left-6 z-20 hidden flex-col gap-2 text-xs md:flex">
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
          <button className="btn !bg-black/50 !px-3 !py-2 backdrop-blur-md" onClick={() => s().enterParking()}>Parking tour</button>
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

      {/* ─── MOBILE UNIFIED BOTTOM DOCK (building stage only; zero overlap with floor selector or ApartmentPanel!) ─── */}
      {stage === 'building' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4 md:hidden">
          {/* Row 1: Horizontal Floor Selector */}
          <div role="listbox" aria-label="Select a floor" className="no-scrollbar pointer-events-auto flex items-center gap-1 overflow-x-auto">
            <span className="shrink-0 pr-1 text-[0.58rem] uppercase tracking-[0.18em] text-white/55">Floor</span>
            {[...res, project.floors[0]].map((f) => (
              <button
                key={f.index}
                role="option"
                aria-selected={sel === f.index}
                onClick={() => s().selectFloor(f.index)}
                className={`shrink-0 border px-2.5 py-1.5 text-[0.7rem] tabular-nums backdrop-blur-md transition-colors ${
                  sel === f.index
                    ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]'
                    : 'border-white/15 bg-black/55 text-white/85'
                }`}
              >
                {f.kind === 'ground' ? 'Podium' : f.kind === 'terrace' ? 'Terrace' : f.index}
              </button>
            ))}
          </div>

          {/* Row 2: Horizontal Camera Presets */}
          <div className="no-scrollbar pointer-events-auto flex items-center gap-1 overflow-x-auto" role="group" aria-label="Camera views">
            <span className="shrink-0 pr-1 text-[0.58rem] uppercase tracking-[0.18em] text-white/55">Cam</span>
            {CAM_VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => s().setCameraPreset(v.id)}
                className={`shrink-0 border px-2.5 py-1 text-[0.65rem] uppercase tracking-wider backdrop-blur-md ${
                  preset === v.id
                    ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]'
                    : 'border-white/15 bg-black/55 text-white/80'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          {/* Row 3: Action tools */}
          <div className="no-scrollbar pointer-events-auto flex items-center gap-1.5 overflow-x-auto">
            <button className="btn shrink-0 !bg-black/60 !px-2.5 !py-1.5 !text-[0.64rem] backdrop-blur-md" onClick={() => s().enterParking()}>
              Parking Tour
            </button>
            <button className="btn shrink-0 !bg-black/60 !px-2.5 !py-1.5 !text-[0.64rem] backdrop-blur-md" onClick={() => s().set({ explode: !explode })} aria-pressed={explode}>
              {explode ? 'Close Exploded' : 'Exploded'}
            </button>
            <button className="btn shrink-0 !bg-black/60 !px-2.5 !py-1.5 !text-[0.64rem] backdrop-blur-md" onClick={() => s().set({ timeOfDay: tod === 'dusk' ? 'day' : 'dusk' })}>
              {tod === 'dusk' ? 'Day' : 'Dusk'}
            </button>
            <button className="btn shrink-0 !bg-black/60 !px-2.5 !py-1.5 !text-[0.64rem] backdrop-blur-md" onClick={() => s().set({ areaUnit: unit === 'sqft' ? 'sqm' : 'sqft' })}>
              {unit === 'sqft' ? 'sq ft' : 'sq m'}
            </button>
            {facadeRef && (
              <button className="btn shrink-0 !bg-black/60 !px-2.5 !py-1.5 !text-[0.64rem] backdrop-blur-md" onClick={() => s().set({ showBuildingRef: !showRef })} aria-pressed={showRef}>
                {showRef ? 'Hide Render' : 'Compare'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ─── COMPARE RENDER PREVIEW CARD (top-left on mobile to clear the 3-row bottom dock, bottom-left on desktop) ─── */}
      {showRef && facadeRef && stage === 'building' && (
        <figure className="panel absolute left-3 top-16 z-20 w-48 p-2 sm:w-56 md:bottom-28 md:left-6 md:top-auto md:w-80">
          <div className="relative">
            <img src={facadeRef.optimised} alt={facadeRef.title} className="max-h-52 w-full object-cover md:max-h-72" />
            <button
              className="absolute right-1.5 top-1.5 bg-black/75 px-1.5 py-0.5 text-[0.65rem] text-white"
              onClick={() => s().set({ showBuildingRef: false })}
              aria-label="Close render preview"
            >
              ✕
            </button>
          </div>
          <figcaption className="px-1 pt-1.5 text-[0.64rem] text-white/60 md:text-[0.68rem]">
            {facadeRef.title}. Interactive 3D elevation modeled from this render.
          </figcaption>
        </figure>
      )}

      {/* ─── DESKTOP VERTICAL RIGHT FLOOR RAIL ─── */}
      <div role="listbox" aria-label="Select a floor" className="scroll-thin absolute right-5 top-1/2 z-20 hidden max-h-[70vh] -translate-y-1/2 flex-col overflow-y-auto md:flex">
        {[...res, project.floors[0]].map((f) => (
          <button
            key={f.index}
            role="option"
            aria-selected={sel === f.index}
            onMouseEnter={() => s().set({ hoveredFloor: f.index })}
            onMouseLeave={() => s().set({ hoveredFloor: null })}
            onClick={() => s().selectFloor(f.index)}
            className={`w-20 shrink-0 border px-3 py-1.5 text-center text-xs tabular-nums transition-colors ${sel === f.index ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] text-[#1b1510]' : 'border-white/10 bg-black/40 hover:border-[var(--color-bronze-soft)]'}`}
          >
            {f.kind === 'ground' ? 'Podium' : f.kind === 'terrace' ? 'Terrace' : f.index}
          </button>
        ))}
      </div>
    </>
  )
}
