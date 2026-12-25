import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CINEMA_ROOM_ORDER,
  CINEMA_TRANSITION_VIDEOS,
  getCinemaRooms,
  type CinemaRoomId,
} from '@/data/cinemaNodes'
import { ordinalFloor } from '@/lib/format'
import { selectApartmentObj, selectTypeObj, useAppStore } from '@/store/useAppStore'

interface Props {
  onExitToExterior: () => void
}

export default function CinemaInterior({ onExitToExterior }: Props) {
  const apt = useAppStore(selectApartmentObj)
  const type = useAppStore(selectTypeObj)
  const st = useAppStore.getState

  const rooms = useMemo(() => getCinemaRooms(type?.id ?? 'type-b'), [type?.id])
  const [roomId, setRoomId] = useState<CinemaRoomId>('living')
  const [variantIdx, setVariantIdx] = useState<Record<CinemaRoomId, number>>({
    living: 0,
    kitchen: 0,
    bedroom: 0,
    bathroom: 0,
    balcony: 0,
    plan: 0,
  })

  // Directional dolly transition state
  const [leaving, setLeaving] = useState<{ origin: [number, number]; video?: string } | null>(null)
  const [entering, setEntering] = useState(true)
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const pendingRoom = useRef<CinemaRoomId | null>(null)

  const room = rooms[roomId]
  const currentVariant = room.variants[variantIdx[roomId] ?? 0] ?? room.variants[0]

  // Entry glide-in settle on initial mount
  useEffect(() => {
    const t = window.setTimeout(() => setEntering(false), 60)
    return () => window.clearTimeout(t)
  }, [])

  // Preload all room variants once so every transition is zero-stutter
  useEffect(() => {
    Object.values(rooms).forEach((r) => {
      r.variants.forEach((v) => {
        const img = new Image()
        img.src = v.image
      })
    })
  }, [rooms])

  // Track fullscreen changes
  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  const navigateTo = useCallback(
    (target: CinemaRoomId, zoomOrigin: [number, number] = [50, 50]) => {
      if (target === roomId || leaving) return
      const key = `${roomId}->${target}`
      const videoUrl = CINEMA_TRANSITION_VIDEOS[key]
      if (videoUrl) {
        pendingRoom.current = target
        setLeaving({ origin: zoomOrigin, video: videoUrl })
        return
      }
      setLeaving({ origin: zoomOrigin })
      window.setTimeout(() => {
        setRoomId(target)
        setEntering(true)
        setLeaving(null)
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => setEntering(false))
        })
      }, 420)
    },
    [roomId, leaving],
  )

  const goBack = useCallback(() => {
    if (room.backTo === 'exterior') onExitToExterior()
    else navigateTo(room.backTo, [50, 50])
  }, [room.backTo, onExitToExterior, navigateTo])

  // Keyboard shortcuts (Escape = back, ArrowLeft/Right = cycle rooms)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (useAppStore.getState().panel !== 'none') return
      if (e.key === 'Escape') goBack()
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = CINEMA_ROOM_ORDER.findIndex((r) => r.id === roomId)
        const next = CINEMA_ROOM_ORDER[(idx + (e.key === 'ArrowRight' ? 1 : -1) + CINEMA_ROOM_ORDER.length) % CINEMA_ROOM_ORDER.length]
        navigateTo(next.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goBack, navigateTo, roomId])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) containerRef.current?.requestFullscreen?.().catch(() => {})
    else document.exitFullscreen?.().catch(() => {})
  }

  const switchTo3DWalk = (empty = false) => {
    const aptObj = apt ?? st().project.apartments.find((a) => a.status !== 'sold')
    if (aptObj) {
      const stationMap: Record<CinemaRoomId, string> = {
        living: 's-living',
        kitchen: 's-kitchen',
        bedroom: 's-bedroom',
        bathroom: 's-bath',
        balcony: 's-balcony',
        plan: 's-hall',
      }
      const sid = stationMap[roomId] ?? 's-living'
      st().set({
        viewMode: '3d',
        interiorMode: '3d',
        emptyRoom: empty,
        selectedFloor: aptObj.floor,
        selectedApartmentId: aptObj.id,
        stage: 'interior',
        walkMode: 'free',
        stationId: sid,
        stationSeq: st().stationSeq + 1,
        roomId: roomId === 'plan' ? 'hall' : roomId,
      })
    } else {
      st().set({ viewMode: '3d', emptyRoom: empty })
    }
  }

  const floorNum = apt?.floor ?? 4
  const aptNum = apt?.number ?? '401'

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[#0c0a09] select-none"
      onMouseMove={(e) => {
        if (leaving) return
        const nx = (e.clientX / window.innerWidth - 0.5) * 2
        const ny = (e.clientY / window.innerHeight - 0.5) * 2
        setMouse({ x: nx, y: ny })
      }}
    >
      {/* Subtle blurred room ambience behind letterbox edges on ultra-tall or ultra-wide displays */}
      <img
        src={currentVariant.image}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl"
      />

      {/* Pixel-locked 16:9 Photorealistic Room Viewport (keeps all doorway hotspots locked to exact pixels!) */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="relative max-h-full max-w-full overflow-hidden shadow-[0_0_120px_rgba(0,0,0,0.85)]"
          style={{
            aspectRatio: '16 / 9',
            width: 'min(100vw, calc(100vh * 16 / 9))',
            height: 'min(100vh, calc(100vw * 9 / 16))',
          }}
        >
          {/* Photorealistic render layer with gentle cursor parallax & directional doorway zoom transition */}
          <div
            className="relative h-full w-full"
            style={{
              transformOrigin: leaving ? `${leaving.origin[0]}% ${leaving.origin[1]}%` : '50% 50%',
              transform: leaving && !leaving.video
                ? 'scale(1.26)'
                : entering
                  ? 'scale(1.06)'
                  : `scale(1.028) translate3d(${-mouse.x * 11}px, ${-mouse.y * 7}px, 0)`,
              opacity: leaving && !leaving.video ? 0 : entering ? 0 : 1,
              filter: leaving && !leaving.video ? 'brightness(1.12) blur(2px)' : 'none',
              transition: leaving
                ? 'transform 0.44s cubic-bezier(0.32, 0.08, 0.24, 1), opacity 0.36s ease-in, filter 0.36s ease-in'
                : entering
                  ? 'none'
                  : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.52s ease-out',
            }}
          >
            <img
              key={currentVariant.image}
              src={currentVariant.image}
              alt={`${room.title} — ${currentVariant.label}`}
              className="h-full w-full object-cover"
              draggable={false}
            />

            {/* Direct in-scene clickable doorway & room hotspots */}
            {!leaving && !entering && room.hotspots.map((h) => (
              <button
                key={h.id}
                onClick={() => navigateTo(h.to, h.zoomOrigin ?? [h.x, h.y])}
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
                className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1.5 focus:outline-none"
                aria-label={`Walk to ${h.label}`}
              >
                <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/75 bg-black/35 shadow-[0_6px_24px_rgba(0,0,0,0.55)] backdrop-blur-md transition-transform duration-300 group-hover:scale-115 group-hover:border-[var(--color-bronze-soft)] group-hover:bg-[var(--color-bronze)]/90">
                  <span className="absolute inset-0 animate-ping rounded-full border border-white/40 opacity-50" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white transition-colors group-hover:bg-[#1b1510]" />
                </span>
                <span className="whitespace-nowrap border border-white/20 bg-[#12100e]/80 px-2.5 py-1 text-[0.65rem] uppercase tracking-[0.16em] text-white shadow-lg backdrop-blur-md transition-all group-hover:border-[var(--color-bronze-soft)] group-hover:bg-[#12100e]/95">
                  {h.label}
                  {h.sublabel && <span className="ml-1.5 hidden text-white/55 sm:inline">· {h.sublabel}</span>}
                </span>
              </button>
            ))}
          </div>

          {/* Subtle left editorial vignette so typography floats cleanly like the reel */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[44%] bg-gradient-to-r from-black/68 via-black/22 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />

          {/* Optional pre-rendered Higgsfield Seedance 2.5 room-to-room transition video */}
          {leaving?.video && (
            <video
              src={leaving.video}
              autoPlay
              muted
              playsInline
              onEnded={() => {
                const next = pendingRoom.current
                pendingRoom.current = null
                if (next) setRoomId(next)
                setLeaving(null)
              }}
              className="absolute inset-0 z-30 h-full w-full object-cover"
            />
          )}

          {/* ─── LEFT EDITORIAL HUD (Matched directly to Reel t=10.2s, 16.5s, 20.0s!) ─── */}
          <div className="pointer-events-none absolute left-3 top-3 z-20 flex max-w-[56%] flex-col items-start md:left-8 md:top-7 md:max-w-sm">
            <button
              onClick={goBack}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-white/90 backdrop-blur-md transition-colors hover:border-[var(--color-bronze-soft)] hover:bg-black/70 md:gap-2 md:px-3.5 md:py-1.5 md:text-[0.66rem]"
            >
              <span>←</span>
              <span>{room.backLabel}</span>
            </button>

            <div className="mt-2.5 text-[0.58rem] uppercase tracking-[0.22em] text-[var(--color-bronze-soft)] md:mt-5 md:text-[0.62rem]">
              {ordinalFloor(floorNum)} · Apt {aptNum}
            </div>
            <h2 className="serif mt-0.5 text-2xl leading-none drop-shadow-[0_4px_20px_rgba(0,0,0,0.65)] sm:text-3xl md:mt-1 md:text-5xl">
              {room.title}
            </h2>
            <p className="mt-2 hidden max-w-xs text-xs leading-relaxed text-white/75 md:block">
              {room.subtitle}
            </p>

            {/* Desktop vertical room selector */}
            <nav aria-label="Rooms" className="pointer-events-auto mt-6 hidden flex-col items-start gap-1.5 md:flex">
              {CINEMA_ROOM_ORDER.map((item) => {
                const active = item.id === roomId
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    className={`group flex items-center gap-2.5 text-left text-[0.68rem] uppercase tracking-[0.2em] transition-all ${
                      active ? 'text-white font-semibold' : 'text-white/55 hover:text-white/90'
                    }`}
                  >
                    <span
                      className={`h-px transition-all ${
                        active ? 'w-6 bg-[var(--color-bronze-soft)]' : 'w-2.5 bg-white/35 group-hover:w-4 group-hover:bg-white/70'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* ─── TOP-RIGHT ACTIONS ─── */}
          <div className="absolute right-3 top-3 z-20 flex flex-wrap items-center justify-end gap-1.5 md:right-7 md:top-7 md:gap-2">
            <button
              className="btn !bg-black/55 !px-2.5 !py-1.5 !text-[0.62rem] backdrop-blur-md md:!px-3 md:!text-[0.66rem]"
              onClick={() => switchTo3DWalk(false)}
              title="Open interactive real-time 3D WASD walkthrough of this apartment"
            >
              3D Walk
            </button>
            <button
              className="btn !bg-black/55 !px-2.5 !py-1.5 !text-[0.62rem] backdrop-blur-md md:!px-3 md:!text-[0.66rem]"
              onClick={() => switchTo3DWalk(true)}
              title="Inspect this room empty without furniture or interior objects"
            >
              Empty Room
            </button>
            <button
              className="btn btn-primary !px-2.5 !py-1.5 !text-[0.62rem] md:!px-3.5 md:!text-[0.66rem]"
              onClick={() => st().openPanel('enquiry', { apartmentId: apt?.id, floor: apt?.floor, intent: 'enquiry' })}
            >
              Enquire
            </button>
          </div>

          {/* ─── MOBILE BOTTOM ROOM STRIP + VARIANT/EXIT BAR (zero overlap!) ─── */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] md:hidden">
            <div className="no-scrollbar pointer-events-auto flex items-center gap-1 overflow-x-auto">
              {CINEMA_ROOM_ORDER.map((item) => {
                const active = item.id === roomId
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    className={`shrink-0 border px-2.5 py-1 text-[0.64rem] uppercase tracking-wider backdrop-blur-md ${
                      active
                        ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]'
                        : 'border-white/20 bg-black/55 text-white/85'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
            <div className="pointer-events-auto flex items-center justify-between gap-1.5">
              <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                {room.variants.length > 1 && room.variants.map((v, idx) => {
                  const active = (variantIdx[roomId] ?? 0) === idx
                  return (
                    <button
                      key={v.id}
                      onClick={() => setVariantIdx((prev) => ({ ...prev, [roomId]: idx }))}
                      className={`shrink-0 border px-2.5 py-1 text-[0.62rem] uppercase tracking-wider backdrop-blur-md ${
                        active
                          ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]'
                          : 'border-white/20 bg-black/55 text-white/80'
                      }`}
                    >
                      {v.label}
                    </button>
                  )
                })}
              </div>
              <button
                onClick={onExitToExterior}
                className="shrink-0 border border-white/25 bg-black/60 px-3 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-white/90 backdrop-blur-md"
              >
                Exit
              </button>
            </div>
          </div>

          {/* ─── DESKTOP BOTTOM-LEFT ANGLE / FINISH SWITCHER ─── */}
          {room.variants.length > 1 && (
            <div className="absolute bottom-7 left-8 z-20 hidden flex-wrap items-center gap-1.5 md:flex">
              {room.variants.map((v, idx) => {
                const active = (variantIdx[roomId] ?? 0) === idx
                return (
                  <button
                    key={v.id}
                    onClick={() => setVariantIdx((prev) => ({ ...prev, [roomId]: idx }))}
                    className={`border px-3 py-1.5 text-[0.66rem] uppercase tracking-[0.16em] backdrop-blur-md transition-colors ${
                      active
                        ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]'
                        : 'border-white/20 bg-black/45 text-white/80 hover:border-white/50'
                    }`}
                  >
                    {v.label}
                  </button>
                )
              })}
            </div>
          )}

          {/* ─── DESKTOP BOTTOM-RIGHT FULLSCREEN & EXIT ─── */}
          <div className="absolute bottom-7 right-7 z-20 hidden items-center gap-2 md:flex">
            <button
              onClick={toggleFullscreen}
              className="border border-white/20 bg-black/45 px-2.5 py-1.5 text-xs text-white/85 backdrop-blur-md transition-colors hover:border-white/55"
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? '⤢' : '⛶'}
            </button>
            <button
              onClick={onExitToExterior}
              className="border border-white/25 bg-black/50 px-3.5 py-1.5 text-[0.66rem] uppercase tracking-[0.2em] text-white/90 backdrop-blur-md transition-colors hover:border-[var(--color-bronze-soft)] hover:bg-black/75"
            >
              Exit Tour
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
