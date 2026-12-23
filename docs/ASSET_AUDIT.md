# Asset Audit

Audited: every file in `./images/` (13 files, 2 literal `…` characters in filenames). Originals are **never modified**.
Optimised WebP copies (1920 px + 480 px thumb) are generated into `public/assets/reference/` by `npm run assets:optimize`.
Machine-readable twin: `src/data/asset-manifest.ts`. Raw metrics: `docs/asset-report.json`.

## Findings that change the build

| # | Finding | Consequence |
|---|---------|-------------|
| 1 | `ddsr-heights.JPG` is **a WebP file with a .JPG extension** (RIFF/WEBP header, 1600×1826). Windows Photo/GDI+ cannot open it. | Loaded by byte sniffing; optimised copy is a real `.webp`. Original untouched. |
| 2 | Two filenames contain the literal character `…` (`…_908a6ace.png`, `…_5d1e7047.png`). | Manifest stores exact names; web copies use ASCII slugs. |
| 3 | Brief listed `…c8fdc2c3`; on disk it is `…c8fdc23e`. | Real name used. |
| 4 | Every interior/plan image is 2720×1530 PNG with an alpha channel and a small Gemini sparkle watermark (bottom-right). | Not used as textures directly; watermark is outside any crop used. |
| 5 | **None of the images is a 360° panorama.** They are perspective renders. | No photo-sphere is used. Rooms are real 3D geometry; photos are shown only as "Reference" side-by-side overlays and (cropped sky/tree-line) as a distant outdoor backdrop. |
| 6 | Interiors are northern-European in style (radiators, low-rise neighbours); the building is an Indian high-rise. | Kept as supplied (user's design authority). Noted as a branding/context mismatch to resolve with the builder. |
| 7 | Only **one** apartment type has eye-level renders (Type B). Type A has a plan only. | Type B = *reference-matched*. Type A = *plan-only reconstruction*, labelled in the UI. |
| 8 | No dimensions, areas, RERA number, price or floor count are supplied anywhere. | All such data is labelled **sample/provisional** in config and in the UI. |

## Inventory

| id | Original file | Real format | Size | Category | What it shows | Conf. |
|----|---------------|-------------|------|----------|---------------|-------|
| ddsr-heights | `ddsr-heights.JPG` | WebP | 1600×1826 | exterior | Tower + commercial podium, dusk | high |
| plan-b | `3D_isometric_modern_apartment_fl…_908a6ace.png` | PNG | 2720×1530 | floor plan | 1 BHK, cream sofa | high |
| plan-a | `3D_isometric_apartment_floor_plan_c7513910.png` | PNG | 2720×1530 | floor plan | 1 BHK, grey sofa, island kitchen | high |
| living-1 | `Modern_living_room_interior_design_8bb3636a.png` | PNG | 2720×1530 | living | wide, toward balcony/kitchen | high |
| living-2 | `Modern_living_room_interior_design_31496939.png` | PNG | 2720×1530 | living | reverse, toward entry door | medium |
| kitchen-1 | `Modern_apartment_kitchen_interior_93c39fc0.png` | PNG | 2720×1530 | kitchen | 3/4 view, tile splashback | high |
| kitchen-2 | `Modern_kitchen_interior_design_7ee903d5.png` | PNG | 2720×1530 | kitchen | front, stone splashback, rattan stools | medium |
| bedroom-1 | `Modern_bedroom_interior_design_e1a67320.png` | PNG | 2720×1530 | bedroom | window above bed, frosted wardrobe | high |
| bedroom-2 | `Modern_bedroom_interior_design_183287b5.png` | PNG | 2720×1530 | bedroom | **different design**: side window, oak wardrobe | medium |
| bath-1 | `Modern_apartment_bathroom_design_dd52fa0d.png` | PNG | 2720×1530 | bathroom | terrazzo shower wall, beige tile | high |
| bath-2 | `Modern_apartment_bathroom_design_c8fdc23e.png` | PNG | 2720×1530 | bathroom | white gloss tile variant | medium |
| balcony-1 | `Balcony_seating_with_plants_2873efd4.png` | PNG | 2720×1530 | balcony | from inside via sliding doors | high |
| balcony-2 | `Modern_apartment_balcony_with_pl…_5d1e7047.png` | PNG | 2720×1530 | balcony | from outside, living room visible | high |

## Material & colour evidence (sampled by eye from the renders, then tuned in the 3D scene)

* **Floor** — natural European-oak plank, wide, matte-satin. Wall — warm white (≈ #EFEBE4). Ceiling — white, recessed downlights.
* **Kitchen** — graphite lowers (≈ #3A3C3E), oak-veneer uppers, speckled cream stone worktop/splashback, black-steel fridge, steel hood.
* **Bedroom** — oat linen bedding, oat upholstered headboard, oak furniture, brass lamp, jute rug.
* **Bathroom** — wall-hung oak vanity, white countertop basin, LED mirror, terrazzo (warm grey with beige/white chips), glass shower, chrome radiator.
* **Doors/windows** — charcoal-black aluminium frames (sliding), white uPVC window in bedroom, white panel interior doors with brushed steel lever.
* **Exterior** — taupe/sand cladding (≈ #B39B7C), chocolate-brown recess bays (≈ #7A6350), white cornices, terracotta pyramid roofs (≈ #A4452F).

## Known inconsistencies inside the AI-generated set

* Living-1 vs living-2: coffee-table base and fig-plant pot differ (treated as one object; the 4-block base from living-1 is used).
* Kitchen-1 vs kitchen-2: splashback (square tile vs speckled stone) and stool seats (fabric vs rattan). Stone + rattan is used (matches plan-b and the balcony chairs).
* Bedroom-2 does not appear in either plan, so it is not placed in any apartment (see ASSET_MAPPING).
