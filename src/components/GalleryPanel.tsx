import { useEffect, useMemo, useState } from 'react'
import { assetManifest, type ManifestAsset } from '@/data/asset-manifest'
import { useAppStore } from '@/store/useAppStore'

type Filter = 'all' | 'exterior' | 'type-b' | 'type-a' | 'floor-plan' | 'amenity'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All Renders' },
  { id: 'exterior', label: 'Exterior' },
  { id: 'type-b', label: '1 BHK · Cream' },
  { id: 'type-a', label: '1 BHK · Grey' },
  { id: 'floor-plan', label: 'Floor Plans' },
  { id: 'amenity', label: 'Amenities' },
]

export default function GalleryPanel() {
  const close = useAppStore((s) => s.closePanel)
  const project = useAppStore((s) => s.project)
  const [filter, setFilter] = useState<Filter>('all')
  const [active, setActive] = useState<ManifestAsset | null>(null)

  const items = useMemo(() => {
    return assetManifest.filter((a) => {
      if (filter === 'all') return true
      if (filter === 'exterior') return a.category === 'exterior'
      if (filter === 'floor-plan') return a.category === 'floor-plan'
      if (filter === 'amenity') return a.category === 'amenity'
      if (filter === 'type-b') return a.typeId === 'type-b' && a.category !== 'floor-plan'
      if (filter === 'type-a') return a.typeId === 'type-a' && a.category !== 'floor-plan'
      return true
    })
  }, [filter])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (active) setActive(null)
        else close()
      } else if (active && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const idx = items.findIndex((x) => x.id === active.id)
        if (idx < 0) return
        const next = items[(idx + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length]
        setActive(next)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, close, items])

  const stepActive = (dir: 1 | -1) => {
    if (!active) return
    const idx = items.findIndex((x) => x.id === active.id)
    if (idx < 0) return
    setActive(items[(idx + dir + items.length) % items.length])
  }

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-0 backdrop-blur-sm sm:p-4 md:p-8" onClick={close}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Architectural Render Gallery"
        onClick={(e) => e.stopPropagation()}
        className="panel scroll-thin flex h-full w-full flex-col overflow-hidden sm:max-h-[90vh] sm:max-w-6xl"
      >
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:p-5 md:p-7">
          <div className="min-w-0 flex-1">
            <div className="eyebrow truncate">{project.project.name} · Visual Archive</div>
            <h2 className="serif mt-0.5 text-2xl sm:mt-1 sm:text-3xl md:text-4xl">Architectural &amp; Interior Renders</h2>
          </div>
          <button className="btn shrink-0 !px-3 !py-2" onClick={close} aria-label="Close gallery">✕</button>
          <div className="no-scrollbar flex w-full flex-nowrap gap-1.5 overflow-x-auto pt-1 sm:flex-wrap">
            {FILTERS.map((f) => {
              const count = assetManifest.filter((a) => {
                if (f.id === 'all') return true
                if (f.id === 'exterior' || f.id === 'floor-plan' || f.id === 'amenity') return a.category === f.id
                return a.typeId === f.id && a.category !== 'floor-plan'
              }).length
              return (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 border px-3 py-1.5 text-xs uppercase tracking-wider transition-colors ${filter === f.id ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]' : 'border-white/15 bg-black/30 hover:border-white/40'}`}
                >
                  {f.label} <span className="opacity-65">({count})</span>
                </button>
              )
            })}
          </div>
        </header>

        <div className="scroll-thin flex-1 overflow-y-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:p-5 md:p-7">
          {items.length === 0 ? (
            <div className="flex h-48 items-center justify-center border border-dashed border-white/20 text-sm text-white/55">
              No renders in this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setActive(a)}
                  className="group flex flex-col overflow-hidden border border-white/12 bg-[#1a1613] text-left transition-colors hover:border-[var(--color-bronze)]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/40">
                    <img
                      src={a.thumb}
                      alt={a.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute right-2 top-2 bg-black/70 px-2 py-0.5 text-[0.62rem] uppercase tracking-widest text-[var(--color-bronze-soft)]">
                      {a.category}
                    </span>
                  </div>
                  <div className="p-3.5">
                    <div className="serif text-lg leading-snug">{a.title}</div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/55">{a.description}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] md:p-10"
          onClick={(e) => { e.stopPropagation(); setActive(null) }}
        >
          <div className="relative flex max-h-full w-full max-w-5xl flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex w-full items-start justify-between gap-2 sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <div className="eyebrow truncate">{active.category} {active.typeId ? `· ${active.typeId.toUpperCase()}` : ''}</div>
                <h3 className="serif truncate text-xl sm:text-2xl">{active.title}</h3>
              </div>
              <div className="flex shrink-0 gap-1.5 sm:gap-2">
                <button className="btn min-h-[40px] min-w-[40px] !px-2.5 !py-1.5" onClick={() => stepActive(-1)} aria-label="Previous render">‹</button>
                <button className="btn min-h-[40px] min-w-[40px] !px-2.5 !py-1.5" onClick={() => stepActive(1)} aria-label="Next render">›</button>
                <button className="btn min-h-[40px] min-w-[40px] !px-2.5 !py-1.5" onClick={() => setActive(null)} aria-label="Close preview">✕</button>
              </div>
            </div>
            <img
              src={active.optimised}
              alt={active.title}
              className="max-h-[68vh] w-auto max-w-full border border-white/15 object-contain shadow-2xl sm:max-h-[72vh]"
            />
            <p className="mt-3 max-w-3xl text-center text-xs leading-relaxed text-white/70">{active.description}</p>
          </div>
        </div>
      )}
    </div>
  )
}
