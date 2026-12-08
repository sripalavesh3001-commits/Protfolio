import { useEffect, useState } from 'react'
import { ApiError } from '../../api/client'
import { adminApi } from '../api'
import { resources } from '../resources'
import { Button, Card, ErrorBox, Spin, inputCls, labelCls, useToast } from '../ui'
import ResourcePage from './ResourcePage'

interface Info { email: string; phone: string; location: string; availability: string }

export default function ContactAdmin() {
  const [info, setInfo] = useState<Info>(); const [error, setError] = useState(''); const [saving, setSaving] = useState(false); const [errs, setErrs] = useState<Record<string, string>>({})
  const toast = useToast()
  const load = () => { setError(''); adminApi.get<Info>('/contact-info').then(setInfo).catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load')) }
  useEffect(load, [])
  const save = async () => {
    if (!info) return
    setSaving(true); setErrs({})
    try { await adminApi.put('/contact-info', info); toast('ok', 'Contact details saved.') }
    catch (e) { if (e instanceof ApiError) { const fe: Record<string, string> = {}; for (const d of e.details ?? []) fe[d.path] = d.message; setErrs(fe); toast('err', e.message) } else toast('err', 'Saving failed.') }
    finally { setSaving(false) }
  }
  const field = (k: keyof Info, label: string, ph: string, type = 'text') => info && (
    <div><label htmlFor={`c-${k}`} className={labelCls}>{label}</label><input id={`c-${k}`} type={type} className={inputCls} placeholder={ph} value={info[k]} onChange={(e) => setInfo({ ...info, [k]: e.target.value })} aria-invalid={!!errs[k]} />{errs[k] && <p role="alert" className="mt-1.5 text-xs text-[#ff8a89]">{errs[k]}</p>}</div>)
  return (
    <div className="space-y-10">
      <div><h1 className="font-display text-4xl font-bold uppercase tracking-wide">Contact Details</h1><p className="mt-1 text-sm text-soft">Only fields you fill in are shown on the public website.</p></div>
      {error ? <ErrorBox message={error} onRetry={load} /> : !info ? <Spin /> : (
        <Card className="p-5 sm:p-6"><div className="grid gap-5 sm:grid-cols-2">
          {field('email', 'Email address', 'name@example.com', 'email')}{field('phone', 'Phone number (optional)', '+91 …')}{field('location', 'Location', 'City, State, Country')}{field('availability', 'Availability (optional)', 'e.g. Open to internships')}
        </div><div className="mt-6"><Button variant="primary" busy={saving} onClick={() => void save()}>Save contact details</Button></div></Card>)}
      <ResourcePage config={resources.socialLinks} embedded />
    </div>
  )
}
