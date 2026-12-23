import type { Provenance } from '@/types/property'

/** Marks anything that is not official data, so sample/provisional values are never mistaken for facts. */
export function Badge({ prov, label }: { prov: Provenance; label?: string }) {
  if (prov.status === 'official') return null
  const sample = prov.status === 'sample'
  return (
    <span className={`chip ${sample ? 'badge-sample' : 'badge-prov'}`} title={prov.note}>
      {label ?? (sample ? 'Sample' : 'Provisional')}
    </span>
  )
}
