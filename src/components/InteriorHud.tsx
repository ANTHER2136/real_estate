import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { getInterior } from '@/data/interiors'
import { assetById } from '@/data/asset-manifest'
import { selectApartmentObj, selectTypeObj, useAppStore } from '@/store/useAppStore'
import { walk } from '@/three/camera/walkApi'

gsap.registerPlugin(ScrollTrigger)

export default function InteriorHud() {
  const stage = useAppStore((s) => s.stage)
  const apt = useAppStore(selectApartmentObj)
  const type = useAppStore(selectTypeObj)
  const mode = useAppStore((s) => s.walkMode)
  const interiorMode = useAppStore((s) => s.interiorMode)
  const stationId = useAppStore((s) => s.stationId)
  const playing = useAppStore((s) => s.guidedPlaying)
  const showRef = useAppStore((s) => s.showReference)
  const bath = useAppStore((s) => s.bathFinish)
  const reduced = useAppStore((s) => s.reducedMotion)
  const st = useAppStore.getState
  const layout = useMemo(() => (type ? getInterior(type.interiorId) : null), [type])
  const [help, setHelp] = useState(true)
  const scroller = useRef<HTMLDivElement>(null)

  // optional scroll-driven tour: a tall invisible track scrubs the walk along the stations
  useEffect(() => {
    if (mode !== 'scroll' || stage !== 'interior' || !scroller.current) return
    const el = scroller.current
    const trig = ScrollTrigger.create({
      scroller: el, trigger: el.firstElementChild as HTMLElement, start: 'top top', end: 'bottom bottom', scrub: reduced ? true : 0.6,
      onUpdate: (self) => walk.api?.setScrollProgress(self.progress),
    })
    walk.api?.stop()
    return () => trig.kill()
  }, [mode, stage, reduced])

  useEffect(() => { const t = setTimeout(() => setHelp(false), 9000); return () => clearTimeout(t) }, [])

  if (stage !== 'interior' || !apt || !type || !layout) return null
  const station = layout.stations.find((s) => s.id === stationId)
  const room = layout.rooms.find((r) => r.id === station?.roomId)
  const refAsset = room?.referenceAssetIds.map((id) => assetById(id)).find(Boolean)
  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  return (
    <>
      {mode === 'scroll' && (
        <div ref={scroller} className="scroll-thin absolute inset-0 z-10 overflow-y-scroll" aria-label="Scroll to walk through the apartment">
          <div style={{ height: `${layout.stations.length * 90}vh` }} />
        </div>
      )}

      <div className="pointer-events-none absolute left-0 right-0 top-0 z-20 flex items-start justify-between gap-3 p-4 md:p-6">
        <div className="panel pointer-events-auto px-4 py-3">
          <div className="eyebrow">Apartment {apt.number} · {type.name}</div>
          <div className="serif text-2xl">{room?.name ?? 'Entrance'}</div>
          {station && <p className="mt-1 max-w-xs text-xs text-white/65">{station.caption}</p>}
        </div>
        <div className="pointer-events-auto flex flex-wrap justify-end gap-2 text-xs">
          <button
            className="btn !bg-[#14110e]/80 !px-3 !py-2 backdrop-blur-md"
            onClick={() => st().set({ interiorMode: interiorMode === 'pano' ? '3d' : 'pano' })}
          >
            {interiorMode === 'pano' ? '3D Free Walk (WASD)' : '360° Photorealistic'}
          </button>
          <button className="btn !bg-[#14110e]/80 !px-3 !py-2 backdrop-blur-md" onClick={() => st().exitInterior('floor')}>← Back to floor</button>
          <button className="btn !bg-[#14110e]/80 !px-3 !py-2 backdrop-blur-md" onClick={() => st().exitInterior('building')}>Building</button>
          <button className="btn btn-primary !px-3 !py-2" onClick={() => st().openPanel('enquiry', { apartmentId: apt.id, floor: apt.floor, intent: 'enquiry' })}>Enquire</button>
        </div>
      </div>

      {help && mode !== 'scroll' && (
        <div className="pointer-events-none absolute left-1/2 top-28 z-20 -translate-x-1/2 bg-black/55 px-4 py-2 text-xs tracking-wide text-white/85">
          {interiorMode === 'pano'
            ? 'Drag 360° to look around · Scroll to zoom · Click room hotspots to walk inside'
            : coarse ? 'Drag to look · use the stick to walk' : 'Drag to look · W A S D or arrow keys to walk · Shift to hurry'}
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 z-20 flex flex-col items-center gap-3 p-4 md:p-6">
        {mode === 'guided' && (
          <div className="panel pointer-events-auto flex items-center gap-1 px-2 py-1.5 text-xs">
            <button className="btn !border-0 !px-3 !py-2" aria-label="Previous room" onClick={() => st().stepStation(-1)}>‹</button>
            <button className="btn !border-0 !px-3 !py-2" onClick={() => st().set({ guidedPlaying: !playing })}>{playing ? 'Pause tour' : 'Play tour'}</button>
            <button className="btn !border-0 !px-3 !py-2" aria-label="Next room" onClick={() => st().stepStation(1)}>›</button>
          </div>
        )}
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 text-xs">
          {layout.stations.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                if (mode === 'scroll') st().set({ walkMode: 'guided' })
                st().goStation(s.id)
              }}
              className={`border px-2.5 py-1.5 ${s.id === stationId ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] text-[#1b1510]' : 'border-white/15 bg-black/45'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 text-xs">
          {(['guided', 'free', 'scroll'] as const).map((m) => (
            <button key={m} onClick={() => st().setWalkMode(m)} className={`border px-3 py-1.5 capitalize ${mode === m ? 'border-white/60 bg-white/15' : 'border-white/15 bg-black/45'}`}>{m === 'scroll' ? 'Scroll tour' : m === 'free' ? 'Free explore' : 'Guided'}</button>
          ))}
          {refAsset && <button className="border border-white/15 bg-black/45 px-3 py-1.5" onClick={() => st().set({ showReference: !showRef })}>{showRef ? 'Hide reference' : 'Compare with reference'}</button>}
          {room?.kind === 'bathroom' && assetById('bath-2') && (
            <button className="border border-white/15 bg-black/45 px-3 py-1.5" onClick={() => st().set({ bathFinish: bath === 'terrazzo' ? 'white' : 'terrazzo' })}>Finish: {bath === 'terrazzo' ? 'Terrazzo' : 'White tile'}</button>
          )}
        </div>
      </div>

      {showRef && refAsset && (
        <figure className="panel absolute bottom-40 right-4 z-20 w-72 p-2 md:right-6 md:w-96">
          <img src={refAsset.optimised} alt={`Reference render of the ${room?.name}`} className="w-full" />
          <figcaption className="px-1 pt-1.5 text-[0.68rem] text-white/55">Supplied reference render · {room?.name}. The 3D room is rebuilt from this image, not pasted from it.</figcaption>
        </figure>
      )}

      {coarse && mode !== 'scroll' && <Joystick />}
    </>
  )
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const upd = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect()
    const R = r.width / 2
    let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R)
    const l = Math.hypot(dx, dy)
    if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R }
    setKnob({ x: dx, y: dy })
    useAppStore.getState().set({ joystick: { x: dx / R, y: -dy / R } })
  }
  const end = () => { setKnob({ x: 0, y: 0 }); useAppStore.getState().set({ joystick: { x: 0, y: 0 } }) }
  return (
    <div ref={base} className="absolute bottom-28 left-5 z-30 h-28 w-28 touch-none rounded-full border border-white/25 bg-black/35"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); upd(e) }} onPointerMove={(e) => e.buttons && upd(e)} onPointerUp={end} onPointerCancel={end} aria-label="Movement stick">
      <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/45" style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }} />
    </div>
  )
}
