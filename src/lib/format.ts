import type { AreaUnit } from '@/types/property'

export const SQM_TO_SQFT = 10.7639

/** ₹ in Indian grouping: ₹ 62.5 Lakh / ₹ 1.18 Cr. null → "Request price". */
export function formatINR(value: number | null | undefined, opts: { compact?: boolean } = {}): string {
  if (value == null) return 'Request price'
  if (opts.compact !== false) {
    if (value >= 1e7) return `₹ ${trim(value / 1e7, 2)} Cr`
    if (value >= 1e5) return `₹ ${trim(value / 1e5, 2)} Lakh`
  }
  return '₹ ' + new Intl.NumberFormat('en-IN').format(Math.round(value))
}
const trim = (n: number, d: number) => n.toFixed(d).replace(/\.?0+$/, '')

export function formatArea(sqm: number | null | undefined, unit: AreaUnit): string {
  if (sqm == null) return 'Not available'
  return unit === 'sqft' ? `${Math.round(sqm * SQM_TO_SQFT)} sq ft` : `${sqm.toFixed(1)} sq m`
}

export const ordinalFloor = (n: number) => (n === 0 ? 'Ground' : `Floor ${String(n).padStart(2, '0')}`)

export const statusLabel: Record<string, string> = { available: 'Available', reserved: 'Reserved', booked: 'Booked', sold: 'Sold' }
