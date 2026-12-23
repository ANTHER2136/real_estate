import { z } from 'zod'

/** Indian mobile: optional +91 / 91 / 0 prefix, then 10 digits starting 6–9. */
export const normalisePhone = (raw: string) => raw.replace(/[\s\-()]/g, '').replace(/^(\+?91|0)/, '')

export const enquirySchema = z.object({
  intent: z.enum(['enquiry', 'callback', 'visit', 'brochure']),
  name: z.string().trim().min(2, 'Please enter your full name').max(80),
  phone: z.string().trim().refine((v) => /^[6-9]\d{9}$/.test(normalisePhone(v)), 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  floor: z.string().optional(),
  apartmentId: z.string().optional(),
  configuration: z.string().optional(),
  message: z.string().trim().max(600).optional(),
  visitDate: z.string().optional(),
  visitSlot: z.string().optional(),
  consent: z.boolean().refine((v) => v === true, 'Please agree to be contacted'),
}).superRefine((v, ctx) => {
  if (v.intent === 'visit' && !v.visitDate) ctx.addIssue({ code: 'custom', path: ['visitDate'], message: 'Choose a visit date' })
  if (v.intent === 'brochure' && !v.email) ctx.addIssue({ code: 'custom', path: ['email'], message: 'Email is needed to send the brochure' })
})

export type EnquiryForm = z.infer<typeof enquirySchema>

/** What goes over the wire: the form plus automatically captured context. */
export interface EnquiryPayload extends Omit<EnquiryForm, 'phone' | 'consent'> {
  phone: string // E.164, +91XXXXXXXXXX
  consent: true
  project: { id: string; name: string }
  apartmentNumber?: string
  source: string
  pageUrl: string
  submittedAt: string
  utm: Record<string, string>
}
