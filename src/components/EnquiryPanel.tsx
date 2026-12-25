import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { openBrochure } from '@/lib/brochure'
import { buildPayload, contactFallback, enquirySchema, submitEnquiry, whatsappLink, type EnquiryForm } from '@/services/enquiry'
import { useAppStore } from '@/store/useAppStore'

const INTENTS = [
  { id: 'enquiry', label: 'Enquiry' }, { id: 'visit', label: 'Site visit' },
  { id: 'callback', label: 'Callback' }, { id: 'brochure', label: 'Brochure' },
] as const

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; adapter: string } | { kind: 'failed'; reason: string; message: string }

export default function EnquiryPanel() {
  const project = useAppStore((s) => s.project)
  const pre = useAppStore((s) => s.enquiryPrefill)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<EnquiryForm>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { intent: pre.intent ?? 'enquiry', apartmentId: pre.apartmentId ?? '', floor: pre.floor != null ? String(pre.floor) : '', configuration: '', consent: false, name: '', phone: '', email: '', message: '' },
  })
  const intent = watch('intent')
  const fallback = contactFallback(project)
  const apt = project.apartments.find((a) => a.id === watch('apartmentId'))
  const wa = whatsappLink(project, `Hello, I'd like to know more about ${project.project.name}${apt ? ` — apartment ${apt.number}` : ''}.`)

  const onSubmit = async (v: EnquiryForm) => {
    setStatus({ kind: 'sending' })
    const r = await submitEnquiry(buildPayload(v, project))
    setStatus(r.ok ? { kind: 'sent', adapter: r.adapter } : { kind: 'failed', reason: r.reason, message: r.message })
  }

  if (status.kind === 'sent') {
    return <div className="rise"><h3 className="serif text-3xl">Thank you.</h3><p className="mt-2 text-sm text-white/70">Your request has reached the sales team. They will contact you on the number you provided.</p></div>
  }

  // 16px (text-base) on mobile prevents iOS Safari auto-zoom when focusing inputs
  const field = 'w-full border border-white/20 bg-black/30 px-3 py-2.5 text-base sm:text-sm outline-none focus:border-[var(--color-bronze)]'
  const Err = ({ n }: { n: keyof EnquiryForm }) => (errors[n] ? <p role="alert" className="mt-1 text-xs text-[var(--color-bad)]">{String(errors[n]?.message)}</p> : null)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap" role="radiogroup" aria-label="Request type">
        {INTENTS.map((i) => (
          <button type="button" key={i.id} role="radio" aria-checked={intent === i.id} onClick={() => setValue('intent', i.id)} className={`border px-3 py-2 text-xs uppercase tracking-wider sm:py-1.5 ${intent === i.id ? 'border-[var(--color-bronze)] bg-[var(--color-bronze)] font-semibold text-[#1b1510]' : 'border-white/20'}`}>{i.label}</button>
        ))}
      </div>

      <label className="text-xs uppercase tracking-widest text-white/55">Full name<input className={`${field} mt-1`} autoComplete="name" {...register('name')} /><Err n="name" /></label>
      <label className="text-xs uppercase tracking-widest text-white/55">Mobile number
        <div className="mt-1 flex"><span className="flex items-center border border-r-0 border-white/20 bg-white/5 px-3 text-sm">+91</span><input className={field} inputMode="numeric" autoComplete="tel-national" placeholder="98XXXXXXXX" {...register('phone')} /></div><Err n="phone" />
      </label>
      <label className="text-xs uppercase tracking-widest text-white/55">Email {intent !== 'brochure' && <span className="normal-case tracking-normal text-white/35">(optional)</span>}<input className={`${field} mt-1`} type="email" autoComplete="email" {...register('email')} /><Err n="email" /></label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-xs uppercase tracking-widest text-white/55">Preferred apartment
          <select className={`${field} mt-1`} {...register('apartmentId')}>
            <option value="">No preference</option>
            {project.apartments.filter((a) => a.status !== 'sold').map((a) => <option key={a.id} value={a.id}>{a.number}</option>)}
          </select>
        </label>
        <label className="text-xs uppercase tracking-widest text-white/55">Configuration
          <select className={`${field} mt-1`} {...register('configuration')}>
            <option value="">Any</option>
            {[...new Set(project.apartmentTypes.map((t) => `${t.bhk} BHK`))].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>

      {intent === 'visit' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs uppercase tracking-widest text-white/55">Date<input type="date" min={new Date().toISOString().slice(0, 10)} className={`${field} mt-1`} {...register('visitDate')} /><Err n="visitDate" /></label>
          <label className="text-xs uppercase tracking-widest text-white/55">Time
            <select className={`${field} mt-1`} {...register('visitSlot')}><option>Morning</option><option>Afternoon</option><option>Evening</option></select>
          </label>
        </div>
      )}

      <label className="text-xs uppercase tracking-widest text-white/55">Message <span className="normal-case tracking-normal text-white/35">(optional)</span><textarea rows={3} className={`${field} mt-1`} {...register('message')} /></label>

      <label className="flex items-start gap-2.5 text-xs leading-relaxed text-white/65"><input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0" {...register('consent')} />I agree to be contacted by {project.project.builder.name} about this enquiry by phone, WhatsApp or email.</label>
      <Err n="consent" />

      {status.kind === 'failed' && (
        <div role="alert" className="border border-[var(--color-warn)]/60 bg-[var(--color-warn)]/10 p-3 text-xs leading-relaxed">
          <b>{status.reason === 'not-configured' ? 'Not submitted — this demo has no enquiry backend connected.' : 'Not submitted — something went wrong.'}</b>
          <div className="mt-1 text-white/70">{status.message}</div>
          <div className="mt-2 text-white/80">Please reach the sales office directly: {fallback.phone}{fallback.email ? ` · ${fallback.email}` : ''}{fallback.isSample ? ' (sample contact details)' : ''}.</div>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button className="btn btn-primary w-full sm:w-auto" disabled={status.kind === 'sending'}>{status.kind === 'sending' ? 'Sending…' : intent === 'visit' ? 'Request site visit' : intent === 'callback' ? 'Request callback' : intent === 'brochure' ? 'Send brochure' : 'Send enquiry'}</button>
        {intent === 'brochure' && (
          <button type="button" className="btn w-full sm:w-auto" onClick={() => openBrochure(project, useAppStore.getState().areaUnit)}>Open Printable Brochure</button>
        )}
        {wa ? <a className="btn w-full sm:w-auto" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a> : <span className="btn w-full !cursor-default opacity-40 sm:w-auto" title="Set VITE_WHATSAPP_NUMBER to enable">WhatsApp not configured</span>}
      </div>
      {intent === 'brochure' && <p className="text-xs text-white/55">You can preview or print the provisional project brochure directly above, or submit your email for an official developer brochure.</p>}
    </form>
  )
}
