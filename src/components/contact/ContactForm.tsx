import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { CheckCircle2, Loader2, Lock, Send, TriangleAlert } from 'lucide-react'
import { contactCopy } from '../../config/site'
import { ApiError, apiConfigured, request } from '../../api/client'
import { useContactInfo } from '../../api/content'
import { visibleSocialLinks } from '../../data/contact'
import { LIMITS, validateAll, validateField, type ContactErrors, type ContactField, type ContactValues } from '../../lib/contactValidation'

type Status = 'idle' | 'submitting' | 'success' | 'error'
const empty: ContactValues = { name: '', email: '', subject: '', message: '' }
const fields: { id: ContactField; label: string; type?: string; autoComplete?: string }[] = [
  { id: 'name', label: 'Full Name', autoComplete: 'name' },
  { id: 'email', label: 'Email Address', type: 'email', autoComplete: 'email' },
  { id: 'subject', label: 'Subject' },
]
const input = 'w-full border bg-white/[0.03] px-4 py-3 text-sm text-white placeholder:text-muted transition focus:border-crimson focus:outline-none'

export default function ContactForm() {
  const available = apiConfigured
  const { data: contact } = useContactInfo()
  const [errorMessage, setErrorMessage] = useState('')
  const [values, setValues] = useState<ContactValues>(empty)
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState<Status>('idle')
  const [website, setWebsite] = useState('') // honeypot: real visitors never see or fill it
  const formRef = useRef<HTMLFormElement>(null)
  const hasAlternative = Boolean(contact?.contactInfo.email?.trim() || visibleSocialLinks(contact).length)

  const onChange = (f: ContactField) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [f]: e.target.value }))
    if (errors[f]) setErrors((er) => ({ ...er, [f]: validateField(f, e.target.value) }))
    if (status === 'success' || status === 'error') setStatus('idle')
  }
  const onBlur = (f: ContactField) => () => setErrors((er) => ({ ...er, [f]: validateField(f, values[f]) }))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!available || status === 'submitting') return
    const errs = validateAll(values)
    setErrors(errs)
    const first = (Object.keys(errs) as ContactField[])[0]
    if (first) { formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return }
    setStatus('submitting'); setErrorMessage('')
    try {
      await request('POST', '/api/public/contact', { body: { name: values.name.trim(), email: values.email.trim(), subject: values.subject.trim(), message: values.message.trim(), website } })
      setValues(empty); setErrors({}); setStatus('success')
    } catch (e) {
      // Only a genuine success from the server clears the form; every failure is reported honestly.
      if (e instanceof ApiError && e.status === 400 && e.details?.length) {
        const fe: ContactErrors = {}
        for (const d of e.details) if (d.path in empty) fe[d.path as ContactField] = d.message
        setErrors(fe)
      }
      setErrorMessage(e instanceof ApiError && (e.status === 429 || e.status === 400) ? e.message : 'Your message could not be sent. Please try again later.')
      setStatus('error')
    }
  }

  const err = (f: ContactField) => errors[f]
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate aria-label="Contact form" className="relative border border-white/10 bg-forest/70 p-6 sm:p-8">
      <span aria-hidden="true" className="absolute left-0 top-0 h-10 w-[3px] bg-crimson" />
      {!available && (
        <p role="note" className="mb-6 flex gap-3 border-l-2 border-crimson bg-crimson/10 px-4 py-3 text-sm text-white/90">
          <Lock size={16} className="mt-0.5 shrink-0 text-crimson-text" aria-hidden="true" />
          <span>{contactCopy.unavailable} {hasAlternative ? 'Please use the contact details on this page in the meantime.' : 'Please check back soon.'}</span>
        </p>
      )}
      <div className="grid gap-5">
        {fields.map((f) => (
          <div key={f.id}>
            <label htmlFor={f.id} className="mb-2 block text-[10px] uppercase tracking-[0.25em] text-soft">{f.label} <span className="text-crimson-text" aria-hidden="true">*</span></label>
            <input id={f.id} name={f.id} type={f.type ?? 'text'} autoComplete={f.autoComplete} value={values[f.id]} onChange={onChange(f.id)} onBlur={onBlur(f.id)}
              maxLength={LIMITS[f.id] + 50} required aria-required="true" aria-invalid={err(f.id) ? true : undefined} aria-describedby={err(f.id) ? `${f.id}-err` : undefined}
              className={`${input} ${err(f.id) ? 'border-crimson' : 'border-white/15'}`} />
            {err(f.id) && <p id={`${f.id}-err`} role="alert" className="mt-2 text-xs text-[#ff8a89]">{err(f.id)}</p>}
          </div>
        ))}
        <div>
          <label htmlFor="message" className="mb-2 block text-[10px] uppercase tracking-[0.25em] text-soft">Message <span className="text-crimson-text" aria-hidden="true">*</span></label>
          <textarea id="message" name="message" rows={6} value={values.message} onChange={onChange('message')} onBlur={onBlur('message')} required aria-required="true"
            aria-invalid={err('message') ? true : undefined} aria-describedby={err('message') ? 'message-err' : undefined}
            className={`${input} resize-y ${err('message') ? 'border-crimson' : 'border-white/15'}`} />
          <div className="mt-2 flex justify-between gap-4">
            <p id="message-err" role="alert" className="text-xs text-[#ff8a89]">{err('message')}</p>
            <p className={`ml-auto text-xs ${values.message.length > LIMITS.message ? 'text-[#ff8a89]' : 'text-muted'}`}>{values.message.length}/{LIMITS.message}</p>
          </div>
        </div>
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
        </div>
      </div>
      <button type="submit" disabled={!available || status === 'submitting'} aria-disabled={!available || status === 'submitting'}
        className="group mt-6 inline-flex w-full items-center justify-center gap-3 bg-crimson px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition enabled:hover:bg-[#c02524] enabled:hover:shadow-[0_0_30px_rgba(163,28,27,.5)] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-muted sm:w-auto">
        {status === 'submitting' ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" />Sending…</>
          : available ? <>Send Message <Send size={16} aria-hidden="true" /></>
          : <><Lock size={16} aria-hidden="true" />Sending not available yet</>}
      </button>
      <div role="status" aria-live="polite" className="mt-5">
        {status === 'success' && <p className="flex items-center gap-3 border border-white/20 bg-white/[0.04] px-4 py-3 text-sm"><CheckCircle2 size={18} className="shrink-0 text-green-500" aria-hidden="true" />Thank you. Your message was sent successfully.</p>}
        {status === 'error' && <p className="flex items-center gap-3 border border-crimson/60 bg-crimson/10 px-4 py-3 text-sm"><TriangleAlert size={18} className="shrink-0 text-crimson-text" aria-hidden="true" />{errorMessage || 'Your message could not be sent. Please try again later.'}</p>}
      </div>
    </form>
  )
}
