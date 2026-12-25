import { useEffect } from 'react'
import { assetById } from '@/data/asset-manifest'
import { useAppStore } from '@/store/useAppStore'
import { Badge } from './Badge'
import EnquiryPanel from './EnquiryPanel'
import GalleryPanel from './GalleryPanel'

function Shell({ title, eyebrow, children, wide }: { title: string; eyebrow: string; children: React.ReactNode; wide?: boolean }) {
  const close = useAppStore((s) => s.closePanel)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [close])
  return (
    <div className="absolute inset-0 z-40 flex justify-end bg-black/55 backdrop-blur-[2px]" onClick={close}>
      <section role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className={`panel scroll-thin flex h-full w-full flex-col overflow-hidden ${wide ? 'md:w-[34rem]' : 'md:w-[30rem]'}`}>
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 sm:pt-6 md:px-9 md:pt-8">
          <div className="min-w-0"><div className="eyebrow truncate">{eyebrow}</div><h2 className="serif mt-0.5 text-3xl sm:mt-1 sm:text-4xl">{title}</h2></div>
          <button className="btn shrink-0 !px-3 !py-2" onClick={close} aria-label="Close">✕</button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-6 md:px-9 md:pb-9 md:pt-6">{children}</div>
      </section>
    </div>
  )
}

export default function Panels() {
  const panel = useAppStore((s) => s.panel)
  const p = useAppStore((s) => s.project)
  const openPanel = useAppStore((s) => s.openPanel)
  if (panel === 'none') return null

  if (panel === 'gallery') return <GalleryPanel />
  if (panel === 'enquiry') return <Shell title="Enquire" eyebrow={p.project.name} wide><EnquiryPanel /></Shell>

  if (panel === 'amenities') return (
    <Shell title="Amenities" eyebrow="Life beyond the door" wide>
      <ul className="grid gap-3">
        {p.amenities.map((a) => {
          const asset = a.assetId ? assetById(a.assetId) : undefined
          return (
            <li key={a.id} className="overflow-hidden border border-white/10 bg-[#1b1714]">
              {asset && (
                <button
                  onClick={() => openPanel('gallery')}
                  className="block w-full overflow-hidden border-b border-white/10"
                  title="Open in render gallery"
                >
                  <img src={asset.optimised} alt={a.name} loading="lazy" className="aspect-[16/9] w-full object-cover transition-transform duration-500 hover:scale-105" />
                </button>
              )}
              <div className="p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <b className="serif text-xl"><span className="mr-2 text-[var(--color-bronze-soft)]">{a.glyph}</span>{a.name}</b>
                  <span className="eyebrow shrink-0">{a.level}</span>
                </div>
                <p className="mt-1 text-sm text-white/65">{a.blurb}</p>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="mt-4"><Badge prov={p.project.provenance} label="Sample amenities list" /></div>
    </Shell>
  )

  if (panel === 'location') {
    const a = p.project.address
    const mapsLink = `https://www.google.com/maps/search/?api=1&query=${p.location.lat},${p.location.lng}`
    return (
      <Shell title="Location" eyebrow={`${a.locality}, ${a.city}`}>
        <div className="flex flex-wrap items-center gap-2 text-sm"><span>{a.line1}, {a.locality}, {a.city}, {a.state} {a.pin}</span><Badge prov={p.location.provenance} label="Sample address" /></div>
        {p.location.mapEmbedUrl ? (
          <div className="mt-4">
            <iframe title="Project location map" src={p.location.mapEmbedUrl} className="h-64 w-full border border-white/15 bg-black/40" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <div className="mt-2 flex items-center justify-between text-xs text-white/55">
              <span>{p.location.lat.toFixed(4)}° N, {p.location.lng.toFixed(4)}° E</span>
              <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="text-[var(--color-bronze-soft)] underline underline-offset-4 hover:text-white">Open in Google Maps ↗</a>
            </div>
          </div>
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
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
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
