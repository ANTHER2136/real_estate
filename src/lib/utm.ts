const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'] as const

/** Captures UTM params on first load and keeps them for the session (they vanish on route changes otherwise). */
export function captureUtm(): Record<string, string> {
  try {
    const stored = JSON.parse(sessionStorage.getItem('utm') ?? '{}') as Record<string, string>
    const params = new URLSearchParams(window.location.search)
    let changed = false
    for (const k of KEYS) {
      const v = params.get(k)
      if (v) { stored[k] = v; changed = true }
    }
    if (changed) sessionStorage.setItem('utm', JSON.stringify(stored))
    return stored
  } catch {
    return {}
  }
}
