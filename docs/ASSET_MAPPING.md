# Asset → Scene Mapping

Rule: *no association is assumed without visual evidence.* Evidence is cited per row.

## Which images are the same room?

| Room (design group) | Images | Same room? | Evidence |
|---|---|---|---|
| Living room | living-1, living-2 | **Yes** | identical sofa, rug, TV unit, plants, kitchen visible behind; opposite camera directions |
| Kitchen | kitchen-1, kitchen-2 | **Yes** | identical cabinet run, fridge, hood, peninsula; kitchen-2 is the reverse view |
| Balcony | balcony-1, balcony-2 | **Yes** | same deck, chairs, string lights; balcony-2 shows the living room through the door |
| Bedroom A | bedroom-1 | — | matches plan-b (window above bed, desk, sliding wardrobe) |
| Bedroom B | bedroom-2 | **No** — different design | different wardrobe, window wall, bed position; no plan shows it |
| Bathroom (terrazzo) | bath-1 | — | matches plan-b terrazzo shower wall |
| Bathroom (white) | bath-2 | Same fixtures, **different finish** | white gloss tile vs terrazzo shower wall. Kept as optional finish, not merged |

## Which images belong to which apartment type?

| Type | Name | Interior fidelity | Floor-plan | Room renders |
|---|---|---|---|---|
| **B** | 1 BHK · "Cream" | **reference-matched** | plan-b | living-1/2, kitchen-1/2, bedroom-1, bath-1 (+bath-2 option), balcony-1/2 |
| **A** | 1 BHK · "Grey" | **plan-only** (provisional) | plan-a | none — furniture/materials taken from the isometric only; flagged in UI |

Evidence that the room renders belong with plan-b and not plan-a: cream L-sofa + chaise, round oak table, wall-mounted TV on the bedroom partition and the peninsula-with-two-stools kitchen all appear in plan-b; plan-a has a grey sofa, an island with three stools and a black bar railing. Balcony-2 even shows the plan-b glass railing.

## Topology reconstructed from plan-b (x east, z south)

```
        N
  ┌─────────┬──────┬────────────┬────────┐
  │         │ HALL │  KITCHEN   │  BATH  │
  │ BEDROOM │ door │ U + penins.│ shower │
  │ window  ├──────┴────┬───────┤ door   │
  │ above   │   LIVING / DINING         │
  │ bed     │ TV wall W · L-sofa E/S    │
  └─────────┴───┬─ slider ──┴───────────┘
              BALCONY (S, glass rail)
```

Dimensions are **provisional**: plan-b is an illustration with no scale. Room sizes were chosen from furniture scale (a 1.6 m bed, 2.6 m sofa) and sum to ≈ 48 m² carpet. They must be replaced by approved drawings before any area is quoted officially (the UI labels them *Provisional*).

## Image → scene usage

| Scene | Primary images | Secondary |
|---|---|---|
| Hero / building exterior | ddsr-heights | — |
| Floor plan overlay (Type B / Type A) | plan-b / plan-a | — |
| Living | living-1 | living-2 |
| Dining (zone of living) | living-1 | living-2 |
| Kitchen | kitchen-1 | kitchen-2 |
| Master bedroom | bedroom-1 | — |
| Bathroom | bath-1 | bath-2 (finish option) |
| Balcony | balcony-1 | balcony-2 |
| Outdoor backdrop | balcony-1 (cropped sky/tree-line) | — |
| Unused | bedroom-2 | reserved for a future 2 BHK |
