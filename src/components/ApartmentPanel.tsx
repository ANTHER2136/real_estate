import { useMemo } from 'react'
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
  const st = useAppStore.getState
  const layout = useMemo(() => (type ? getInterior(type.interiorId) : null), [type])
  if (stage !== 'floor' || floorIdx == null) return null
  const floor = project.floors[floorIdx]
  const apts = project.apartments.filter((a) => a.floor === floorIdx)
  const thumb = type?.referenceAssetIds.map((id) => assetById(id)).find((a) => a && a.category === 'floor-plan')

  return (
    <aside className="panel scroll-thin absolute bottom-0 left-0 right-0 z-20 max-h-[58vh] overflow-y-auto p-5 md:bottom-6 md:left-6 md:right-auto md:top-20 md:max-h-none md:w-[23rem]">
      <div className="eyebrow">{floor.kind === 'residential' ? 'Residential floor' : 'Level'}</div>
      <h2 className="serif text-3xl">{floor.kind === 'residential' ? ordinalFloor(floor.index) : floor.label}</h2>
      <p className="mt-2 text-sm text-white/65">{floor.blurb}</p>

      {apts.length > 0 && (
        <>
          <div className="eyebrow mt-5">Apartments</div>
          <ul className="mt-2 grid gap-2">
            {apts.map((a) => {
              const t = project.apartmentTypes.find((x) => x.id === a.typeId)!
              const c = a.carpetSqm ?? computeCarpetSqm(getInterior(t.interiorId))
              return (
                <li key={a.id}>
                  <button
                    onClick={() => st().selectApartment(a.id)}
                    onMouseEnter={() => st().set({ hoveredApartmentId: a.id })}
                    onMouseLeave={() => st().set({ hoveredApartmentId: null })}
                    className={`flex w-full items-center justify-between border px-3 py-2.5 text-left text-sm transition-colors ${apt?.id === a.id ? 'border-[var(--color-bronze)] bg-white/10' : hov === a.id ? 'border-white/30' : 'border-white/10'}`}
                  >
                    <span><b>{a.number}</b> <span className="text-white/60">· {t.bhk} BHK · {formatArea(c, unit)}</span></span>
                    <span className="flex items-center gap-1.5 text-xs text-white/70"><i className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[a.status] }} />{statusLabel[a.status]}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {apt && type && layout && (
        <div className="mt-5 border-t border-white/10 pt-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="eyebrow">Apartment {apt.number}</div>
              <h3 className="serif text-2xl">{type.name}</h3>
            </div>
            <Badge prov={apt.provenance} label="Sample pricing" />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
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
          <div className="sticky bottom-[-1.25rem] -mx-5 mt-4 grid gap-2 bg-[#181411] px-5 pb-5 pt-3">
            <button className="btn btn-primary" disabled={apt.status === 'sold'} onClick={() => st().enterApartment()}>
              {apt.status === 'sold' ? 'Sold — not available to view' : 'Explore this apartment'}
            </button>
            <button className="btn" onClick={() => st().openPanel('enquiry', { apartmentId: apt.id, floor: apt.floor, intent: 'enquiry' })}>Enquire about {apt.number}</button>
          </div>
        </div>
      )}
      {!apt && apts.length > 0 && <p className="mt-4 text-xs text-white/50">Select an apartment here or in the 3D plan.</p>}
    </aside>
  )
}

function Row({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div>
      <dt className="text-[0.68rem] uppercase tracking-widest text-white/45">{k}{note && <span className="ml-1 normal-case tracking-normal text-[var(--color-warn)]">({note})</span>}</dt>
      <dd>{v}</dd>
    </div>
  )
}
