/**
 * Pixel-calibrated geometry & scene graph for the Photorealistic Cinema Experience
 * (matched to the interactive architectural showcase architecture).
 *
 * Exterior coordinates are in `ddsr-heights.webp` native pixel space: 1600 × 1826.
 * Interior hotspot coordinates are in % (0..100) of the 16:9 room render frame.
 */

export const EXTERIOR_W = 1600
export const EXTERIOR_H = 1826

export interface FloorPolygon {
  floorIndex: number
  badge: string
  /** SVG polygon points string in 1600×1826 space */
  points: string
  /** Badge anchor on the left edge of the building (px in 1600×1826) */
  badgePos: [number, number]
  /** Target zoom focus point (0..100%) when flying straight into this floor */
  flyTarget: [number, number]
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Computes exact two-point perspective SVG polygons for Podium (0), Floors 1..16, and Terrace (17)
 * directly calibrated to `public/assets/reference/ddsr-heights.webp` (1600×1826).
 */
export function buildExteriorFloorPolygons(residentialFloors = 16): FloorPolygon[] {
  const out: FloorPolygon[] = []

  // Vertical edges of the tower in 1600×1826 space
  const xL = 338
  const xC = 1085 // front-right ridge (closest to viewer)
  const xR = 1258 // far-right side edge

  // Floor 0 — Double-height commercial podium
  out.push({
    floorIndex: 0,
    badge: 'P',
    points: `326,1456 1095,1404 1278,1442 1278,1688 1095,1696 326,1696`,
    badgePos: [302, 1575],
    flyTarget: [58, 84],
  })

  // Floors 1..16 — bottom (t=0) to top (t=1) along all three perspective verticals
  const yL0 = 1448, yL1 = 445
  const yC0 = 1404, yC1 = 192
  const yR0 = 1438, yR1 = 372

  for (let f = 1; f <= residentialFloors; f++) {
    const t0 = (f - 1) / residentialFloors
    const t1 = f / residentialFloors
    const lBot = Math.round(lerp(yL0, yL1, t0))
    const lTop = Math.round(lerp(yL0, yL1, t1))
    const cBot = Math.round(lerp(yC0, yC1, t0))
    const cTop = Math.round(lerp(yC0, yC1, t1))
    const rBot = Math.round(lerp(yR0, yR1, t0))
    const rTop = Math.round(lerp(yR0, yR1, t1))

    const midY = Math.round((lBot + lTop) / 2)
    const centerY = ((cBot + cTop) / 2 / EXTERIOR_H) * 100
    // Alternating bays slightly left/right for lively fly-in targets
    const targetX = f % 2 === 0 ? 52 : 60

    out.push({
      floorIndex: f,
      badge: String(f).padStart(2, '0'),
      points: `${xL},${lTop} ${xC},${cTop} ${xR},${rTop} ${xR},${rBot} ${xC},${cBot} ${xL},${lBot}`,
      badgePos: [302, midY],
      flyTarget: [targetX, centerY],
    })
  }

  // Floor 17 — Sky Lounge Terrace & Terracotta Crowns
  out.push({
    floorIndex: residentialFloors + 1,
    badge: 'T',
    points: `338,445 338,405 415,365 510,368 510,215 680,108 770,152 840,215 910,125 1085,148 1190,220 1258,332 1258,372 1085,192`,
    badgePos: [302, 345],
    flyTarget: [48, 17],
  })

  return out
}

export interface CinemaHotspot {
  id: string
  label: string
  sublabel?: string
  /** Position in % of the 16:9 image frame */
  x: number
  y: number
  /** Target room node id */
  to: CinemaRoomId
  /** Optional click zone radius / direction hint */
  zoomOrigin?: [number, number]
}

export interface CinemaVariant {
  id: string
  label: string
  image: string
}

export type CinemaRoomId = 'living' | 'kitchen' | 'bedroom' | 'bathroom' | 'balcony' | 'plan'

export interface CinemaRoomNode {
  id: CinemaRoomId
  title: string
  subtitle: string
  backTo: CinemaRoomId | 'exterior'
  backLabel: string
  variants: CinemaVariant[]
  hotspots: CinemaHotspot[]
}

/**
 * Optional pre-rendered / AI-generated start→end transition video clips (e.g. Higgsfield Seedance 2.5).
 * Drop `.mp4` files into `public/assets/video/` and register their keys here (format: `${from}->${to}`)
 * and the engine will automatically play the full cinematic video transition before landing!
 */
export const CINEMA_TRANSITION_VIDEOS: Record<string, string> = {
  // e.g. 'exterior->living': '/assets/video/exterior-to-living.mp4',
  // e.g. 'living->kitchen': '/assets/video/living-to-kitchen.mp4',
  // e.g. 'kitchen->bathroom': '/assets/video/kitchen-to-bathroom.mp4',
}

export function getCinemaRooms(typeId: string): Record<CinemaRoomId, CinemaRoomNode> {
  const isTypeA = typeId === 'type-a'
  const planImg = isTypeA
    ? '/assets/reference/3d-isometric-apartment-floor-plan-c7513910.webp'
    : '/assets/reference/3d-isometric-modern-apartment-fl-908a6ace.webp'

  return {
    living: {
      id: 'living',
      title: 'Living & Dining',
      subtitle: isTypeA
        ? 'Open living lounge with balcony slider and kitchen connection · indicative visual suite'
        : 'Cream bouclé corner sofa, natural European oak floor, floor-to-ceiling balcony slider',
      backTo: 'exterior',
      backLabel: 'Façade',
      variants: [
        { id: 'wide', label: 'Wide View', image: '/assets/reference/modern-living-room-interior-design-8bb3636a.webp' },
        { id: 'reverse', label: 'Reverse Angle', image: '/assets/reference/modern-living-room-interior-design-31496939.webp' },
      ],
      hotspots: [
        { id: 'to-balcony', label: 'Balcony', sublabel: 'Step outside', x: 14, y: 54, to: 'balcony', zoomOrigin: [12, 54] },
        { id: 'to-bedroom', label: 'Master Bedroom', sublabel: 'Through foyer', x: 58.5, y: 44, to: 'bedroom', zoomOrigin: [59, 44] },
        { id: 'to-kitchen', label: 'Kitchen', sublabel: 'Breakfast peninsula', x: 83, y: 51, to: 'kitchen', zoomOrigin: [84, 50] },
      ],
    },
    kitchen: {
      id: 'kitchen',
      title: 'Kitchen',
      subtitle: 'Graphite lower cabinetry, warm oak uppers, speckled stone worktop and breakfast bar',
      backTo: 'living',
      backLabel: 'Living Room',
      variants: [
        { id: 'front', label: 'Front Elevation', image: '/assets/reference/modern-kitchen-interior-design-7ee903d5.webp' },
        { id: 'angle', label: '3/4 Perspective', image: '/assets/reference/modern-apartment-kitchen-interior-93c39fc0.webp' },
      ],
      hotspots: [
        { id: 'k-to-bedroom', label: 'Master Bedroom', sublabel: 'Hallway door', x: 13.5, y: 46, to: 'bedroom', zoomOrigin: [13, 46] },
        { id: 'k-to-bath', label: 'Bathroom', sublabel: 'Step inside', x: 96, y: 52, to: 'bathroom', zoomOrigin: [97, 52] },
        { id: 'k-to-living', label: 'Living & Dining', sublabel: 'Step back', x: 46, y: 84, to: 'living', zoomOrigin: [50, 70] },
      ],
    },
    bedroom: {
      id: 'bedroom',
      title: 'Master Bedroom',
      subtitle: 'Upholstered oat linen bed beneath wide Roman-blind window, vanity desk & sliding wardrobe',
      backTo: 'living',
      backLabel: 'Living Room',
      variants: [
        { id: 'primary', label: 'Signature Suite', image: '/assets/reference/modern-bedroom-interior-design-e1a67320.webp' },
        { id: 'alt', label: 'Alternate Oak Suite', image: '/assets/reference/modern-bedroom-interior-design-183287b5.webp' },
      ],
      hotspots: [
        { id: 'b-to-living', label: 'Living & Foyer', sublabel: 'Exit bedroom', x: 95, y: 54, to: 'living', zoomOrigin: [96, 54] },
      ],
    },
    bathroom: {
      id: 'bathroom',
      title: 'Bathroom',
      subtitle: 'Frameless walk-in glass shower, floating oak vanity, backlit LED mirror & wall-hung WC',
      backTo: 'kitchen',
      backLabel: 'Kitchen',
      variants: [
        { id: 'terrazzo', label: 'Terrazzo Finish', image: '/assets/reference/modern-apartment-bathroom-design-dd52fa0d.webp' },
        { id: 'white', label: 'White Gloss Tile', image: '/assets/reference/modern-apartment-bathroom-design-c8fdc23e.webp' },
      ],
      hotspots: [
        { id: 'ba-to-kitchen', label: 'Kitchen & Living', sublabel: 'Exit bathroom', x: 6.5, y: 54, to: 'kitchen', zoomOrigin: [5, 54] },
      ],
    },
    balcony: {
      id: 'balcony',
      title: 'Balcony Deck',
      subtitle: 'Hardwood deck, rattan lounge seating, warm string lights & glass-and-charcoal railing',
      backTo: 'living',
      backLabel: 'Living Room',
      variants: [
        { id: 'outward', label: 'Outward View', image: '/assets/reference/balcony-seating-with-plants-2873efd4.webp' },
        { id: 'inward', label: 'Looking Inside', image: '/assets/reference/modern-apartment-balcony-with-pl-5d1e7047.webp' },
      ],
      hotspots: [
        { id: 'bal-to-living', label: 'Living Room', sublabel: 'Step inside', x: 25, y: 48, to: 'living', zoomOrigin: [24, 48] },
      ],
    },
    plan: {
      id: 'plan',
      title: isTypeA ? '1 BHK · Grey Plan' : '1 BHK · Cream Plan',
      subtitle: 'Click any room on the 3D cutaway floor plan to step directly inside',
      backTo: 'living',
      backLabel: 'Living Room',
      variants: [{ id: 'iso', label: '3D Cutaway Plan', image: planImg }],
      hotspots: isTypeA
        ? [
            { id: 'p-living', label: 'Living Room', x: 35, y: 56, to: 'living' },
            { id: 'p-bal', label: 'Balcony', x: 23, y: 69, to: 'balcony' },
            { id: 'p-bath', label: 'Bathroom', x: 46, y: 26, to: 'bathroom' },
            { id: 'p-kitchen', label: 'Kitchen', x: 66, y: 34, to: 'kitchen' },
            { id: 'p-bed', label: 'Master Bedroom', x: 68, y: 60, to: 'bedroom' },
          ]
        : [
            { id: 'p-bed', label: 'Master Bedroom', x: 28, y: 56, to: 'bedroom' },
            { id: 'p-kitchen', label: 'Kitchen', x: 54, y: 26, to: 'kitchen' },
            { id: 'p-bath', label: 'Bathroom', x: 75, y: 28, to: 'bathroom' },
            { id: 'p-living', label: 'Living & Dining', x: 58, y: 54, to: 'living' },
            { id: 'p-bal', label: 'Balcony', x: 52, y: 76, to: 'balcony' },
          ],
    },
  }
}

export const CINEMA_ROOM_ORDER: { id: CinemaRoomId; label: string }[] = [
  { id: 'living', label: 'Living & Dining' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'bedroom', label: 'Master Bedroom' },
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'balcony', label: 'Balcony' },
  { id: 'plan', label: '3D Floor Plan' },
]
