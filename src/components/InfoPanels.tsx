import { useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { Badge } from './Badge'
import EnquiryPanel from './EnquiryPanel'

function Shell({ title, eyebrow, children, wide }: { title: string; eyebrow: string; children: React.ReactNode; wide?: boolean }) {
  const close = useAppStore((s) => s.closePanel)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [close])
  return (
    <div className="absolute inset-0 z-40 flex justify-end bg-black/45" onClick={close}>
      <section role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className={`panel scroll-thin h-full w-full overflow-y-auto p-6 md:p-9 ${wide ? 'md:w-[34rem]' : 'md:w-[30rem]'}`}>
        <div className="flex items-start justify-between">
          <div><div className="eyebrow">{eyebrow}</div><h2 className="serif mt-1 text-4xl">{title}</h2></div>
          <button className="btn !px-3 !py-1.5" onClick={close} aria-label="Close">✕</button>
        </div>
        <div className="mt-6">{children}</div>
      </section>
    </div>
  )
}

export default function Panels() {
  const panel = useAppStore((s) => s.panel)
  const p = useAppStore((s) => s.project)
  if (panel === 'none') return null

  if (panel === 'enquiry') return <Shell title="Enquire" eyebrow={p.project.name} wide><EnquiryPanel /></Shell>

  if (panel === 'amenities') return (
    <Shell title="Amenities" eyebrow="Life beyond the door">
      <ul className="grid gap-px bg-white/10">
        {p.amenities.map((a) => (
          <li key={a.id} className="bg-[#1b1714] p-4">
            <div className="flex items-baseline justify-between"><b className="serif text-xl">{a.name}</b><span className="eyebrow">{a.level}</span></div>
            <p className="mt-1 text-sm text-white/65">{a.blurb}</p>
          </li>
        ))}
      </ul>
      <div className="mt-4"><Badge prov={p.project.provenance} label="Sample amenities list" /></div>
    </Shell>
  )

  if (panel === 'location') {
    const a = p.project.address
    return (
      <Shell title="Location" eyebrow={`${a.locality}, ${a.city}`}>
        <div className="flex flex-wrap items-center gap-2 text-sm"><span>{a.line1}, {a.locality}, {a.city}, {a.state} {a.pin}</span><Badge prov={p.location.provenance} label="Sample address" /></div>
        {p.location.mapEmbedUrl ? (
          <iframe title="Project location map" src={p.location.mapEmbedUrl} className="mt-4 h-64 w-full border border-white/10" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        ) : (
          <div className="mt-4 flex h-40 items-center justify-center border border-dashed border-white/20 p-4 text-center text-xs text-white/50">No map configured. Set <code className="mx-1">location.mapEmbedUrl</code> in the project config to show a live map.</div>
        )}
        <div className="eyebrow mt-6">Nearby (sample distances)</div>
        <ul className="mt-2 divide-y divide-white/10 text-sm">
          {p.location.nearby.map((n) => (
            <li key={n.name} className="flex justify-between py-2"><span>{n.name} <span className="text-white/40">· {n.category}</span></span><span className="tabular-nums">{n.distanceKm} km</span></li>
          ))}
        </ul>
      </Shell>
    )
  }

  return (
    <Shell title="Specifications" eyebrow="Project at a glance">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
        <Fact k="Residential floors" v={String(p.building.residentialFloors)} />
        <Fact k="Podium" v="Ground level, retail frontage" />
        <Fact k="Apartments" v={`${p.apartments.length} homes · 4 per floor`} />
        <Fact k="Configurations" v={[...new Set(p.apartmentTypes.map((t) => `${t.bhk} BHK`))].join(', ')} />
        <Fact k="Possession" v={p.project.possession} />
        <Fact k="Builder" v={p.project.builder.name} />
      </dl>
      <div className="mt-6 border border-white/10 p-4 text-sm">
        <div className="eyebrow">RERA</div>
        <div className="mt-1 flex flex-wrap items-center gap-2"><span className="tabular-nums">{p.project.rera.number}</span><Badge prov={p.project.rera.provenance} label="Sample — not a real registration" /></div>
        <div className="mt-1 text-xs text-white/50">{p.project.rera.authority}</div>
      </div>
      <div className="eyebrow mt-6">Areas</div>
      <p className="mt-1 text-sm text-white/65">Carpet area (usable floor area inside the walls) is shown per apartment and is never mixed with built-up area. Values are provisional, computed from the reconstructed layouts, until approved drawings are supplied. Built-up area is shown as “Not available”.</p>
    </Shell>
  )
}

const Fact = ({ k, v }: { k: string; v: string }) => (
  <div><dt className="text-[0.68rem] uppercase tracking-widest text-white/45">{k}</dt><dd className="mt-0.5">{v}</dd></div>
)
