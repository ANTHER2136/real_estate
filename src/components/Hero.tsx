import { useAppStore } from '@/store/useAppStore'
import { Badge } from './Badge'

export default function Hero() {
  const stage = useAppStore((s) => s.stage)
  const p = useAppStore((s) => s.project)
  const explore = useAppStore((s) => s.exploreBuilding)
  const open = useAppStore((s) => s.openPanel)
  if (stage !== 'hero') return null
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between bg-gradient-to-t from-black/65 via-transparent to-black/35 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:p-6 md:p-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="eyebrow">{p.project.builder.name}</div>
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            className="btn !bg-black/50 !px-3 !py-1.5 !text-[0.66rem] backdrop-blur-md"
            onClick={() => useAppStore.getState().set({ viewMode: 'cinema' })}
          >
            Photorealistic View
          </button>
          <span className="hidden sm:inline-flex">
            <Badge prov={p.project.provenance} label="Sample project data" />
          </span>
        </div>
      </div>
      <div className="rise max-w-2xl">
        <div className="eyebrow mb-2.5 sm:mb-4">{p.project.address.locality}, {p.project.address.city}</div>
        <h1 className="serif text-5xl leading-[0.95] sm:text-6xl md:text-8xl">{p.project.name}</h1>
        <p className="serif mt-3 text-xl italic text-[var(--color-bronze-soft)] sm:mt-5 sm:text-2xl md:text-3xl">{p.project.tagline}</p>
        <p className="mt-3 max-w-md text-xs leading-relaxed text-white/75 sm:mt-5 sm:text-sm">
          Walk through the tower floor by floor, open a home and explore it room by room in 3D.
        </p>
        <div className="pointer-events-auto mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:gap-3">
          <button className="btn btn-primary col-span-2 !px-4 !py-3 sm:!px-5 sm:!py-3" onClick={explore}>Explore the building</button>
          <button className="btn !bg-black/45 !px-3 !py-2.5 backdrop-blur-md sm:!px-5 sm:!py-3" onClick={() => open('gallery')}>View renders</button>
          <button className="btn !bg-black/45 !px-3 !py-2.5 backdrop-blur-md sm:!px-5 sm:!py-3" onClick={() => open('enquiry', { intent: 'visit' })}>Book a visit</button>
        </div>
      </div>
    </div>
  )
}
