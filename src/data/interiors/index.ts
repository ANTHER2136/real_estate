import type { InteriorLayout } from '@/types/interior'
import { typeA } from './typeA'
import { typeB } from './typeB'

/** Interior registry. Add a layout file here to make it selectable from `ApartmentType.interiorId`. */
export const interiorLayouts: Record<string, InteriorLayout> = {
  [typeA.id]: typeA,
  [typeB.id]: typeB,
}

export const getInterior = (id: string): InteriorLayout => {
  const l = interiorLayouts[id]
  if (!l) throw new Error(`Unknown interior layout "${id}"`)
  return l
}

/**
 * Carpet area computed from the reconstructed room rectangles (centre-line rects minus a wall
 * allowance). Balcony is excluded, as in Indian RERA carpet-area practice. PROVISIONAL.
 */
export const computeCarpetSqm = (layout: InteriorLayout): number => {
  const t = 0.17
  const a = layout.rooms
    .filter((r) => r.kind !== 'balcony')
    .reduce((s, r) => s + Math.max(0, r.rect[2] - r.rect[0] - t) * Math.max(0, r.rect[3] - r.rect[1] - t), 0)
  return Math.round(a * 10) / 10
}

export const computeBalconySqm = (layout: InteriorLayout): number =>
  Math.round(layout.rooms.filter((r) => r.kind === 'balcony').reduce((s, r) => s + (r.rect[2] - r.rect[0]) * (r.rect[3] - r.rect[1]), 0) * 10) / 10
