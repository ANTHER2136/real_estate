import { useEffect, useMemo, useState } from 'react'
import { assetById } from '@/data/asset-manifest'
import { buildExteriorFloorPolygons, CINEMA_TRANSITION_VIDEOS, EXTERIOR_H, EXTERIOR_W } from '@/data/cinemaNodes'
import { computeBalconySqm, computeCarpetSqm, getInterior } from '@/data/interiors'
import { openBrochure } from '@/lib/brochure'
import { formatArea, formatINR, ordinalFloor, statusLabel } from '@/lib/format'
import { selectApartmentObj, selectTypeObj, useAppStore } from '@/store/useAppStore'
import { STATUS_COLOR } from '@/three/floor/FloorPlan3D'
import { Badge } from './Badge'

interface Props {
  onEnterResidence: (flyOrigin: [number, number]) => void
}

export default function CinemaExterior({ onEnterResidence }: Props) {
  const project = useAppStore((s) => s.project)
  const stage = useAppStore((s) => s.stage)
  const selectedFloor = useAppStore((s) => s.selectedFloor)
  const hoveredFloor = useAppStore((s) => s.hoveredFloor)
  const unit = useAppStore((s) => s.areaUnit)
  const apt = useAppStore(selectApartmentObj)
  const type = useAppStore(selectTypeObj)
  const st = useAppStore.getState

  const [flyOrigin, setFlyOrigin] = useState<[number, number] | null>(null)
  const [flyVideo, setFlyVideo] = useState<string | null>(null)
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const [menuOpen, setMenuOpen] = useState(false)

  const polygons = useMemo(
    () => buildExteriorFloorPolygons(project.building.residentialFloors),
    [project.building.residentialFloors],
  )

  const activeIdx = hoveredFloor ?? selectedFloor
  const activePoly = polygons.find((p) => p.floorIndex === activeIdx) ?? null
  const activeFloor = selectedFloor != null ? project.floors[selectedFloor] : null
  const floorApts = useMemo(
    () => (selectedFloor != null ? project.apartments.filter((a) => a.floor === selectedFloor) : []),
    [project.apartments, selectedFloor],
  )

  // Auto-select first available apartment when a residential floor is picked
  useEffect(() => {
    if (selectedFloor == null) return
    const curApt = useAppStore.getState().selectedApartmentId
    if (curApt && floorApts.some((a) => a.id === curApt)) return
    const firstAvail = floorApts.find((a) => a.status !== 'sold') ?? floorApts[0]
    if (firstAvail) st().selectApartment(firstAvail.id)
  }, [selectedFloor, floorApts, st])

  // Allow wheel scroll on hero to glide into exterior floor explorer (just like the reel)
  useEffect(() => {
    if (stage !== 'hero') return
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 18) st().exploreBuilding()
    }
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => window.removeEventListener('wheel', onWheel)
  }, [stage, st])

  const triggerFlyIn = (floorIdx: number) => {
    const poly = polygons.find((p) => p.floorIndex === floorIdx)
    const origin: [number, number] = poly?.flyTarget ?? [55, 50]
    const aptsOnFloor = project.apartments.filter((a) => a.floor === floorIdx)
    const currentAptId = useAppStore.getState().selectedApartmentId
    const chosen = aptsOnFloor.find((a) => a.id === currentAptId && a.status !== 'sold')
      ?? aptsOnFloor.find((a) => a.status !== 'sold')
      ?? project.apartments.find((a) => a.status !== 'sold')
    if (chosen) {
      st().set({ selectedFloor: chosen.floor, selectedApartmentId: chosen.id })
    }
    const vid = CINEMA_TRANSITION_VIDEOS['exterior->living']
    if (vid) {
      setFlyVideo(vid)
      return
    }
    setFlyOrigin(origin)
    window.setTimeout(() => {
      onEnterResidence(origin)
      setFlyOrigin(null)
    }, 820)
  }

  const handleFloorClick = (floorIdx: number) => {
    const f = project.floors[floorIdx]
    if (!f) return
    if (f.kind === 'residential' && selectedFloor === floorIdx) {
      triggerFlyIn(floorIdx)
      return
    }
    st().selectFloor(floorIdx)
  }

  const heroMode = stage === 'hero'
  const planThumb = type?.referenceAssetIds.map((id) => assetById(id)).find((a) => a?.category === 'floor-plan')

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#0c0a09] select-none"
      onMouseMove={(e) => {
        if (flyOrigin) return
        const nx = (e.clientX / window.innerWidth - 0.5) * 2
        const ny = (e.clientY / window.innerHeight - 0.5) * 2
        setMouse({ x: nx, y: ny })
      }}
    >
      {/* Full-bleed blurred dusk ambient backdrop so any screen aspect ratio feels seamless & cinema-grade */}
      <img
        src="/assets/reference/ddsr-heights.webp"
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl saturate-125"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/65" />

      {/* Centered aspect-locked photographic architectural stage (locks SVG floor polygons to exact pixels!) */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="relative max-h-full max-w-full overflow-hidden shadow-[0_0_120px_rgba(0,0,0,0.85)]"
          style={{
            aspectRatio: `${EXTERIOR_W} / ${EXTERIOR_H}`,
            height: heroMode ? '108%' : '100%',
            width: heroMode ? '100%' : 'auto',
            transformOrigin: flyOrigin ? `${flyOrigin[0]}% ${flyOrigin[1]}%` : '50% 48%',
            transform: flyOrigin
              ? 'scale(3.15)'
              : heroMode
                ? `scale(1.06) translate3d(${-mouse.x * 10}px, ${-mouse.y * 8}px, 0)`
                : `scale(1.01) translate3d(${-mouse.x * 4}px, ${-mouse.y * 3}px, 0)`,
            filter: flyOrigin ? 'brightness(1.45) blur(3px)' : 'none',
            opacity: flyOrigin ? 0 : 1,
            transition: flyOrigin
              ? 'transform 0.85s cubic-bezier(0.32, 0.08, 0.24, 1), filter 0.75s ease-in, opacity 0.55s ease-in 0.28s'
              : 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), height 0.9s cubic-bezier(0.22, 1, 0.36, 1), width 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <img
            src="/assets/reference/ddsr-heights.webp"
            alt={`${project.project.name} exterior dusk render`}
            className="h-full w-full object-cover"
            draggable={false}
          />

          {/* Subtle golden horizon sheen & atmospheric bottom fade */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />

          {/* Perspective-locked interactive floor SVG overlay (active in exterior floor-selection stage) */}
          {!heroMode && (
            <svg
              viewBox={`0 0 ${EXTERIOR_W} ${EXTERIOR_H}`}
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
            >
              <defs>
                {/* Spotlight mask: softly dims the tower except the hovered/selected floor */}
                <mask id="floor-spotlight-mask">
                  <rect x="0" y="0" width={EXTERIOR_W} height={EXTERIOR_H} fill="white" />
                  {activePoly && <polygon points={activePoly.points} fill="black" />}
                </mask>
                <linearGradient id="floor-glass-fill" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,244,224,0.18)" />
                  <stop offset="55%" stopColor="rgba(255,236,196,0.34)" />
                  <stop offset="100%" stopColor="rgba(217,193,154,0.16)" />
                </linearGradient>
                <filter id="floor-glow" x="-10%" y="-30%" width="120%" height="160%">
                  <feGaussianBlur stdDeviation="8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Soft dim overlay over non-active floors */}
              <rect
                x="0"
                y="0"
                width={EXTERIOR_W}
                height={EXTERIOR_H}
                fill="rgba(8, 7, 6, 0.44)"
                mask="url(#floor-spotlight-mask)"
                style={{ opacity: activePoly ? 1 : 0, transition: 'opacity 0.28s ease' }}
                pointerEvents="none"
              />

              {/* Interactive floor polygons */}
              {polygons.map((p) => {
                const isActive = p.floorIndex === activeIdx
                const isSelected = p.floorIndex === selectedFloor
                return (
                  <g
                    key={p.floorIndex}
                    className="cursor-pointer"
                    onMouseEnter={() => st().set({ hoveredFloor: p.floorIndex })}
                    onMouseLeave={() => st().set({ hoveredFloor: null })}
                    onClick={() => handleFloorClick(p.floorIndex)}
                  >
                    <polygon
                      points={p.points}
                      fill={isActive ? 'url(#floor-glass-fill)' : 'transparent'}
                      stroke={isActive ? (isSelected ? '#f2d39c' : 'rgba(255,246,230,0.85)') : 'transparent'}
                      strokeWidth={isActive ? 3.5 : 0}
                      filter={isActive ? 'url(#floor-glow)' : undefined}
                      style={{ transition: 'fill 0.2s ease, stroke 0.2s ease' }}
                    />
                  </g>
                )
              })}

              {/* Floating minimalist dark floor badge on left facade edge (matched to the reel!) */}
              {activePoly && (
                <g pointerEvents="none" transform={`translate(${activePoly.badgePos[0]}, ${activePoly.badgePos[1]})`}>
                  <line x1="22" y1="0" x2="40" y2="0" stroke="rgba(242,211,156,0.85)" strokeWidth="2.5" />
                  <rect x="-36" y="-26" width="58" height="52" rx="6" fill="rgba(16,13,11,0.88)" stroke="rgba(217,193,154,0.65)" strokeWidth="2" />
                  <text
                    x="-7"
                    y="9"
                    textAnchor="middle"
                    fill="#f4efe8"
                    fontSize="26"
                    fontWeight="600"
                    fontFamily="Inter, system-ui, sans-serif"
                    letterSpacing="2"
                  >
                    {activePoly.badge}
                  </text>
                </g>
              )}
            </svg>
          )}
        </div>
      </div>

      {/* Optional Higgsfield Seedance 2.5 video transition player (plays automatically if video clip is configured) */}
      {flyVideo && (
        <video
          src={flyVideo}
          autoPlay
          muted
          playsInline
          onEnded={() => {
            setFlyVideo(null)
            onEnterResidence([50, 50])
          }}
          className="fixed inset-0 z-50 h-full w-full object-cover"
        />
      )}

      {/* ─── HERO OVERLAY (Reel opening style: editorial serif + quiet-luxury micro-copy) ─── */}
      {heroMode && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:p-6 md:p-12">
          <header className="flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span className="flex h-8 w-8 items-center justify-center border border-white/25 bg-black/40 text-xs font-semibold tracking-widest backdrop-blur-md">
                {project.project.builder.logoText.slice(0, 2)}
              </span>
              <span className="eyebrow">{project.project.builder.name}</span>
            </div>
            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
              <button
                className="btn !bg-black/45 !px-2.5 !py-1.5 !text-[0.65rem] backdrop-blur-md sm:!px-3 sm:!text-[0.68rem]"
                onClick={() => st().set({ viewMode: '3d' })}
              >
                Switch to 3D Model
              </button>
              <span className="hidden sm:inline-flex">
                <Badge prov={project.project.provenance} label="Sample project data" />
              </span>
            </div>
          </header>

          <div className="rise max-w-2xl">
            <div className="eyebrow mb-2.5 tracking-[0.24em] sm:mb-3 sm:tracking-[0.3em]">
              SEE IT BEFORE IT&apos;S BUILT · {project.project.address.city.toUpperCase()}
            </div>
            <h1 className="serif text-5xl leading-[0.94] drop-shadow-[0_6px_30px_rgba(0,0,0,0.65)] sm:text-6xl md:text-8xl">
              {project.project.name}
            </h1>
            <p className="mt-3 text-[0.68rem] uppercase tracking-[0.22em] text-white/75 sm:mt-4 sm:text-xs sm:tracking-[0.26em]">
              Architecture · Visualization · Experience
            </p>
            <p className="serif mt-2.5 text-xl italic text-[var(--color-bronze-soft)] sm:mt-3 sm:text-2xl md:text-3xl">
              {project.project.tagline}
            </p>
            <div className="pointer-events-auto mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:gap-3">
              <button className="btn btn-primary col-span-2" onClick={() => st().exploreBuilding()}>
                Explore Floors
              </button>
              <button className="btn !bg-black/40 backdrop-blur-md" onClick={() => st().openPanel('gallery')}>
                View Renders
              </button>
              <button className="btn !bg-black/40 backdrop-blur-md" onClick={() => st().openPanel('enquiry', { intent: 'visit' })}>
                Book a Visit
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[0.68rem] uppercase tracking-[0.26em] text-white/60">
            <span>Scroll or click Explore to select a floor</span>
            <span className="hidden md:inline">Photorealistic Interactive Tour</span>
          </div>
        </div>
      )}

      {/* ─── EXTERIOR FLOOR EXPLORER HUD (Matched to Reel t=3.2s – 4.5s) ─── */}
      {!heroMode && (
        <>
          {/* Top-left editorial title & responsive top-right navigation */}
          <div className="pointer-events-none absolute left-0 right-0 top-0 z-20 flex items-start justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:p-8">
            <div className="pointer-events-auto">
              <div className="eyebrow hidden sm:block">{project.project.address.locality}, {project.project.address.city}</div>
              <button
                className="serif mt-0.5 text-left text-2xl leading-none drop-shadow-[0_4px_20px_rgba(0,0,0,0.75)] sm:text-4xl md:text-5xl"
                onClick={() => st().set({ stage: 'hero', selectedFloor: null, selectedApartmentId: null })}
              >
                {project.project.name}
              </button>
              <p className="mt-1 hidden text-xs text-white/65 sm:block">
                {project.building.residentialFloors} residential storeys · Hover a floor to inspect
              </p>
            </div>

            {/* Desktop navigation */}
            <nav className="pointer-events-auto hidden flex-wrap items-center justify-end gap-1.5 text-xs md:flex">
              <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => st().openPanel('gallery')}>Gallery</button>
              <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => st().openPanel('specs')}>Specs</button>
              <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => st().openPanel('amenities')}>Amenities</button>
              <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => st().openPanel('location')}>Location</button>
              <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => openBrochure(project, unit)}>Brochure</button>
              <button className="btn !bg-black/45 !px-3 !py-2 backdrop-blur-md" onClick={() => st().set({ viewMode: '3d' })}>3D Model</button>
              <button className="btn btn-primary !px-3 !py-2" onClick={() => st().openPanel('enquiry', { intent: 'enquiry' })}>Enquire</button>
            </nav>

            {/* Mobile compact actions + collapsible menu */}
            <div className="pointer-events-auto flex items-center gap-1.5 md:hidden">
              <button className="btn !bg-black/60 !px-2.5 !py-1.5 !text-[0.65rem] backdrop-blur-md" onClick={() => st().set({ viewMode: '3d' })}>3D</button>
              <button className="btn btn-primary !px-2.5 !py-1.5 !text-[0.65rem]" onClick={() => st().openPanel('enquiry', { intent: 'enquiry' })}>Enquire</button>
              <button className="btn !bg-black/60 !px-2.5 !py-1.5 !text-[0.68rem] backdrop-blur-md" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu">
                {menuOpen ? '✕' : '☰'}
              </button>
            </div>
          </div>

          {menuOpen && (
            <div className="fixed inset-0 z-30 bg-black/35 md:hidden" onClick={() => setMenuOpen(false)}>
              <nav onClick={(e) => e.stopPropagation()} className="panel absolute right-3 top-14 grid w-52 gap-1.5 p-3 text-xs">
                <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); st().set({ viewMode: '3d' }); st().enterParking() }}>Parking Walkthrough</button>
                <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); st().openPanel('gallery') }}>Gallery</button>
                <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); st().openPanel('specs') }}>Specifications</button>
                <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); st().openPanel('amenities') }}>Amenities</button>
                <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); st().openPanel('location') }}>Location</button>
                <button className="btn !justify-start !px-3 !py-2" onClick={() => { setMenuOpen(false); openBrochure(project, unit) }}>Brochure</button>
              </nav>
            </div>
          )}

          {/* Mobile horizontal floor selector strip (when drawer is closed) */}
          {!activeFloor && (
            <div
              role="listbox"
              aria-label="Select a floor"
              className="no-scrollbar absolute bottom-10 left-0 right-0 z-20 flex items-center gap-1 overflow-x-auto px-3 pb-[env(safe-area-inset-bottom)] md:hidden"
            >
              {[...project.floors].reverse().map((f) => (
                <button
                  key={f.index}
                  role="option"
                  aria-selected={selectedFloor === f.index}
                  onClick={() => handleFloorClick(f.index)}
                  className={`shrink-0 border px-2.5 py-1.5 text-xs tabular-nums backdrop-blur-md ${
                    selectedFloor === f.index
                      ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]'
                      : 'border-white/15 bg-black/60 text-white/85'
                  }`}
                >
                  {f.kind === 'ground' ? 'Podium' : f.kind === 'terrace' ? 'Terrace' : String(f.index).padStart(2, '0')}
                </button>
              ))}
            </div>
          )}

          {/* Left compact vertical floor quick-rail (easy touch & desktop access for all 16 floors) */}
          <div
            role="listbox"
            aria-label="Select a floor"
            className="scroll-thin absolute left-4 top-1/2 z-20 hidden max-h-[62vh] -translate-y-1/2 flex-col gap-0.5 overflow-y-auto md:left-6 md:flex"
          >
            {[...project.floors].reverse().map((f) => {
              const isSel = selectedFloor === f.index
              const isHov = hoveredFloor === f.index
              return (
                <button
                  key={f.index}
                  role="option"
                  aria-selected={isSel}
                  onMouseEnter={() => st().set({ hoveredFloor: f.index })}
                  onMouseLeave={() => st().set({ hoveredFloor: null })}
                  onClick={() => handleFloorClick(f.index)}
                  className={`w-12 border px-2 py-1 text-[0.68rem] tabular-nums transition-all backdrop-blur-md ${
                    isSel
                      ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]'
                      : isHov
                        ? 'border-white/55 bg-white/15 text-white'
                        : 'border-white/10 bg-black/45 text-white/70 hover:border-white/35'
                  }`}
                >
                  {f.kind === 'ground' ? 'P' : f.kind === 'terrace' ? 'T' : String(f.index).padStart(2, '0')}
                </button>
              )
            })}
          </div>

          {/* Sleek Frosted-Glass Floor & Unit Drawer (full-width bottom sheet on phones, right drawer on desktop) */}
          {activeFloor && (
            <aside className="scroll-thin absolute bottom-0 left-0 right-0 z-30 flex max-h-[60vh] flex-col overflow-y-auto border-t border-white/15 bg-[#12100e]/88 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_24px_80px_rgba(0,0,0,0.7)] backdrop-blur-xl md:bottom-8 md:left-auto md:right-8 md:top-24 md:max-h-none md:w-[22.5rem] md:border md:p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="eyebrow">
                    {activeFloor.kind === 'residential' ? `Level ${String(activeFloor.index).padStart(2, '0')}` : activeFloor.label}
                  </div>
                  <h2 className="serif mt-0.5 text-3xl">
                    {activeFloor.kind === 'residential' ? ordinalFloor(activeFloor.index) : activeFloor.label}
                  </h2>
                </div>
                <button
                  className="btn !border-white/15 !px-2.5 !py-1 text-xs"
                  onClick={() => st().backToBuilding()}
                  aria-label="Close floor panel"
                >
                  ✕
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/65">{activeFloor.blurb}</p>

              {floorApts.length > 0 && (
                <>
                  <div className="eyebrow mt-5">Select Residence</div>
                  <ul className="mt-2 grid gap-1.5">
                    {floorApts.map((a) => {
                      const t = project.apartmentTypes.find((x) => x.id === a.typeId)!
                      const c = a.carpetSqm ?? computeCarpetSqm(getInterior(t.interiorId))
                      const selected = apt?.id === a.id
                      return (
                        <li key={a.id}>
                          <button
                            onClick={() => st().selectApartment(a.id)}
                            className={`flex w-full items-center justify-between border px-3 py-2 text-left text-xs transition-colors ${
                              selected
                                ? 'border-[var(--color-bronze)] bg-white/12 text-white'
                                : 'border-white/10 bg-black/25 text-white/80 hover:border-white/30'
                            }`}
                          >
                            <span>
                              <b className="text-sm">{a.number}</b>{' '}
                              <span className="text-white/60">· {t.name} · {formatArea(c, unit)}</span>
                            </span>
                            <span className="flex items-center gap-1.5 text-[0.68rem] text-white/75">
                              <i className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[a.status] }} />
                              {statusLabel[a.status]}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}

              {apt && type && (
                <div className="mt-4 border-t border-white/10 pt-4">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-[0.62rem] uppercase tracking-widest text-white/45">Carpet (provisional)</div>
                      <div className="mt-0.5 text-sm">{formatArea(apt.carpetSqm ?? computeCarpetSqm(getInterior(type.interiorId)), unit)}</div>
                    </div>
                    <div>
                      <div className="text-[0.62rem] uppercase tracking-widest text-white/45">Balcony</div>
                      <div className="mt-0.5 text-sm">{formatArea(computeBalconySqm(getInterior(type.interiorId)), unit)}</div>
                    </div>
                    <div>
                      <div className="text-[0.62rem] uppercase tracking-widest text-white/45">Price (sample)</div>
                      <div className="mt-0.5 text-sm">{formatINR(apt.priceInr)}</div>
                    </div>
                    <div>
                      <div className="text-[0.62rem] uppercase tracking-widest text-white/45">Facing</div>
                      <div className="mt-0.5 text-sm">{apt.facing}</div>
                    </div>
                  </div>
                  {planThumb && (
                    <img
                      src={planThumb.optimised}
                      alt={`${type.name} floor plan`}
                      className="mt-3 w-full border border-white/12 object-cover"
                    />
                  )}
                </div>
              )}

              <div className="mt-auto pt-5">
                {activeFloor.kind === 'residential' ? (
                  <>
                    <button
                      className="flex w-full items-center justify-between border border-white/45 bg-white/8 px-4 py-3 text-xs uppercase tracking-[0.2em] transition-colors hover:border-[var(--color-bronze-soft)] hover:bg-[var(--color-bronze)] hover:text-[#1b1510] disabled:opacity-40"
                      disabled={apt?.status === 'sold'}
                      onClick={() => triggerFlyIn(activeFloor.index)}
                    >
                      <span>{apt?.status === 'sold' ? 'Residence Sold' : 'Explore This Floor'}</span>
                      <span>→</span>
                    </button>
                    <p className="mt-2.5 text-center text-[0.62rem] uppercase tracking-[0.22em] text-white/50">
                      Click the floor or button to step inside
                    </p>
                  </>
                ) : activeFloor.kind === 'ground' ? (
                  <button
                    className="flex w-full items-center justify-between border border-white/45 bg-white/8 px-4 py-3 text-xs uppercase tracking-[0.2em] transition-colors hover:border-[var(--color-bronze-soft)] hover:bg-[var(--color-bronze)] hover:text-[#1b1510]"
                    onClick={() => { st().set({ viewMode: '3d' }); st().enterParking() }}
                  >
                    <span>Explore 3D Parking Tour</span>
                    <span>→</span>
                  </button>
                ) : (
                  <button
                    className="flex w-full items-center justify-between border border-white/40 bg-white/8 px-4 py-3 text-xs uppercase tracking-[0.2em] transition-colors hover:border-[var(--color-bronze-soft)] hover:bg-[var(--color-bronze)] hover:text-[#1b1510]"
                    onClick={() => st().openPanel('amenities')}
                  >
                    <span>Explore Sky Amenities</span>
                    <span>→</span>
                  </button>
                )}
                <p className="mt-2 text-center text-[0.58rem] uppercase tracking-[0.2em] text-white/35">
                  Indicative Information
                </p>
              </div>
            </aside>
          )}

          {/* Bottom architectural micro-prompt (matched to Reel t=3.2s / 4.5s) */}
          <div className="pointer-events-none absolute bottom-4 left-0 right-0 z-20 flex items-center justify-between px-5 text-[0.64rem] uppercase tracking-[0.24em] text-white/65 md:bottom-6 md:px-8">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                className="border border-white/15 bg-black/45 px-2.5 py-1 text-[0.64rem] backdrop-blur-md hover:border-white/40"
                onClick={() => st().set({ areaUnit: unit === 'sqft' ? 'sqm' : 'sqft' })}
              >
                {unit === 'sqft' ? 'sq ft' : 'sq m'}
              </button>
            </div>
            <span className="hidden text-center md:inline">
              Hover a floor to explore · Click to step inside
            </span>
            <span className="opacity-70">
              {activeFloor ? activeFloor.label : 'DDSR Heights'}
            </span>
          </div>
        </>
      )}
    </div>
  )
}
