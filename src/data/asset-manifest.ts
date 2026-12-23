/**
 * Asset manifest — the machine-readable twin of docs/ASSET_AUDIT.md and docs/ASSET_MAPPING.md.
 * `original` files live in ./images and are NEVER modified; `optimised`/`thumb` are generated
 * copies in public/assets/reference (see scripts/optimize-images.mjs).
 */

export type AssetCategory = 'exterior' | 'floor-plan' | 'living' | 'kitchen' | 'bedroom' | 'bathroom' | 'balcony' | 'foyer' | 'amenity'

export interface ManifestAsset {
  id: string
  /** Exact filename on disk, incl. any literal “…” characters from the Flow export. */
  original: string
  originalPath: string
  /** What the bytes actually are (differs from the extension for ddsr-heights.JPG). */
  sniffedFormat: 'png' | 'webp'
  width: number
  height: number
  category: AssetCategory
  title: string
  description: string
  /** Scene/room this image is evidence for. */
  roomId: string | null
  /** `layoutId` of the apartment type it belongs to (null = building / generic). */
  typeId: string | null
  /** Group = same room/design seen from different angles. */
  designGroup: string
  confidence: 'high' | 'medium' | 'low'
  usage: string
  optimised: string
  thumb: string
}

const ref = (id: string) => ({ optimised: `/assets/reference/${id}.webp`, thumb: `/assets/reference/${id}.thumb.webp` })

