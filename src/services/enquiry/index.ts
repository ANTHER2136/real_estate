import type { PropertyConfig } from '@/types/property'
import { captureUtm } from '@/lib/utm'
import { adapters, type SubmitResult } from './adapters'
import { normalisePhone, type EnquiryForm, type EnquiryPayload } from './schema'

export { enquirySchema, type EnquiryForm } from './schema'
export type { SubmitResult } from './adapters'

const env = import.meta.env as Record<string, string | undefined>

export function buildPayload(form: EnquiryForm, project: PropertyConfig): EnquiryPayload {
  const apt = project.apartments.find((a) => a.id === form.apartmentId)
  return {
    ...form,
    phone: `+91${normalisePhone(form.phone)}`,
    consent: true,
    project: { id: project.project.id, name: project.project.name },
    apartmentNumber: apt?.number,
    source: 'immersive-3d-walkthrough',
    pageUrl: window.location.href,
    submittedAt: new Date().toISOString(),
    utm: captureUtm(),
  }
}

export const activeAdapters = () => Object.values(adapters).filter((a) => a.configured)

/** Succeeds only if an adapter confirms. With none configured → `not-configured`, which the UI must never show as success. */
export async function submitEnquiry(payload: EnquiryPayload): Promise<SubmitResult> {
  const pick = env.VITE_ENQUIRY_ADAPTER && adapters[env.VITE_ENQUIRY_ADAPTER]?.configured ? [adapters[env.VITE_ENQUIRY_ADAPTER]] : activeAdapters()
  if (!pick.length) {
    return { ok: false, reason: 'not-configured', message: 'No enquiry backend is configured for this build (set VITE_ENQUIRY_ENDPOINT, VITE_GOOGLE_SHEETS_WEBHOOK or VITE_CRM_WEBHOOK).' }
  }
  const results = await Promise.all(pick.map((a) => a.send(payload)))
  return results.find((r) => r.ok) ?? results[0]
}

/** Returns null when no real WhatsApp number is configured (the sample placeholder is never opened). */
export function whatsappLink(project: PropertyConfig, text: string): string | null {
  const configured = env.VITE_WHATSAPP_NUMBER
  if (!configured && project.contact.provenance.status === 'sample') return null
  const num = (configured || project.contact.whatsapp).replace(/\D/g, '')
  if (!num) return null
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`
}

export const contactFallback = (project: PropertyConfig) => ({
  phone: env.VITE_CONTACT_PHONE || project.contact.phone,
  email: env.VITE_CONTACT_EMAIL || project.contact.email,
  isSample: project.contact.provenance.status === 'sample' && !env.VITE_CONTACT_PHONE,
})
