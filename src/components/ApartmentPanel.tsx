import { useMemo, useState } from 'react'
import { computeBalconySqm, computeCarpetSqm, getInterior } from '@/data/interiors'
import { assetById } from '@/data/asset-manifest'
import { formatArea, formatINR, ordinalFloor, statusLabel } from '@/lib/format'
import { selectApartmentObj, selectTypeObj, useAppStore } from '@/store/useAppStore'
import { STATUS_COLOR } from '@/three/floor/FloorPlan3D'
import { Badge } from './Badge'

/** Floor view: apartment list + selected apartment details with the Explore CTA. */
export default function ApartmentPanel() {
  const stage = useAppStore((s) => s.stage)
  const project = useAppStore((s) => s.project)
  const floorIdx = useAppStore((s) => s.selectedFloor)
  const apt = useAppStore(selectApartmentObj)
  const type = useAppStore(selectTypeObj)
  const unit = useAppStore((s) => s.areaUnit)
  const hov = useAppStore((s) => s.hoveredApartmentId)
  const [collapsed, setCollapsed] = useState(false)
  const st = useAppStore.getState
  const layout = useMemo(() => (type ? getInterior(type.interiorId) : null), [type])
  if (stage !== 'floor' || floorIdx == null) return null
  const floor = project.floors[floorIdx]
  const apts = project.apartments.filter((a) => a.floor === floorIdx)
  const thumb = type?.referenceAssetIds.map((id) => assetById(id)).find((a) => a && a.category === 'floor-plan')

  const stepFloor = (dir: 1 | -1) => {
    const next = Math.max(0, Math.min(project.floors.length - 1, floorIdx + dir))
    if (next !== floorIdx) st().selectFloor(next)
  }

  return (
    <aside
      className={`panel scroll-thin absolute bottom-0 left-0 right-0 z-20 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2.5 transition-all md:bottom-6 md:left-6 md:right-auto md:top-20 md:max-h-none md:w-[23rem] md:p-5 ${
        collapsed ? 'max-h-[4.9rem] overflow-hidden md:max-h-none md:overflow-y-auto' : 'max-h-[56vh]'
      }`}
    >
      {/* Mobile drag-pill visual cue */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? 'Expand panel' : 'Collapse panel'}
        className="mx-auto mb-2 block h-1 w-10 rounded-full bg-white/25 md:hidden"
      />
      {/* Mobile sheet header with prev/next floor & collapse toggle so 3D floor plan stays viewable */}
      <div className="mb-2 flex items-center justify-between gap-2 md:hidden">
        <div className="flex items-center gap-1.5">
          <button
            className="min-h-[32px] min-w-[32px] border border-white/15 bg-black/40 px-2 py-1 text-xs disabled:opacity-35"
            disabled={floorIdx <= 0}
            onClick={() => stepFloor(-1)}
            aria-label="Previous floor"
          >
            ‹
          </button>
          <span className="eyebrow">{floor.kind === 'residential' ? ordinalFloor(floor.index) : floor.label}</span>
          <button
            className="min-h-[32px] min-w-[32px] border border-white/15 bg-black/40 px-2 py-1 text-xs disabled:opacity-35"
            disabled={floorIdx >= project.floors.length - 1}
            onClick={() => stepFloor(1)}
            aria-label="Next floor"
          >
            ›
          </button>
        </div>
        <button
          className="min-h-[32px] border border-white/15 bg-black/40 px-2.5 py-1 text-[0.65rem] uppercase tracking-wider text-white/80"
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? (floor.kind === 'ground' ? 'Show parking ▲' : floor.kind === 'terrace' ? 'Details ▲' : 'Show units ▲') : 'Hide ▼'}
        </button>
      </div>

      <div className="hidden md:block">
        <div className="eyebrow">{floor.kind === 'residential' ? 'Residential floor' : 'Level'}</div>
        <h2 className="serif text-3xl">{floor.kind === 'residential' ? ordinalFloor(floor.index) : floor.label}</h2>
      </div>
      <p className="mt-1 text-xs text-white/65 md:mt-2 md:text-sm">{floor.blurb}</p>

      {floor.kind === 'ground' && (
        <div className="mt-4 border-t border-white/10 pt-4 md:mt-5 md:pt-5">
          <div className="eyebrow">Podium Parking & Access</div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs md:text-sm">
            <Row k="Covered stilt bays" v="16 Resident Cars" />
            <Row k="Visitor & surface" v="10 Covered Bays" />
            <Row k="EV charging" v="7 Fast-Charge Bays" />
            <Row k="Two-wheelers" v="Dedicated West Zone" />
            <Row k="Circulation" v="One-way Entry / Exit" />
            <Row k="Clearance & safety" v="2.4 m · Boom Gate" />
          </dl>
          <div className="mt-4 grid gap-2 text-xs text-white/65">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#3de08c]" />
              <span>EV-ready charging bays inside stilt &amp; rear court</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#3b82c4]" />
              <span>Priority accessible bays adjacent to lift lobby</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#d6a85c]" />
              <span>Separated residential lobby &amp; front commercial arcade</span>
            </div>
          </div>
          <div className="sticky bottom-0 -mx-4 mt-4 grid gap-2 bg-[#181411] px-4 pb-2 pt-3 md:static md:mx-0 md:bg-transparent md:p-0">
            <button className="btn btn-primary" onClick={() => st().enterParking()}>
              Explore parking walkthrough
            </button>
            <button className="btn" onClick={() => st().openPanel('enquiry', { floor: 0, intent: 'visit' })}>
              Book a site visit
            </button>
          </div>
        </div>
      )}

      {apts.length > 0 && (
        <>
          <div className="eyebrow mt-4 md:mt-5">Apartments</div>
          <ul className="mt-2 grid gap-1.5 md:gap-2">
            {apts.map((a) => {
              const t = project.apartmentTypes.find((x) => x.id === a.typeId)!
              const c = a.carpetSqm ?? computeCarpetSqm(getInterior(t.interiorId))
              return (
                <li key={a.id}>
                  <button
                    onClick={() => st().selectApartment(a.id)}
                    onMouseEnter={() => st().set({ hoveredApartmentId: a.id })}
                    onMouseLeave={() => st().set({ hoveredApartmentId: null })}
                    className={`flex w-full items-center justify-between border px-3 py-2 text-left text-xs transition-colors md:py-2.5 md:text-sm ${apt?.id === a.id ? 'border-[var(--color-bronze)] bg-white/10' : hov === a.id ? 'border-white/30' : 'border-white/10'}`}
                  >
                    <span><b>{a.number}</b> <span className="text-white/60">· {t.bhk} BHK · {formatArea(c, unit)}</span></span>
                    <span className="flex items-center gap-1.5 text-[0.7rem] text-white/70 md:text-xs"><i className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[a.status] }} />{statusLabel[a.status]}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {apt && type && layout && (
        <div className="mt-4 border-t border-white/10 pt-4 md:mt-5 md:pt-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="eyebrow">Apartment {apt.number}</div>
              <h3 className="serif text-2xl">{type.name}</h3>
            </div>
            <Badge prov={apt.provenance} label="Sample pricing" />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs md:text-sm">
            <Row k="Carpet area" v={formatArea(apt.carpetSqm ?? computeCarpetSqm(layout), unit)} note="provisional" />
            <Row k="Balcony" v={formatArea(computeBalconySqm(layout), unit)} note="provisional" />
            <Row k="Built-up area" v={apt.builtUpSqm != null ? formatArea(apt.builtUpSqm, unit) : 'Not available'} />
            <Row k="Facing" v={apt.facing} />
            <Row k="Bedrooms" v={String(type.bedrooms)} />
            <Row k="Bathrooms" v={String(type.bathrooms)} />
            <Row k="Price" v={formatINR(apt.priceInr)} />
            <Row k="Status" v={statusLabel[apt.status]} />
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-white/50">
            {type.fidelity === 'plan-only'
              ? 'This layout is modelled from the floor plan only; no interior renders were supplied, so finishes are indicative.'
              : 'Interior reconstructed from the supplied reference renders. Dimensions are provisional until approved drawings are supplied.'}
          </p>
          {thumb && <img src={thumb.optimised} alt={`${type.name} reference plan`} className="mt-3 w-full border border-white/10" loading="lazy" />}
          <div className="sticky bottom-0 -mx-4 mt-4 grid gap-2 bg-[#181411] px-4 pb-2 pt-3 md:bottom-[-1.25rem] md:-mx-5 md:px-5 md:pb-5">
            <button className="btn btn-primary" disabled={apt.status === 'sold'} onClick={() => st().enterApartment()}>
              {apt.status === 'sold' ? 'Sold — not available to view' : 'Explore this apartment'}
            </button>
            <button className="btn" onClick={() => st().openPanel('enquiry', { apartmentId: apt.id, floor: apt.floor, intent: 'enquiry' })}>Enquire about {apt.number}</button>
          </div>
        </div>
      )}
      {!apt && apts.length > 0 && <p className="mt-3 text-xs text-white/50 md:mt-4">Select an apartment here or in the 3D plan.</p>}
    </aside>
  )
}

function Row({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div>
      <dt className="text-[0.64rem] uppercase tracking-widest text-white/45 md:text-[0.68rem]">{k}{note && <span className="ml-1 normal-case tracking-normal text-[var(--color-warn)]">({note})</span>}</dt>
      <dd>{v}</dd>
    </div>
  )
}