export const assetManifest: ManifestAsset[] = [
  {
    id: 'ddsr-heights', original: 'ddsr-heights.JPG', originalPath: 'images/ddsr-heights.JPG',
    sniffedFormat: 'webp', width: 1600, height: 1826, category: 'exterior',
    title: 'DDSR Heights — exterior (dusk render)',
    description: 'Stepped residential tower on a two-storey commercial podium with a curved corner. Taupe/sand cladding with chocolate-brown recessed bays, white cornice bands every ~4 floors, projecting balconies, warm-lit windows, three red-tile pyramid crowns with spires, jaali screens on the podium fascia and below the central crown.',
    roomId: null, typeId: null, designGroup: 'building', confidence: 'high',
    usage: 'Authority for procedural building model, palette, crown, podium and lighting mood.',
    ...ref('ddsr-heights'),
  },
  {
    id: 'plan-b', original: '3D_isometric_modern_apartment_fl…_908a6ace.png', originalPath: 'images/3D_isometric_modern_apartment_fl…_908a6ace.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'floor-plan',
    title: 'Isometric plan — 1 BHK, cream sofa (Type B)',
    description: 'Cut-away isometric: bedroom (west) with window above bed, desk and sliding wardrobe; entry hall and U-kitchen with peninsula (north); terrazzo bathroom (north-east); open living with cream L-sofa, TV on bedroom partition; balcony with glass railing off the living room.',
    roomId: null, typeId: 'type-b', designGroup: 'plan-b', confidence: 'high',
    usage: 'Topology + furniture placement authority for Type B. Matches the room renders.',
    ...ref('3d-isometric-modern-apartment-fl-908a6ace'),
  },
  {
    id: 'plan-a', original: '3D_isometric_apartment_floor_plan_c7513910.png', originalPath: 'images/3D_isometric_apartment_floor_plan_c7513910.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'floor-plan',
    title: 'Isometric plan — 1 BHK, grey sofa (Type A)',
    description: 'Cut-away isometric: grey L-sofa living room with balcony (black bar railing, string lights), TV on partition, entry and terrazzo bathroom (north), island kitchen with 3 stools (north-east), bedroom with white/navy bedding and two sliding wardrobes (south-east).',
    roomId: null, typeId: 'type-a', designGroup: 'plan-a', confidence: 'high',
    usage: 'Only evidence for Type A. No eye-level renders exist, so Type A is a plan-only reconstruction.',
    ...ref('3d-isometric-apartment-floor-plan-c7513910'),
  },
  {
    id: 'living-1', original: 'Modern_living_room_interior_design_8bb3636a.png', originalPath: 'images/Modern_living_room_interior_design_8bb3636a.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'living',
    title: 'Living room — wide view toward balcony & kitchen',
    description: 'Cream bouclé L-sofa with chaise, round oak coffee table with 4 block legs, jute rug, low oak TV unit under wall-mounted TV, fiddle-leaf fig and monstera, floor lamp. Black-framed floor-to-ceiling sliding door (left) to balcony; open kitchen with steel fridge, oak uppers and peninsula with 2 stools (right).',
    roomId: 'living', typeId: 'type-b', designGroup: 'living', confidence: 'high',
    usage: 'Living room geometry, furniture, materials, door position.',
    ...ref('modern-living-room-interior-design-8bb3636a'),
  },
  {
    id: 'living-2', original: 'Modern_living_room_interior_design_31496939.png', originalPath: 'images/Modern_living_room_interior_design_31496939.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'living',
    title: 'Living room — reverse angle toward entry door',
    description: 'Same design as living-1 from the sofa side: second window with sheer curtain beside the TV, pendant lights over the peninsula, white panel entry door at right, framed art, terracotta-potted fig. Coffee table base differs slightly (cross-stretcher) — a generation inconsistency, treated as the same piece.',
    roomId: 'living', typeId: 'type-b', designGroup: 'living', confidence: 'medium',
    usage: 'Second angle: pendants, window, curtain, entry door position.',
    ...ref('modern-living-room-interior-design-31496939'),
  },
  {
    id: 'kitchen-1', original: 'Modern_apartment_kitchen_interior_93c39fc0.png', originalPath: 'images/Modern_apartment_kitchen_interior_93c39fc0.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'kitchen',
    title: 'Kitchen — U-shape with peninsula (3/4 view)',
    description: 'Graphite lower cabinets, oak-veneer upper cabinets, steel chimney hood, induction hob, built-in oven, steel sink, speckled stone worktop with waterfall peninsula end, glazed square-tile backsplash, tall black-steel fridge-freezer, window at right, doorway left.',
    roomId: 'kitchen', typeId: 'type-b', designGroup: 'kitchen', confidence: 'high',
    usage: 'Kitchen cabinet layout, materials, appliances.',
    ...ref('modern-apartment-kitchen-interior-93c39fc0'),
  },
  {
    id: 'kitchen-2', original: 'Modern_kitchen_interior_design_7ee903d5.png', originalPath: 'images/Modern_kitchen_interior_design_7ee903d5.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'kitchen',
    title: 'Kitchen — front elevation',
    description: 'Same kitchen from the living side: rattan-seat stools, speckled stone splashback (instead of tile), coat hooks and entry door visible at left, bathroom vanity visible through the right doorway.',
    roomId: 'kitchen', typeId: 'type-b', designGroup: 'kitchen', confidence: 'medium',
    usage: 'Front elevation; reveals hall + bathroom adjacency. Splashback differs from kitchen-1 (stone vs tile) — stone chosen (matches plan-b).',
    ...ref('modern-kitchen-interior-design-7ee903d5'),
  },
  {
    id: 'bedroom-1', original: 'Modern_bedroom_interior_design_e1a67320.png', originalPath: 'images/Modern_bedroom_interior_design_e1a67320.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'bedroom',
    title: 'Master bedroom — window above bed, frosted-glass wardrobe',
    description: 'Upholstered oat headboard bed with layered linen, brass reading lamp, oak bedside tables, window with roman blind above headboard, oval-mirror dressing table, oak-framed 3-panel sliding wardrobe (two frosted, one clear), jute rug.',
    roomId: 'bedroom', typeId: 'type-b', designGroup: 'bedroom-a', confidence: 'high',
    usage: 'Type B master bedroom (matches plan-b: window above bed, desk, sliding wardrobe).',
    ...ref('modern-bedroom-interior-design-e1a67320'),
  },
  {
    id: 'bedroom-2', original: 'Modern_bedroom_interior_design_183287b5.png', originalPath: 'images/Modern_bedroom_interior_design_183287b5.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'bedroom',
    title: 'Bedroom — alternate design (solid-oak wardrobe, side window)',
    description: 'Different design from bedroom-1: bed against the long wall, tall window with roman blind and radiator at left, desk + chair + oval mirror, solid oak/frosted sliding wardrobe with open section, wicker basket. Matches no supplied plan.',
    roomId: 'bedroom', typeId: null, designGroup: 'bedroom-b', confidence: 'medium',
    usage: 'Reserved as an alternate bedroom finish for a future type; NOT merged into bedroom-1. Not used in Type B.',
    ...ref('modern-bedroom-interior-design-183287b5'),
  },
  {
    id: 'bath-1', original: 'Modern_apartment_bathroom_design_dd52fa0d.png', originalPath: 'images/Modern_apartment_bathroom_design_dd52fa0d.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'bathroom',
    title: 'Bathroom — terrazzo shower wall, beige tile',
    description: 'Walk-in glass shower with terrazzo walls + niche, wall-hung oak vanity with white countertop basin, LED-backlit mirror, towel radiator, wall-hung WC with flush plate, terrazzo floor, beige rectified wall tile.',
    roomId: 'bathroom', typeId: 'type-b', designGroup: 'bath-terrazzo', confidence: 'high',
    usage: 'Type B bathroom (plan-b shows terrazzo shower wall).',
    ...ref('modern-apartment-bathroom-design-dd52fa0d'),
  },
  {
    id: 'bath-2', original: 'Modern_apartment_bathroom_design_c8fdc23e.png', originalPath: 'images/Modern_apartment_bathroom_design_c8fdc23e.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'bathroom',
    title: 'Bathroom — white gloss tile variant',
    description: 'Same fixtures and plan as bath-1 but white glossy 300×100 wall tile throughout (no terrazzo shower wall), terrazzo floor. A finish variant, kept as an optional material set.',
    roomId: 'bathroom', typeId: null, designGroup: 'bath-white', confidence: 'medium',
    usage: 'Optional “White” finish option for the bathroom. Not mixed into the Terrazzo set.',
    ...ref('modern-apartment-bathroom-design-c8fdc23e'),
  },
  {
    id: 'balcony-1', original: 'Balcony_seating_with_plants_2873efd4.png', originalPath: 'images/Balcony_seating_with_plants_2873efd4.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'balcony',
    title: 'Balcony — from inside through sliding doors',
    description: 'Black-framed triple-track sliding doors, hardwood deck, two rattan armchairs, round bistro table, potted fig and shrubs, string lights, black rail with glass infill, neighbouring low-rise and trees beyond.',
    roomId: 'balcony', typeId: 'type-b', designGroup: 'balcony', confidence: 'high',
    usage: 'Balcony furniture, deck, door frame, outdoor backdrop (cropped sky/tree-line).',
    ...ref('balcony-seating-with-plants-2873efd4'),
  },
  {
    id: 'balcony-2', original: 'Modern_apartment_balcony_with_pl…_5d1e7047.png', originalPath: 'images/Modern_apartment_balcony_with_pl…_5d1e7047.png',
    sniffedFormat: 'png', width: 2720, height: 1530, category: 'balcony',
    title: 'Balcony — exterior view back into the living room',
    description: 'Glass-and-steel railing with string lights, deck, two rattan chairs, planters; through the sliding door the cream sofa, round coffee table, jute rug and steel fridge are visible — proving the balcony opens off the living room.',
    roomId: 'balcony', typeId: 'type-b', designGroup: 'balcony', confidence: 'high',
    usage: 'Confirms balcony ↔ living adjacency and railing style (glass infill, charcoal frame).',
    ...ref('modern-apartment-balcony-with-pl-5d1e7047'),
  },
]

export const assetById = (id: string): ManifestAsset | undefined => assetManifest.find((a) => a.id === id)
export const assetsForRoom = (typeId: string, roomId: string) =>
  assetManifest.filter((a) => a.roomId === roomId && (a.typeId === typeId || a.typeId === null) && a.designGroup !== 'bath-white')
