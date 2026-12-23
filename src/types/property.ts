/**
 * Central type model for a project. Everything project-specific (building, floors, apartments,
 * pricing, amenities, branding, contact) is described by `PropertyConfig` so a new builder is a
 * new config file — never a UI change.
 */

export type DataStatus = 'official' | 'sample' | 'provisional'
/** `provisional` = reconstructed from reference imagery, not an approved drawing. */

export interface Provenance {
  status: DataStatus
  note?: string
}

export type Availability = 'available' | 'reserved' | 'booked' | 'sold'
export type Facing = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'
export type AreaUnit = 'sqft' | 'sqm'

export interface Contact {
  phone: string
  whatsapp: string // digits only, with country code, e.g. 919000000000
  email: string
  salesOffice: string
  provenance: Provenance
}

export interface BuilderInfo {
  name: string
  logoText: string
  tagline?: string
  website?: string
}

export interface Branding {
  /** Accent used by UI chrome. The building/interior colours come from the reference imagery. */
  accent: string
  accentSoft: string
  ink: string
  paper: string
}

export interface ProjectInfo {
  id: string
  slug: string
  name: string
  tagline: string
  builder: BuilderInfo
  address: { line1: string; locality: string; city: string; state: string; pin: string }
  rera: { number: string; authority: string; provenance: Provenance }
  possession: string
  provenance: Provenance
}

export interface Amenity {
  id: string
  name: string
  blurb: string
  /** Where in the building it lives, shown on the amenities slide. */
  level: string
  glyph: string
  /** Optional asset-manifest id for an architectural render of this amenity. */
  assetId?: string
}

export interface NearbyPlace {
  name: string
  category: 'transit' | 'education' | 'health' | 'retail' | 'leisure'
  distanceKm: number
}

export interface LocationInfo {
  lat: number
  lng: number
  mapEmbedUrl?: string
  nearby: NearbyPlace[]
  provenance: Provenance
}

/** Plan-view rectangle in building coordinates (metres). x → east, z → south. */
export interface Rect {
  x: number
  z: number
  w: number
  d: number
}

export interface BuildingSpec {
  /** Overall tower footprint, centred on the origin. */
  width: number
  depth: number
  podiumHeight: number
  floorHeight: number
  residentialFloors: number
  terrace: boolean
  /** Central lift + stair core, plan rect. */
  core: Rect
  /** Reference image the facade is modelled on. */
  facadeReferenceId: string
}

export type FloorKind = 'ground' | 'residential' | 'terrace'

export interface FloorDef {
  /** 0 = ground/podium, 1..n residential, n+1 terrace. */
  index: number
  label: string
  kind: FloorKind
  /** Elevation of the slab top above ground (m). */
  elevation: number
  height: number
  apartmentIds: string[]
  blurb: string
}

export interface ApartmentType {
  id: string
  name: string
  bhk: 1 | 2 | 3 | 4
  bedrooms: number
  bathrooms: number
  balconies: number
  /** Interior layout id in the interior registry. */
  interiorId: string
  /** Asset-manifest ids this type's interior is reconstructed from. */
  referenceAssetIds: string[]
  /** Fidelity of the interior reconstruction. */
  fidelity: 'reference-matched' | 'plan-only'
  provenance: Provenance
}

export interface Apartment {
  id: string
  number: string
  floor: number
  unit: string
  typeId: string
  /** Footprint in building coordinates (metres). */
  footprint: Rect
  /** Which facade the entrance balcony/windows face. */
  frontage: 'S' | 'N'
  facing: Facing
  status: Availability
  /** null → "Request price". */
  priceInr: number | null
  /** Overrides the type's computed carpet area (sq m). */
  carpetSqm?: number
  /** null/undefined → not available, never guessed. */
  builtUpSqm?: number | null
  provenance: Provenance
}

export interface PropertyConfig {
  project: ProjectInfo
  branding: Branding
  contact: Contact
  building: BuildingSpec
  floors: FloorDef[]
  apartmentTypes: ApartmentType[]
  apartments: Apartment[]
  amenities: Amenity[]
  location: LocationInfo
}
