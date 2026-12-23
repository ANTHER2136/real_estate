import { useAppStore } from '@/store/useAppStore'

export default function Loading() {
  const l = useAppStore((s) => s.loading)
  const name = useAppStore((s) => s.project.project.name)
  return (
    <div aria-hidden={!l.active} className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#14110e] transition-opacity duration-700 ${l.active ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
      <div className="serif text-4xl tracking-wide md:text-5xl">{name}</div>
      <div className="eyebrow mt-3">{l.label}</div>
      <div className="mt-8 h-px w-56 bg-white/10"><div className="h-px bg-[var(--color-bronze)] transition-all duration-500" style={{ width: `${Math.round(l.progress * 100)}%` }} /></div>
    </div>
  )
}
