# Architecture

Vite + React 19 + TypeScript, rendered with three.js through React Three Fiber. Single page; routes `/` and `/project/:slug`.

## Data flow
`src/data/property.config.ts` (one `PropertyConfig` per builder project) -> `src/data/projects.ts` registry -> zustand store (`src/store/useAppStore.ts`) -> UI (`src/components`) and 3D (`src/three`). No component contains project data. To add a builder: copy the config, register it, add interior layouts if the apartment types differ.

Every value carries provenance (`official | provisional | sample`); the UI badges anything that is not official (RERA number, address, pricing, areas). Built-up area is `null` ("Not available") rather than guessed.

## Journey (store `stage`)
`hero -> building -> floor -> entering -> interior -> exiting -> (floor | building)`.
- `CameraRig` owns exterior camera moves (GSAP timelines; a new flight always kills the previous one) and the entry/exit cinematics (fly to the balcony, fade, swap scenes).
- `Scene.tsx` hosts the Canvas, post-processing (bloom; N8AO interiors on non-mobile), adaptive DPR, Suspense.

## Exterior
`building/floorGeometry.ts` merges each floor into a few vertex-coloured geometries; windows, sliders and balconies are derived from the apartment interior layouts so the facade agrees with the interiors. `Building.tsx` gives each floor its own materials (hover/select emissive, dimming, cutaway, explode). `floor/FloorPlan3D.tsx` draws the selected floor's apartments (walls, rooms, furniture blocks) from the same layouts.

## Interior
Data-driven layouts in `src/data/interiors/*` (rooms, walls with openings, furniture, stations, hotspots, lights) in metres. `three/interior/Interior.tsx` builds the shell, `furniture/*` is a registry of procedural pieces, `collision.ts` gives circle-vs-OBB collision and A* paths. The interior lives at `INTERIOR_ORIGIN` as a separate scene from the exterior. `camera/WalkController.tsx`: WASD/arrows, drag-look, touch joystick, collision-aware guided walks, scroll-tour mapping (GSAP ScrollTrigger, disabled input in scroll mode, reduced-motion aware).

Rooms are modelled from the supplied renders; the images are never used as panoramas or textures on walls. Type B is reference-matched, Type A is plan-only.

## Enquiry
`services/enquiry`: Zod schema + React Hook Form, +91 validation, UTM capture, adapters (REST, Google Sheets webhook, CRM webhook, Firebase hook-in). With no adapter configured the form reports "not submitted" and shows the contact fallback; it never fakes success. Only `VITE_*` client-safe values are used; server secrets belong behind your own endpoint.

## Resilience
WebGL check -> 2D fallback (`Fallback2D`); error boundary around the 3D tree; loading screen; reduced-motion support; lazy-loaded scene chunk.
