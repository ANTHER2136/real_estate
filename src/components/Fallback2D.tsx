import { useState } from 'react'
import { computeCarpetSqm, getInterior } from '@/data/interiors'
import { assetById } from '@/data/asset-manifest'
import { formatArea } from '@/lib/format'
import { useAppStore } from '@/store/useAppStore'

/** Shown when WebGL is unavailable or the 3D scene crashes: the project is still browsable and enquirable. */
export default function Fallback2D({ reason }: { reason: string }) {
  const p = useAppStore((s) => s.project)
  const unit = useAppStore((s) => s.areaUnit)
  const open = useAppStore((s) => s.openPanel)
  const [id, setId] = useState(p.apartmentTypes[0].id)
  const t = p.apartmentTypes.find((x) => x.id === id)!
  const plan = t.referenceAssetIds.map((a) => assetById(a)).find((a) => a?.category === 'floor-plan')
  const hero = assetById('ddsr-heights')
  return (
    <div className="scroll-thin absolute inset-0 z-30 overflow-y-auto bg-[#14110e] p-6 md:p-12">
      <div className="mx-auto max-w-4xl">
        <div className="chip badge-sample">3D view unavailable · {reason}</div>
        <h1 className="serif mt-4 text-5xl md:text-7xl">{p.project.name}</h1>
        <p className="serif mt-2 text-2xl italic text-[var(--color-bronze-soft)]">{p.project.tagline}</p>
        {hero && <img src={hero.optimised} alt={`${p.project.name} façade render`} className="mt-6 max-h-[60vh] border border-white/10" />}
        <h2 className="serif mt-10 text-3xl">Floor plans</h2>
        <div className="mt-3 flex gap-2">{p.apartmentTypes.map((x) => <button key={x.id} onClick={() => setId(x.id)} className={`border px-3 py-1.5 text-xs ${x.id === id ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] text-[#1b1510]' : 'border-white/20'}`}>{x.name}</button>)}</div>
        {plan && <img src={plan.optimised} alt={`${t.name} floor plan`} className="mt-4 w-full border border-white/10" />}
        <p className="mt-3 text-sm text-white/65">Carpet area (provisional): {formatArea(computeCarpetSqm(getInterior(t.interiorId)), unit)}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={() => open('enquiry', { intent: 'enquiry' })}>Enquire</button>
          <button className="btn" onClick={() => open('gallery')}>View all renders</button>
          <button className="btn" onClick={() => open('amenities')}>Amenities</button>
          <button className="btn" onClick={() => open('location')}>Location</button>
        </div>
      </div>
    </div>
  )
}
