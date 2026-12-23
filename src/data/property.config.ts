import type { Apartment, ApartmentType, Availability, FloorDef, PropertyConfig } from '@/types/property'
import { computeCarpetSqm, getInterior } from './interiors'

/**
 * DDSR Heights — the one configured project. To onboard another builder, copy this file, change
 * the data and register it in `src/data/projects.ts`. No UI component contains project data.
 *
 * Provenance legend:  official = supplied approved data · provisional = reconstructed from the
 * reference images · sample = placeholder invented for the demo (shown with a badge in the UI).
 */

const SAMPLE = { status: 'sample', note: 'Placeholder — replace with approved project data.' } as const
const PROVISIONAL = { status: 'provisional', note: 'Reconstructed from reference imagery; not an approved drawing.' } as const

const RES_FLOORS = 16
const PODIUM_H = 5.2
const FLOOR_H = 3.05

const types: ApartmentType[] = [
  {
    id: 'type-b', name: '1 BHK · Cream', bhk: 1, bedrooms: 1, bathrooms: 1, balconies: 1,
    interiorId: 'type-b', fidelity: 'reference-matched',
    referenceAssetIds: ['plan-b', 'living-1', 'living-2', 'kitchen-1', 'kitchen-2', 'bedroom-1', 'bath-1', 'balcony-1', 'balcony-2'],
    provenance: PROVISIONAL,
  },
  {
    id: 'type-a', name: '1 BHK · Grey', bhk: 1, bedrooms: 1, bathrooms: 1, balconies: 1,
    interiorId: 'type-a', fidelity: 'plan-only', referenceAssetIds: ['plan-a'],
    provenance: PROVISIONAL,
  },
]

/** Deterministic availability so the demo is stable between reloads (sample data). */
const statusFor = (floor: number, unit: number): Availability => {
  const r = (floor * 7 + unit * 13 + floor * unit) % 10
  if (r < 2) return 'sold'
  if (r === 2) return 'booked'
  if (r === 3) return 'reserved'
  return 'available'
}

/** Unit slots per residential floor: [unit, footprint, frontage, type, facing]. */
const slots = [
  { unit: 1, footprint: { x: -16, z: 1.5, w: 11.5, d: 7 }, frontage: 'S' as const, typeId: 'type-b', facing: 'S' as const },
  { unit: 2, footprint: { x: 4.5, z: 1.5, w: 11.5, d: 7 }, frontage: 'S' as const, typeId: 'type-a', facing: 'S' as const },
  { unit: 3, footprint: { x: 4.5, z: -8.5, w: 11.5, d: 7 }, frontage: 'N' as const, typeId: 'type-b', facing: 'N' as const },
  { unit: 4, footprint: { x: -16, z: -8.5, w: 11.5, d: 7 }, frontage: 'N' as const, typeId: 'type-a', facing: 'N' as const },
]

const carpetByType = Object.fromEntries(types.map((t) => [t.id, computeCarpetSqm(getInterior(t.interiorId))]))

const apartments: Apartment[] = []
for (let f = 1; f <= RES_FLOORS; f++) {
  for (const s of slots) {
    const carpet = carpetByType[s.typeId]
    // Sample pricing: ₹/sq ft on carpet rises with height; top-floor corner units are "Request price".
    const sqft = carpet * 10.7639
    const rate = 11800 + f * 90 + (s.facing === 'S' ? 250 : 0)
    const request = f >= 15 && s.unit === 1
    apartments.push({
      id: `${f}0${s.unit}`,
      number: `${f}0${s.unit}`,
      floor: f,
      unit: String(s.unit).padStart(2, '0'),
      typeId: s.typeId,
      footprint: s.footprint,
      frontage: s.frontage,
      facing: s.facing,
      status: statusFor(f, s.unit),
      priceInr: request ? null : Math.round((sqft * rate) / 50_000) * 50_000,
      builtUpSqm: null, // never guessed — built-up area is not supplied
      provenance: SAMPLE,
    })
  }
}

