import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ApiError, setCsrfToken } from '../../api/client'
import { adminApi } from '../api'
import { useAuth } from '../auth'
import { Badge, Button, Card, inputCls, labelCls, useConfirm, useToast } from '../ui'

interface System { emailProvider: string; emailConfigured: boolean; hasRecipient: boolean; rateLimit: 'redis' | 'memory'; uploadTtlHours: number; autoCleanup: boolean }
interface Orphan { id: string; originalName: string; bytes: number; createdAt: string }
interface Cleanup { orphans: Orphan[]; deleted: number; failed: number; dryRun: boolean }
const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} KB`

export default function SettingsPage() {
  const { admin, setName } = useAuth(); const toast = useToast(); const confirm = useConfirm()
  const [name, setNm] = useState(admin?.name ?? ''); const [notify, setNotify] = useState(''); const [savingP, setSavingP] = useState(false)
  const [system, setSystem] = useState<System>(); const [testing, setTesting] = useState(false)
  const [cur, setCur] = useState(''); const [nw, setNw] = useState(''); const [conf, setConf] = useState(''); const [pwErr, setPwErr] = useState(''); const [savingPw, setSavingPw] = useState(false)
  const [orphans, setOrphans] = useState<Cleanup>(); const [cleaning, setCleaning] = useState(false)

  const loadSettings = useCallback(() => { adminApi.get<{ notificationEmail: string; system: System }>('/settings').then((s) => { setNotify(s.notificationEmail); setSystem(s.system) }).catch(() => undefined) }, [])
  const preview = useCallback(() => { adminApi.get<Cleanup>('/media/orphans').then(setOrphans).catch(() => undefined) }, [])
  useEffect(() => { loadSettings(); preview() }, [loadSettings, preview])

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault(); setSavingP(true)
    try { await adminApi.put('/settings', { name, notificationEmail: notify }); setName(name); toast('ok', 'Settings saved.'); loadSettings() } catch (err) { toast('err', err instanceof ApiError ? err.message : 'Saving failed.') } finally { setSavingP(false) }
  }
  const testEmail = async () => {
    setTesting(true)
    try { await adminApi.post('/settings/test-email'); toast('ok', 'Test email sent. Check the inbox of the notification address.') } catch (err) { toast('err', err instanceof ApiError ? err.message : 'Test failed.') } finally { setTesting(false) }
  }
  const changePw = async (e: FormEvent) => {
    e.preventDefault(); setPwErr('')
    if (nw !== conf) return setPwErr('The new passwords do not match.')
    setSavingPw(true)
    try {
      const r = await adminApi.post<{ csrfToken: string }>('/settings/password', { currentPassword: cur, newPassword: nw })
      setCsrfToken(r.csrfToken) // this browser gets a fresh session; every other session was signed out
      toast('ok', 'Password changed. Other devices have been signed out.'); setCur(''); setNw(''); setConf('')
    } catch (err) { setPwErr(err instanceof ApiError ? [err.message, ...(err.details ?? []).map((d) => d.message)].join(' ') : 'Could not change the password.') } finally { setSavingPw(false) }
  }
  const cleanup = async () => {
    if (!orphans?.orphans.length) return
    if (!(await confirm({ title: 'Delete unused uploads', confirm: 'Delete files', message: `Permanently delete ${orphans.orphans.length} uploaded file(s) that are not used by any record and are older than ${system?.uploadTtlHours ?? 24} hours? Files used by any record are never deleted.` }))) return
    setCleaning(true)
    try { const r = await adminApi.post<Cleanup>('/media/cleanup', { dryRun: false }); toast('ok', `Deleted ${r.deleted} unused file(s).${r.failed ? ` ${r.failed} failed.` : ''}`); preview() } catch (err) { toast('err', err instanceof ApiError ? err.message : 'Cleanup failed.') } finally { setCleaning(false) }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="font-display text-4xl font-bold uppercase tracking-wide">Settings</h1>
      <Card className="p-5 sm:p-6"><form onSubmit={saveProfile} className="space-y-5"><h2 className="font-display text-2xl font-semibold uppercase tracking-wide">Profile & notifications</h2>
        <div><label htmlFor="s-email" className={labelCls}>Login email</label><input id="s-email" className={inputCls} value={admin?.email ?? ''} disabled /></div>
        <div><label htmlFor="s-name" className={labelCls}>Display name</label><input id="s-name" className={inputCls} value={name} onChange={(e) => setNm(e.target.value)} /></div>
        <div><label htmlFor="s-notify" className={labelCls}>Notification email (new contact messages are sent here)</label><input id="s-notify" type="email" className={inputCls} value={notify} onChange={(e) => setNotify(e.target.value)} placeholder="you@example.com" /></div>
        <div className="flex flex-wrap items-center gap-3 text-sm text-soft">Email delivery:
          {system?.emailConfigured ? <Badge tone="green">Enabled ({system.emailProvider})</Badge> : <Badge>Not configured on the server</Badge>}
          {system?.emailConfigured && !system.hasRecipient && <Badge tone="red">Add a notification address</Badge>}</div>
        <div className="flex flex-wrap gap-3"><Button type="submit" variant="primary" busy={savingP}>Save settings</Button>
          <Button onClick={() => void testEmail()} busy={testing} disabled={!system?.emailConfigured}>Send test email</Button></div>
        {!system?.emailConfigured && <p className="text-xs text-muted">Messages are always saved in the database and shown under Messages. To also receive emails, set EMAIL_PROVIDER (resend or smtp) and its credentials in the API environment, as described in the README.</p>}
      </form></Card>
      <Card className="p-5 sm:p-6"><form onSubmit={changePw} className="space-y-5"><h2 className="font-display text-2xl font-semibold uppercase tracking-wide">Change password</h2>
        {pwErr && <p role="alert" className="border-l-2 border-crimson bg-crimson/10 px-4 py-3 text-sm">{pwErr}</p>}
        <div><label htmlFor="p-cur" className={labelCls}>Current password</label><input id="p-cur" type="password" autoComplete="current-password" className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)} /></div>
        <div><label htmlFor="p-new" className={labelCls}>New password (12+ characters, upper, lower, number)</label><input id="p-new" type="password" autoComplete="new-password" className={inputCls} value={nw} onChange={(e) => setNw(e.target.value)} /></div>
        <div><label htmlFor="p-conf" className={labelCls}>Confirm new password</label><input id="p-conf" type="password" autoComplete="new-password" className={inputCls} value={conf} onChange={(e) => setConf(e.target.value)} /></div>
        <Button type="submit" variant="primary" busy={savingPw}>Change password</Button></form></Card>
      <Card className="p-5 sm:p-6"><h2 className="font-display text-2xl font-semibold uppercase tracking-wide">Storage cleanup</h2>
        <p className="mt-2 text-sm text-soft">Files uploaded in an editor but never saved to a record stay in storage. Once they are older than {system?.uploadTtlHours ?? 24} hours and no record uses them, they can be removed here{system?.autoCleanup ? ' (automatic cleanup is also enabled on the server)' : ''}. Files used by any record, published or draft, are never deleted.</p>
        {orphans && (orphans.orphans.length === 0 ? <p className="mt-4 text-sm text-soft">Nothing to clean up.</p> : (
          <ul className="mt-4 max-h-48 space-y-1 overflow-y-auto border border-white/10 p-3 text-xs text-soft">{orphans.orphans.map((o) => <li key={o.id} className="flex justify-between gap-3"><span className="truncate">{o.originalName}</span><span className="shrink-0 text-muted">{kb(o.bytes)} · {new Date(o.createdAt).toLocaleDateString('en-GB')}</span></li>)}</ul>))}
        <div className="mt-4 flex flex-wrap gap-3"><Button onClick={preview}>Refresh preview</Button><Button variant="danger" busy={cleaning} disabled={!orphans?.orphans.length} onClick={() => void cleanup()}>Delete unused files{orphans?.orphans.length ? ` (${orphans.orphans.length})` : ''}</Button></div></Card>
      <Card className="p-5 sm:p-6"><h2 className="font-display text-2xl font-semibold uppercase tracking-wide">System</h2>
        <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-soft">Rate limiting: {system?.rateLimit === 'redis' ? <Badge tone="green">Shared (Redis)</Badge> : <Badge>Per instance (memory)</Badge>}</p>
        {system?.rateLimit === 'memory' && <p className="mt-2 text-xs text-muted">Fine for a single API instance. If you run several instances, set REDIS_URL so limits are shared.</p>}</Card>
    </div>
  )
}
