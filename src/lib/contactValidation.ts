export interface ContactValues { name: string; email: string; subject: string; message: string }
export type ContactField = keyof ContactValues
export type ContactErrors = Partial<Record<ContactField, string>>

export const LIMITS: Record<ContactField, number> = { name: 100, email: 254, subject: 150, message: 2000 }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Client-side checks for a better UX only. The Phase 9 backend must validate and sanitise again. */
export function validateField(field: ContactField, raw: string): string | undefined {
  const v = raw.trim()
  if (!v) return { name: 'Please enter your full name.', email: 'Please enter your email address.', subject: 'Please enter a subject.', message: 'Please enter your message.' }[field]
  if (v.length > LIMITS[field]) return `Please keep this under ${LIMITS[field]} characters.`
  if (field === 'email' && !EMAIL.test(v)) return 'Please enter a valid email address.'
  if (field === 'message' && v.length < 10) return 'Please write at least 10 characters.'
  return undefined
}

export function validateAll(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {}
  ;(Object.keys(values) as ContactField[]).forEach((f) => { const e = validateField(f, values[f]); if (e) errors[f] = e })
  return errors
}
