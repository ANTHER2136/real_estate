import type { InteriorLayout } from '@/types/interior'

/**
 * Ground · Podium Covered Stilt Parking & Residential Lift Lobby walkthrough layout.
 * Plan coords: x east (0..36 m), z south (0..22 m), ceiling height 3.4 m.
 * Conforms to `InteriorLayout` so WalkController, A* doorway pathing, Guided/Free/Scroll modes,
 * mobile joystick, and the Parked Cars / Empty Deck toggle all work natively.
 */
export const PARKING_H = 3.4

export interface ParkingBayDef {
  id: string
  label: string
  x: number
  z: number
  w: number
  d: number
  kind: 'ev' | 'accessible' | 'car'
  /** Car heading in radians (0 = +Z, Math.PI = -Z) */
  rotY: number
  car?: { color: string; suv: boolean }
}

export interface ScooterSlotDef {
  id: string
  x: number
  z: number
  color?: string
}

export const PARKING_BAYS: ParkingBayDef[] = [
  // North Row: 4 EV Fast-Charging Bays + 6 Resident Car Bays (z = 2.8, bays span z = 0.25..5.35)
  { id: 'ev-1', label: 'EV-01', x: 3.6,  z: 2.8, w: 2.9, d: 5.1, kind: 'ev',  rotY: 0,       car: { color: '#dce0e5', suv: true } },
  { id: 'ev-2', label: 'EV-02', x: 6.6,  z: 2.8, w: 2.9, d: 5.1, kind: 'ev',  rotY: 0,       car: { color: '#2b435c', suv: false } },
  { id: 'ev-3', label: 'EV-03', x: 9.6,  z: 2.8, w: 2.9, d: 5.1, kind: 'ev',  rotY: 0 }, // Open EV bay so charger & green floor pad read clearly
  { id: 'ev-4', label: 'EV-04', x: 12.6, z: 2.8, w: 2.9, d: 5.1, kind: 'ev',  rotY: 0,       car: { color: '#394f44', suv: true } },
  { id: 'p-05', label: 'P-05',  x: 15.6, z: 2.8, w: 2.9, d: 5.1, kind: 'car', rotY: 0,       car: { color: '#21252c', suv: false } },
  { id: 'p-06', label: 'P-06',  x: 18.6, z: 2.8, w: 2.9, d: 5.1, kind: 'car', rotY: Math.PI, car: { color: '#7a2b30', suv: true } },
  { id: 'p-07', label: 'P-07',  x: 21.6, z: 2.8, w: 2.9, d: 5.1, kind: 'car', rotY: 0 }, // Open resident bay
  { id: 'p-08', label: 'P-08',  x: 24.6, z: 2.8, w: 2.9, d: 5.1, kind: 'car', rotY: 0,       car: { color: '#c4c9cf', suv: false } },
  { id: 'p-09', label: 'P-09',  x: 27.6, z: 2.8, w: 2.9, d: 5.1, kind: 'car', rotY: Math.PI, car: { color: '#9c8668', suv: true } },
  { id: 'p-10', label: 'P-10',  x: 30.6, z: 2.8, w: 2.9, d: 5.1, kind: 'car', rotY: 0 }, // Open resident bay

  // South-West Wing: 2 Priority Accessible Bays adjacent to Lift Lobby (z = 18.9)
  { id: 'acc-1', label: 'ACC-01', x: 8.6,  z: 18.9, w: 3.1, d: 5.1, kind: 'accessible', rotY: Math.PI, car: { color: '#34495e', suv: false } },
  { id: 'acc-2', label: 'ACC-02', x: 11.8, z: 18.9, w: 3.1, d: 5.1, kind: 'accessible', rotY: Math.PI }, // Open accessible bay

  // South-East Wing: 4 Covered Resident Car Bays (z = 18.9)
  { id: 'p-11', label: 'P-11', x: 24.6, z: 18.9, w: 2.9, d: 5.1, kind: 'car', rotY: Math.PI, car: { color: '#d7d2c8', suv: true } },
  { id: 'p-12', label: 'P-12', x: 27.6, z: 18.9, w: 2.9, d: 5.1, kind: 'car', rotY: Math.PI, car: { color: '#272c34', suv: false } },
  { id: 'p-13', label: 'P-13', x: 30.6, z: 18.9, w: 2.9, d: 5.1, kind: 'car', rotY: Math.PI }, // Open bay
  { id: 'p-14', label: 'P-14', x: 33.6, z: 18.9, w: 2.9, d: 5.1, kind: 'car', rotY: Math.PI, car: { color: '#58333a', suv: true } },
]

export const SCOOTER_SLOTS: ScooterSlotDef[] = [
  { id: 'sc-1', x: 1.5, z: 19.6, color: '#c8493a' },
  { id: 'sc-2', x: 2.4, z: 19.6, color: '#e6e1d7' },
  { id: 'sc-3', x: 3.3, z: 19.6, color: '#2d577c' },
  { id: 'sc-4', x: 4.2, z: 19.6 },
  { id: 'sc-5', x: 5.1, z: 19.6, color: '#3a6d4c' },
  { id: 'sc-6', x: 6.0, z: 19.6, color: '#d09b38' },
]

