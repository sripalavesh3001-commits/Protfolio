import { useCallback, useEffect, useState } from 'react'
import { Mail, MailOpen, Trash2 } from 'lucide-react'
import { ApiError } from '../../api/client'
import { adminApi } from '../api'
import { Badge, Button, Card, Empty, ErrorBox, Spin, useConfirm, useToast } from '../ui'

interface Msg { id: string; name: string; email: string; subject: string; message: string; read: boolean; notifyStatus: 'none' | 'sent' | 'failed'; createdAt: string }
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function Messages() {
  const [items, setItems] = useState<Msg[]>(); const [error, setError] = useState(''); const [openId, setOpenId] = useState<string>()
  const toast = useToast(); const confirm = useConfirm()
  const load = useCallback(() => { setError(''); adminApi.get<Msg[]>('/messages').then(setItems).catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load')) }, [])
  useEffect(load, [load])
  const current = items?.find((m) => m.id === openId)
  const setRead = async (m: Msg, read: boolean) => { try { await adminApi.patch(`/messages/${m.id}/read`, { read }); setItems((l) => l?.map((x) => (x.id === m.id ? { ...x, read } : x))) } catch (e) { toast('err', (e as Error).message) } }
  const retry = async (m: Msg) => { try { const r = await adminApi.post<{ notifyStatus: Msg['notifyStatus'] }>(`/messages/${m.id}/notify`); setItems((l) => l?.map((x) => (x.id === m.id ? { ...x, notifyStatus: r.notifyStatus } : x))); toast(r.notifyStatus === 'sent' ? 'ok' : 'err', r.notifyStatus === 'sent' ? 'Notification email sent.' : 'Email could not be delivered.') } catch (e) { toast('err', (e as Error).message) } }
  const open = (m: Msg) => { setOpenId(m.id); if (!m.read) void setRead(m, true) }
  const remove = async (m: Msg) => {
    if (!(await confirm({ title: 'Delete message', message: `Delete the message from ${m.name}? This cannot be undone.` }))) return
    try { await adminApi.del(`/messages/${m.id}`); setOpenId(undefined); toast('ok', 'Message deleted.'); load() } catch (e) { toast('err', (e as Error).message) }
  }
  return (
    <section aria-label="Messages">
      <div className="mb-6"><h1 className="font-display text-4xl font-bold uppercase tracking-wide">Messages</h1><p className="mt-1 text-sm text-soft">Submitted through the public contact form.</p></div>
      {error ? <ErrorBox message={error} onRetry={load} /> : !items ? <Spin /> : items.length === 0 ? <Empty>No messages yet.</Empty> : (
        <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
          <ul className="max-h-[70vh] divide-y divide-white/10 overflow-y-auto border border-white/10">
            {items.map((m) => (
              <li key={m.id}><button type="button" onClick={() => open(m)} aria-current={openId === m.id} className={`block w-full px-4 py-3 text-left transition hover:bg-white/[0.04] ${openId === m.id ? 'bg-white/[0.06]' : ''}`}>
                <div className="flex items-center justify-between gap-3"><span className={`truncate text-sm ${m.read ? 'text-soft' : 'font-semibold text-white'}`}>{!m.read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-crimson" aria-label="Unread" />}{m.name}</span><time className="shrink-0 text-[10px] text-muted">{new Date(m.createdAt).toLocaleDateString('en-GB')}</time></div>
                <p className="mt-1 truncate text-xs text-muted">{m.subject}</p></button></li>))}
          </ul>
          {current ? (
            <Card className="p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h2 className="font-display text-3xl font-bold uppercase tracking-wide">{current.subject}</h2>
              <p className="mt-2 text-sm">{current.name} · <a className="underline underline-offset-4" href={`mailto:${current.email}`}>{current.email}</a></p><p className="mt-1 text-xs text-muted">{when(current.createdAt)}</p>
              <p className="mt-2 flex items-center gap-2 text-xs text-soft">Email notification: {current.notifyStatus === 'sent' ? <Badge tone="green">Sent</Badge> : current.notifyStatus === 'failed' ? <><Badge tone="red">Failed</Badge><button type="button" onClick={() => void retry(current)} className="underline underline-offset-4 hover:text-white">Retry</button></> : <Badge>Not sent (email not configured)</Badge>}</p></div>
              <div className="flex gap-2"><Button onClick={() => void setRead(current, !current.read)}>{current.read ? <Mail size={14} /> : <MailOpen size={14} />}Mark {current.read ? 'unread' : 'read'}</Button><Button variant="danger" onClick={() => void remove(current)}><Trash2 size={14} />Delete</Button></div></div>
              <p className="mt-6 whitespace-pre-wrap break-words border-t border-white/10 pt-6 text-sm leading-relaxed text-soft">{current.message}</p></Card>
          ) : <Empty>Select a message to read it.</Empty>}
        </div>)}
    </section>
  )
}