const floors: FloorDef[] = [
  {
    index: 0, label: 'Ground · Podium', kind: 'ground', elevation: 0, height: PODIUM_H, apartmentIds: [],
    blurb: 'Double-height commercial podium, residential lobby, lift & stair core, stilt parking.',
  },
  ...Array.from({ length: RES_FLOORS }, (_, i): FloorDef => {
    const n = i + 1
    return {
      index: n, label: `Floor ${String(n).padStart(2, '0')}`, kind: 'residential',
      elevation: PODIUM_H + i * FLOOR_H, height: FLOOR_H,
      apartmentIds: apartments.filter((a) => a.floor === n).map((a) => a.id),
      blurb: `${slots.length} residences around the central lift core.`,
    }
  }),
  {
    index: RES_FLOORS + 1, label: 'Terrace', kind: 'terrace', elevation: PODIUM_H + RES_FLOORS * FLOOR_H, height: 2.2,
    apartmentIds: [], blurb: 'Sky terrace beneath the crown: lounge deck, yoga lawn and water features.',
  },
]

export const ddsrHeights: PropertyConfig = {
  project: {
    id: 'ddsr-heights', slug: 'ddsr-heights', name: 'DDSR Heights',
    tagline: 'Live above the skyline.',
    builder: { name: 'DDSR', logoText: 'DDSR', tagline: 'Developers' },
    address: { line1: 'Plot No. 00, Sector 00 (sample)', locality: 'Sample Locality', city: 'Navi Mumbai', state: 'Maharashtra', pin: '400000' },
    rera: { number: 'P00000000000 — SAMPLE, not a real registration', authority: 'MahaRERA', provenance: SAMPLE },
    possession: 'December 2028 (sample)',
    provenance: { status: 'official', note: 'Name and elevation taken from the supplied render. Address, RERA and possession are sample data.' },
  },
  branding: { accent: '#b08a57', accentSoft: '#d9c19a', ink: '#1d1a17', paper: '#f4efe8' },
  contact: {
    phone: '+91 00000 00000', whatsapp: '910000000000', email: 'sales@example.com',
    salesOffice: 'Site sales office, DDSR Heights (sample)', provenance: SAMPLE,
  },
  building: {
    width: 32, depth: 18, podiumHeight: PODIUM_H, floorHeight: FLOOR_H, residentialFloors: RES_FLOORS,
    terrace: true, core: { x: -4.5, z: -3, w: 9, d: 6 }, facadeReferenceId: 'ddsr-heights',
  },
  floors,
  apartmentTypes: types,
  apartments,
  amenities: [
    { id: 'sky', name: 'Sky Lounge Terrace', blurb: 'Landscaped terrace deck beneath the crown with 360° skyline views.', level: 'Terrace', glyph: '◐' },
    { id: 'gym', name: 'Fitness Studio', blurb: 'Air-conditioned gym with cardio and strength zones.', level: 'Podium', glyph: '◈' },
    { id: 'kids', name: "Children's Play Zone", blurb: 'Soft-surface play area with seating for guardians.', level: 'Podium', glyph: '◒' },
    { id: 'yoga', name: 'Yoga & Meditation Deck', blurb: 'Quiet open-air deck for sunrise practice.', level: 'Terrace', glyph: '◌' },
    { id: 'security', name: '24×7 Security & CCTV', blurb: 'Gated entry, video door-phone and CCTV coverage of common areas.', level: 'Ground', glyph: '◉' },
    { id: 'power', name: 'Power Backup', blurb: 'Generator backup for lifts and common areas.', level: 'Service', glyph: '◇' },
    { id: 'parking', name: 'Covered Parking + EV', blurb: 'Stilt parking with EV-ready bays.', level: 'Ground', glyph: '◫' },
    { id: 'water', name: 'Rainwater Harvesting', blurb: 'Rainwater recharge and sewage treatment.', level: 'Site', glyph: '◍' },
  ],
  location: {
    lat: 19.033, lng: 73.0297,
    mapEmbedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=73.0147%2C19.0230%2C73.0447%2C19.0430&layer=mapnik&marker=19.033%2C73.0297',
    nearby: [
      { name: 'Railway station', category: 'transit', distanceKm: 1.2 },
      { name: 'Reputed school', category: 'education', distanceKm: 0.8 },
      { name: 'Multi-speciality hospital', category: 'health', distanceKm: 2.1 },
      { name: 'Shopping mall', category: 'retail', distanceKm: 1.6 },
      { name: 'Central park', category: 'leisure', distanceKm: 0.6 },
    ],
    provenance: SAMPLE,
  },
}

export { carpetByType }