export const PARKING_COLUMNS: [number, number][] = [
  // North structural grid cleanly between parking bays (z = 5.15)
  [2.1, 5.15], [8.1, 5.15], [14.1, 5.15], [20.1, 5.15], [26.1, 5.15], [32.1, 5.15],
  // South structural grid cleanly flanking bays & clear of Lift Lobby (x: 13.5..22.5)
  [2.1, 15.6], [7.0, 15.6], [23.1, 15.6], [29.1, 15.6], [35.1, 15.6],
]

/** Build collision obstacles for parked vehicles + columns + concierge desk. */
const parkingFurnitureCollisions: InteriorLayout['furniture'] = [
  // Parked cars (disabled automatically in Empty Deck mode!)
  ...PARKING_BAYS.filter((b) => b.car).map((b) => ({
    id: `col-${b.id}`,
    type: 'Nothing',
    pos: [b.x, b.z] as [number, number],
    blocks: [2.05, 4.45] as [number, number],
  })),
  // Scooter rack block (disabled in Empty Deck mode)
  { id: 'col-scooters', type: 'Nothing', pos: [3.75, 19.6], blocks: [5.4, 2.0] },
  // Concierge desk inside Lift Lobby
  { id: 'col-concierge', type: 'Nothing', pos: [15.0, 16.5], blocks: [1.3, 2.6] },
  // Guard booth right inside West Entry
  { id: 'col-guard', type: 'Nothing', pos: [1.4, 13.2], blocks: [2.2, 2.6] },
]

