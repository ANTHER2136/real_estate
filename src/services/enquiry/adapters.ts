import type { EnquiryPayload } from './schema'

export type SubmitResult =
  | { ok: true; adapter: string }
  | { ok: false; reason: 'not-configured' | 'network' | 'rejected'; message: string }

export interface EnquiryAdapter {
  id: string
  configured: boolean
  send: (payload: EnquiryPayload) => Promise<SubmitResult>
}

const env = import.meta.env as Record<string, string | undefined>

async function postJson(url: string, body: unknown, adapter: string): Promise<SubmitResult> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!res.ok) return { ok: false, reason: 'rejected', message: `The server responded ${res.status}.` }
    return { ok: true, adapter }
  } catch {
    return { ok: false, reason: 'network', message: 'Could not reach the enquiry service.' }
  }
}

/** Your own backend relay. Secrets stay on that server; the browser only knows the URL. */
export const restAdapter: EnquiryAdapter = {
  id: 'rest',
  configured: !!env.VITE_ENQUIRY_ENDPOINT,
  send: (p) => postJson(env.VITE_ENQUIRY_ENDPOINT!, p, 'rest'),
}

/** Google Apps Script web-app URL. no-cors → we can confirm the request left, not that the row was written. */
export const sheetsAdapter: EnquiryAdapter = {
  id: 'sheets',
  configured: !!env.VITE_GOOGLE_SHEETS_WEBHOOK,
  async send(p) {
    try {
      await fetch(env.VITE_GOOGLE_SHEETS_WEBHOOK!, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) })
      return { ok: true, adapter: 'sheets' }
    } catch {
      return { ok: false, reason: 'network', message: 'Could not reach the Google Sheets webhook.' }
    }
  },
}

export const crmAdapter: EnquiryAdapter = {
  id: 'crm',
  configured: !!env.VITE_CRM_WEBHOOK,
  send: (p) => postJson(env.VITE_CRM_WEBHOOK!, p, 'crm'),
}

/** Firebase is opt-in: install `firebase`, then call registerFirebaseWriter once at start-up. */
let firebaseWriter: ((p: EnquiryPayload) => Promise<void>) | null = null
export const registerFirebaseWriter = (fn: (p: EnquiryPayload) => Promise<void>) => { firebaseWriter = fn }
export const firebaseAdapter: EnquiryAdapter = {
  id: 'firebase',
  get configured() { return !!firebaseWriter },
  async send(p) {
    try { await firebaseWriter!(p); return { ok: true, adapter: 'firebase' } } catch { return { ok: false, reason: 'rejected', message: 'Firebase write failed.' } }
  },
}

export const adapters: Record<string, EnquiryAdapter> = { rest: restAdapter, sheets: sheetsAdapter, crm: crmAdapter, firebase: firebaseAdapter }
