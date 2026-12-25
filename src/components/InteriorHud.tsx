import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { getInterior } from '@/data/interiors'
import { podiumParkingLayout } from '@/data/parking/podiumParking'
import { assetById } from '@/data/asset-manifest'
import { selectApartmentObj, selectTypeObj, useAppStore } from '@/store/useAppStore'
import { walk } from '@/three/camera/walkApi'

gsap.registerPlugin(ScrollTrigger)

export default function InteriorHud() {
  const stage = useAppStore((s) => s.stage)
  const walkthroughTarget = useAppStore((s) => s.walkthroughTarget)
  const apt = useAppStore(selectApartmentObj)
  const type = useAppStore(selectTypeObj)
  const mode = useAppStore((s) => s.walkMode)
  const interiorMode = useAppStore((s) => s.interiorMode)
  const stationId = useAppStore((s) => s.stationId)
  const playing = useAppStore((s) => s.guidedPlaying)
  const showRef = useAppStore((s) => s.showReference)
  const bath = useAppStore((s) => s.bathFinish)
  const emptyRoom = useAppStore((s) => s.emptyRoom)
  const reduced = useAppStore((s) => s.reducedMotion)
  const st = useAppStore.getState
  const isParking = walkthroughTarget === 'parking'
  const layout = useMemo(() => (isParking ? podiumParkingLayout : type ? getInterior(type.interiorId) : null), [isParking, type])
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

  if (stage !== 'interior' || !layout || (!isParking && (!apt || !type))) return null
  const station = layout.stations.find((s) => s.id === stationId)
  const room = layout.rooms.find((r) => r.id === station?.roomId)
  const refAsset = !isParking ? room?.referenceAssetIds?.map((id) => assetById(id)).find(Boolean) : undefined
  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  return (
    <>
      {mode === 'scroll' && (
        <div ref={scroller} className="scroll-thin absolute inset-0 z-10 touch-pan-y overflow-y-scroll" aria-label="Scroll to walk through the apartment">
          <div style={{ height: `${layout.stations.length * 90}vh` }} />
        </div>
      )}

      {/* ─── TOP HUD (compact & non-overlapping on mobile, full cards on desktop) ─── */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 z-20 flex items-start justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:p-6">
        <div className="panel pointer-events-auto max-w-[46%] px-2.5 py-2 sm:max-w-xs md:max-w-none md:px-4 md:py-3">
          <div className="eyebrow truncate !text-[0.55rem] md:!text-[0.68rem]">
            {isParking
              ? `Ground · Podium Parking${emptyRoom ? ' · Empty deck' : ''}`
              : `Apt ${apt!.number} · ${type!.name}${emptyRoom && interiorMode === '3d' ? ' · Empty shell' : ''}`}
          </div>
          <div className="serif truncate text-base leading-tight sm:text-lg md:text-2xl">{room?.name ?? (isParking ? 'Podium Parking' : 'Entrance')}</div>
          {station && (
            <p className="mt-1 hidden max-w-xs text-xs text-white/65 md:block">
              {emptyRoom && (isParking || interiorMode === '3d')
                ? isParking
                  ? 'Empty parking deck — inspect bare bay widths, turning radius, columns, and EV infrastructure.'
                  : 'Unfurnished bare shell — inspect raw room dimensions, floors, windows, and lighting.'
                : station.caption}
            </p>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap justify-end gap-1 text-[0.62rem] sm:gap-1.5 sm:text-[0.65rem] md:gap-2 md:text-xs">
          {!isParking && (
            <button
              className="btn !bg-[#14110e]/85 !px-2 !py-1.5 backdrop-blur-md sm:!px-2.5 md:!px-3 md:!py-2"
              onClick={() => {
                const nextMode = interiorMode === 'pano' ? '3d' : 'pano'
                st().set({ interiorMode: nextMode, ...(nextMode === 'pano' ? { emptyRoom: false } : {}) })
              }}
            >
              <span className="md:hidden">{interiorMode === 'pano' ? '3D' : '360°'}</span>
              <span className="hidden md:inline">{interiorMode === 'pano' ? '3D Free Walk (WASD)' : '360° Photorealistic'}</span>
            </button>
          )}
          <button
            className="btn !bg-[#14110e]/85 !px-2 !py-1.5 backdrop-blur-md sm:!px-2.5 md:!px-3 md:!py-2"
            onClick={() => st().exitInterior('floor')}
          >
            <span className="md:hidden">{isParking ? '← Podium' : '← Floor'}</span>
            <span className="hidden md:inline">{isParking ? '← Back to podium' : '← Back to floor'}</span>
          </button>
          <button
            className="btn hidden !bg-[#14110e]/85 !px-3 !py-2 backdrop-blur-md sm:inline-flex"
            onClick={() => st().exitInterior('building')}
          >
            Building
          </button>
          <button
            className="btn btn-primary !px-2 !py-1.5 sm:!px-2.5 md:!px-3 md:!py-2"
            onClick={() => st().openPanel('enquiry', isParking ? { floor: 0, intent: 'visit' } : { apartmentId: apt!.id, floor: apt!.floor, intent: 'enquiry' })}
          >
            Enquire
          </button>
        </div>
      </div>

      {/* ─── HELP PILL (auto-hides, never collides with top HUD) ─── */}
      {help && mode !== 'scroll' && (
        <div className="pointer-events-none absolute left-1/2 top-24 z-20 max-w-[92vw] -translate-x-1/2 bg-black/65 px-3 py-1.5 text-center text-[0.66rem] tracking-wide text-white/85 backdrop-blur-sm md:top-28 md:px-4 md:py-2 md:text-xs">
          {interiorMode === 'pano'
            ? 'Drag 360° to look around · Pinch/scroll to zoom · Tap room hotspots'
            : coarse ? 'Drag to look · Use the stick to walk' : 'Drag to look · W A S D or arrow keys to walk · Shift to hurry'}
        </div>
      )}

      {/* ─── BOTTOM CONTROLS (single-row scrollable strips on mobile so Joystick & viewport stay 100% clear!) ─── */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex flex-col items-center gap-2 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:gap-3 md:bg-none md:p-6">
        {mode === 'guided' && (
          <div className="panel pointer-events-auto flex items-center gap-1 px-2 py-1 text-xs md:py-1.5">
            <button className="btn !border-0 !px-2.5 !py-1.5 md:!px-3 md:!py-2" aria-label="Previous room" onClick={() => st().stepStation(-1)}>‹</button>
            <button className="btn !border-0 !px-2.5 !py-1.5 md:!px-3 md:!py-2" onClick={() => st().set({ guidedPlaying: !playing })}>{playing ? 'Pause tour' : 'Play tour'}</button>
            <button className="btn !border-0 !px-2.5 !py-1.5 md:!px-3 md:!py-2" aria-label="Next room" onClick={() => st().stepStation(1)}>›</button>
          </div>
        )}

        {/* Room station bar: single-row horizontal scroll on mobile, wrapped centered on desktop */}
        <div className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto text-[0.7rem] md:flex-wrap md:justify-center md:text-xs">
          {layout.stations.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                if (mode === 'scroll') st().set({ walkMode: 'guided' })
                st().goStation(s.id)
              }}
              className={`shrink-0 border px-2.5 py-1.5 backdrop-blur-md ${s.id === stationId ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]' : 'border-white/15 bg-black/55'}`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Walk mode + Furnished/Empty Room + Reference + Bathroom finish bar */}
        <div className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto text-[0.68rem] md:flex-wrap md:justify-center md:text-xs">
          {(['guided', 'free', 'scroll'] as const).map((m) => (
            <button key={m} onClick={() => st().setWalkMode(m)} className={`shrink-0 border px-2.5 py-1.5 capitalize backdrop-blur-md md:px-3 ${mode === m ? 'border-white/60 bg-white/15 font-medium' : 'border-white/15 bg-black/55'}`}>
              {m === 'scroll' ? 'Scroll tour' : m === 'free' ? 'Free explore' : 'Guided'}
            </button>
          ))}
          <div className="flex shrink-0 items-center" role="group" aria-label={isParking ? 'Parking vehicles' : 'Room furnishing'}>
            <button
              onClick={() => st().set({ emptyRoom: false })}
              aria-pressed={!emptyRoom}
              className={`border px-2.5 py-1.5 backdrop-blur-md md:px-3 ${!emptyRoom ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]' : 'border-white/15 bg-black/55 text-white/80'}`}
            >
              {isParking ? 'Parked cars' : 'Furnished'}
            </button>
            <button
              onClick={() => st().set({ emptyRoom: true, interiorMode: '3d' })}
              aria-pressed={emptyRoom}
              className={`border border-l-0 px-2.5 py-1.5 backdrop-blur-md md:px-3 ${emptyRoom ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]' : 'border-white/15 bg-black/55 text-white/80'}`}
              title={isParking ? 'Hide parked cars to inspect bare parking bays and clearances' : 'Hide all furniture and interior objects to inspect the empty room shell'}
            >
              {isParking ? 'Empty deck' : 'Empty room'}
            </button>
          </div>
          {refAsset && (
            <button className="shrink-0 border border-white/15 bg-black/55 px-2.5 py-1.5 backdrop-blur-md md:px-3" onClick={() => st().set({ showReference: !showRef })}>
              {showRef ? 'Hide ref' : 'Compare ref'}
            </button>
          )}
          {room?.kind === 'bathroom' && assetById('bath-2') && (
            <button className="shrink-0 border border-white/15 bg-black/55 px-2.5 py-1.5 backdrop-blur-md md:px-3" onClick={() => st().set({ bathFinish: bath === 'terrazzo' ? 'white' : 'terrazzo' })}>
              Finish: {bath === 'terrazzo' ? 'Terrazzo' : 'White'}
            </button>
          )}
          <button
            className="shrink-0 border border-white/15 bg-black/55 px-2.5 py-1.5 backdrop-blur-md sm:hidden"
            onClick={() => st().exitInterior('building')}
          >
            Building
          </button>
        </div>
      </div>

      {/* ─── REFERENCE COMPARE OVERLAY (clears bottom bar & joystick on mobile!) ─── */}
      {showRef && refAsset && (
        <figure className="panel absolute right-3 top-20 z-20 w-52 p-2 md:bottom-40 md:right-6 md:top-auto md:w-96">
          <div className="relative">
            <img src={refAsset.optimised} alt={`Reference render of the ${room?.name}`} className="w-full" />
            <button
              className="absolute right-1.5 top-1.5 bg-black/75 px-1.5 py-0.5 text-[0.65rem] text-white"
              onClick={() => st().set({ showReference: false })}
              aria-label="Close reference preview"
            >
              ✕
            </button>
          </div>
          <figcaption className="px-1 pt-1.5 text-[0.64rem] text-white/60 md:text-[0.68rem]">
            Supplied reference render · {room?.name}.
          </figcaption>
        </figure>
      )}

      {/* Touch movement joystick: ONLY in 3D geometry walk mode on touch screens, lifted clear of Guided controls when active */}
      {coarse && mode !== 'scroll' && (isParking || interiorMode === '3d') && <Joystick elevated={mode === 'guided'} />}
    </>
  )
}

function Joystick({ elevated }: { elevated?: boolean }) {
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
    <div
      ref={base}
      className={`absolute left-4 z-30 h-24 w-24 touch-none rounded-full border border-white/30 bg-black/45 backdrop-blur-sm ${elevated ? 'bottom-44' : 'bottom-32'}`}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); upd(e) }}
      onPointerMove={(e) => e.buttons && upd(e)}
      onPointerUp={end}
      onPointerCancel={end}
      aria-label="Movement stick"
    >
      <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/55" style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }} />
    </div>
  )
}