export const podiumParkingLayout: InteriorLayout = {
  id: 'podium-parking',
  name: 'Ground · Podium Parking',
  size: [36, 22],
  wallHeight: PARKING_H,
  fidelity: 'plan-only',
  outlook: 'S',
  note: 'Interactive 3D Ground · Podium covered stilt parking deck, EV charging zone, two-wheeler bay and marble lift lobby.',
  rooms: [
    { id: 'entry',    name: 'Entry Ramp & Security',   kind: 'hall',     rect: [0, 5.4, 6.2, 12.2],     floor: 'tile-grey', ceiling: true, blurb: 'Boom-barrier security checkpoint, guard cabin, 2.4 m height bar and wide driving lane.', referenceAssetIds: [] },
    { id: 'ev',       name: 'EV Charging Zone',        kind: 'utility',  rect: [2.1, 0, 14.1, 5.4],     floor: 'tile-grey', ceiling: true, blurb: 'Four dedicated EV fast-charging bays with glowing DC pedestals and emerald floor markings.', referenceAssetIds: [] },
    { id: 'aisle',    name: 'Main Parking Aisle',      kind: 'passage',  rect: [6.2, 5.4, 29.8, 12.2],  floor: 'tile-grey', ceiling: true, blurb: '6.2 m wide bidirectional driving aisle with overhead HVAC ducts, fire sprinklers and LED battens.', referenceAssetIds: [] },
    { id: 'lobby',    name: 'Lift Lobby & Concierge',  kind: 'living',   rect: [13.5, 12.2, 22.5, 22],  floor: 'terrazzo',  ceiling: true, blurb: 'Air-conditioned glass-enclosed marble lift lobby with twin elevators, concierge desk and seating.', referenceAssetIds: [] },
    { id: 'twowheel', name: 'Two-Wheeler & Priority',  kind: 'utility',  rect: [0, 12.2, 13.5, 22],     floor: 'tile-grey', ceiling: true, blurb: 'Dedicated scooter & bike slots plus extra-wide accessible bays next to the lift lobby.', referenceAssetIds: [] },
    { id: 'exit',     name: 'East Wing & Exit Ramp',   kind: 'passage',  rect: [22.5, 5.4, 36, 22],     floor: 'tile-grey', ceiling: true, blurb: 'East covered resident bays leading smoothly to the daylight exit ramp and convex traffic mirror.', referenceAssetIds: [] },
  ],
  walls: [
    // Perimeter structural walls of Ground · Podium Parking
    { id: 'p-north', from: [0, 0],   to: [36, 0],  thickness: 0.3, exterior: true, finish: ['stucco', 'paint'] },
    { id: 'p-south', from: [0, 22],  to: [36, 22], thickness: 0.3, exterior: true, finish: ['paint', 'stucco'] },
    // West wall with 5.0 m Entry Ramp Portal (z = 6.2..11.2, blocked by closed/portal boundary at x = 0 via exterior rail)
    { id: 'p-west-n', from: [0, 0],    to: [0, 6.2],  thickness: 0.3, exterior: true, finish: ['stucco', 'paint'] },
    { id: 'p-west-s', from: [0, 11.2], to: [0, 22],   thickness: 0.3, exterior: true, finish: ['stucco', 'paint'] },
    { id: 'p-west-rail', from: [0.1, 6.2], to: [0.1, 11.2], thickness: 0.12, railing: true, height: 1.0 },
    // East wall with 5.0 m Exit Ramp Portal (z = 6.2..11.2)
    { id: 'p-east-n', from: [36, 0],    to: [36, 6.2], thickness: 0.3, exterior: true, finish: ['paint', 'stucco'] },
    { id: 'p-east-s', from: [36, 11.2], to: [36, 22],  thickness: 0.3, exterior: true, finish: ['paint', 'stucco'] },
    { id: 'p-east-rail', from: [35.9, 6.2], to: [35.9, 11.2], thickness: 0.12, railing: true, height: 1.0 },
    // Glass-enclosed Residential Lift Lobby partitions (wide 3.0 m open automatic sliding entrance at x = 16.5..19.5)
    { id: 'lob-w', from: [13.5, 12.2], to: [13.5, 22], thickness: 0.18, finish: ['paint', 'paint'] },
    { id: 'lob-e', from: [22.5, 12.2], to: [22.5, 22], thickness: 0.18, finish: ['paint', 'paint'] },
    {
      id: 'lob-n', from: [13.5, 12.2], to: [22.5, 12.2], thickness: 0.16, finish: ['paint', 'paint'],
      openings: [{ kind: 'archway', at: 3.0, width: 3.0, head: 2.55 }],
    },
    // Structural columns represented as solid collision pillars (rendered with safety striping in ParkingInterior)
    ...PARKING_COLUMNS.map(([cx, cz], i) => ({
      id: `col-wall-${i}`,
      from: [cx - 0.24, cz] as [number, number],
      to: [cx + 0.24, cz] as [number, number],
      thickness: 0.48,
      finish: ['paint', 'paint'] as ['paint', 'paint'],
    })),
  ],
  furniture: parkingFurnitureCollisions,
  stations: [
    { id: 'p-entry',    roomId: 'entry',    label: 'Entry Ramp',      pos: [3.4, 8.7],  look: [15.5, 8.5],  caption: 'Boom-barrier security entry opening onto the illuminated 6.2 m driving aisle.' },
    { id: 'p-ev',       roomId: 'ev',       label: 'EV Charging',     pos: [8.4, 7.6],  look: [8.4, 1.8],   caption: 'Four EV-ready fast-charging bays with glowing pedestals and green bay floor markings.' },
    { id: 'p-aisle',    roomId: 'aisle',    label: 'Main Aisle',      pos: [18.0, 8.2], look: [27.5, 4.2],  caption: 'Covered resident parking bays, overhead ventilation ducts, fire sprinklers and LED battens.' },
    { id: 'p-lobby',    roomId: 'lobby',    label: 'Lift Lobby',      pos: [18.0, 14.5], look: [18.0, 20.8], caption: 'Walk straight from the zebra crossing into the marble-and-glass elevator lobby & concierge.' },
    { id: 'p-twowheel', roomId: 'twowheel', label: 'Two-Wheelers',    pos: [5.4, 14.2], look: [5.2, 19.6],  caption: 'Dedicated two-wheeler bays alongside extra-wide accessible parking next to the lift core.' },
    { id: 'p-exit',     roomId: 'exit',     label: 'East Wing & Exit', pos: [30.8, 8.7], look: [27.5, 16.5], caption: 'East covered parking bays leading out via the daylight exit portal and convex safety mirror.' },
  ],
  hotspots: [
    { id: 'ph-entry',    label: 'Entry Ramp',     pos: [4.2, 2.0, 8.7],   goto: 'p-entry' },
    { id: 'ph-ev',       label: 'EV Charging',    pos: [8.4, 2.0, 4.2],   goto: 'p-ev' },
    { id: 'ph-aisle',    label: 'Main Aisle',     pos: [18.0, 2.0, 8.2],  goto: 'p-aisle' },
    { id: 'ph-lobby',    label: 'Lift Lobby',     pos: [18.0, 2.0, 15.2], goto: 'p-lobby' },
    { id: 'ph-twowheel', label: 'Two-Wheelers',   pos: [4.6, 2.0, 17.0],  goto: 'p-twowheel' },
    { id: 'ph-exit',     label: 'Exit Ramp',      pos: [32.2, 2.0, 8.7],  goto: 'p-exit' },
  ],
  lights: [
    { kind: 'point', pos: [6.0, 3.0, 8.6],  intensity: 14, distance: 16, color: '#eef4ff' },
    { kind: 'point', pos: [14.0, 3.0, 8.6], intensity: 14, distance: 16, color: '#eef4ff' },
    { kind: 'point', pos: [22.0, 3.0, 8.6], intensity: 14, distance: 16, color: '#eef4ff' },
    { kind: 'point', pos: [30.0, 3.0, 8.6], intensity: 14, distance: 16, color: '#eef4ff' },
    { kind: 'point', pos: [18.0, 2.9, 16.5], intensity: 14, distance: 13, color: '#ffe6bd' },
    { kind: 'point', pos: [6.0, 3.0, 15.5], intensity: 11, distance: 14, color: '#eef4ff' },
    { kind: 'point', pos: [29.0, 3.0, 15.5], intensity: 11, distance: 14, color: '#eef4ff' },
  ],
  spawn: { pos: [3.4, 8.7], look: [15.5, 8.5] },
}
