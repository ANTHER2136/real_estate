import { useAppStore } from '@/store/useAppStore'
import { Badge } from './Badge'


export default function Hero() {
  const stage = useAppStore((s) => s.stage)
  const p = useAppStore((s) => s.project)
  const explore = useAppStore((s) => s.exploreBuilding)
  const open = useAppStore((s) => s.openPanel)
  if (stage !== 'hero') return null
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between bg-gradient-to-t from-black/55 via-transparent to-black/30 p-6 md:p-12">
      <div className="flex items-center justify-between">
        <div className="eyebrow">{p.project.builder.name}</div>
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button className="btn !bg-black/45 !px-3 !py-1.5 !text-[0.68rem]" onClick={() => useAppStore.getState().set({ viewMode: 'cinema' })}>
            Photorealistic View
          </button>
          <Badge prov={p.project.provenance} label="Sample project data" />
        </div>
      </div>
      <div className="rise max-w-2xl">
        <div className="eyebrow mb-4">{p.project.address.locality}, {p.project.address.city}</div>
        <h1 className="serif text-6xl leading-[0.95] md:text-8xl">{p.project.name}</h1>
        <p className="serif mt-5 text-2xl italic text-[var(--color-bronze-soft)] md:text-3xl">{p.project.tagline}</p>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-white/70">Walk through the tower floor by floor, open a home and explore it room by room in 3D.</p>
        <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={explore}>Explore the building</button>
          <button className="btn" onClick={() => open('gallery')}>View renders</button>
          <button className="btn" onClick={() => open('enquiry', { intent: 'visit' })}>Book a site visit</button>
        </div>
      </div>
    </div>
  )
}
