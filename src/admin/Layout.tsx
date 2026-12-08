import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Award, BarChart3, Briefcase, MessageSquareText, FolderKanban, Inbox, LayoutDashboard, LogOut, Menu, Phone, Settings, Trophy, Wrench, X, FileText, ExternalLink, type LucideIcon } from 'lucide-react'
import { adminApi } from './api'
import { useAuth } from './auth'
import { disableOwnTracking } from '../lib/analytics'
import { Spin } from './ui'

const items: { to: string; label: string; Icon: LucideIcon; end?: boolean }[] = [
  { to: '/admin/dashboard', label: 'Overview', Icon: LayoutDashboard, end: true },
  { to: '/admin/dashboard/skills', label: 'Skills', Icon: Wrench },
  { to: '/admin/dashboard/projects', label: 'Projects', Icon: FolderKanban },
  { to: '/admin/dashboard/experience', label: 'Experience', Icon: Briefcase },
  { to: '/admin/dashboard/certifications', label: 'Certifications', Icon: Award },
  { to: '/admin/dashboard/analytics', label: 'Visitor Analytics', Icon: BarChart3 },
  { to: '/admin/dashboard/feedback', label: 'Portfolio Feedback', Icon: MessageSquareText },
  { to: '/admin/dashboard/resume', label: 'Resume', Icon: FileText },
  { to: '/admin/dashboard/contact', label: 'Contact Details', Icon: Phone },
  { to: '/admin/dashboard/messages', label: 'Messages', Icon: Inbox },
  { to: '/admin/dashboard/settings', label: 'Settings', Icon: Settings },
]

export default function Layout() {
  const { status, admin, logout } = useAuth()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  useEffect(() => { setOpen(false) }, [loc.pathname])
  useEffect(() => { if (status === 'authed') disableOwnTracking() }, [status]) // the owner's own visits to the public site are not counted
  useEffect(() => {
    if (status !== 'authed') return
    adminApi.get<{ messages: { unread: number } }>('/dashboard').then((d) => setUnread(d.messages.unread)).catch(() => undefined)
  }, [status, loc.pathname])
  useEffect(() => {
    document.title = 'Admin | Portfolio CMS'
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m)
    return () => { m.remove() }
  }, [])

  if (status === 'loading') return <div className="grid min-h-screen place-items-center bg-charcoal"><Spin label="Checking session…" /></div>
  if (status === 'anon') return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const nav = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <Link to="/admin/dashboard" className="mb-8 flex items-center gap-3 px-5 pt-6"><span className="grid h-9 w-9 place-items-center border border-crimson font-display font-bold">SM</span><span className="font-display text-lg font-semibold uppercase tracking-[0.15em]">Admin</span></Link>
      <ul className="flex-1 space-y-1 overflow-y-auto px-3">
        {items.map(({ to, label, Icon, end }) => (
          <li key={to}><NavLink to={to} end={end} className={({ isActive }) => `flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm transition ${isActive ? 'border-crimson bg-white/[0.06] text-white' : 'border-transparent text-soft hover:bg-white/[0.04] hover:text-white'}`}>
            <Icon size={18} aria-hidden="true" className="shrink-0" />{label}{label === 'Messages' && unread > 0 && <span className="ml-auto bg-crimson px-2 py-0.5 text-[10px] font-semibold">{unread}</span>}</NavLink></li>
        ))}
      </ul>
      <div className="space-y-1 border-t border-white/10 p-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-2.5 text-sm text-soft hover:text-white"><ExternalLink size={18} aria-hidden="true" />View site</a>
        <button type="button" onClick={() => void logout()} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-soft hover:text-white"><LogOut size={18} aria-hidden="true" />Logout</button>
      </div>
    </nav>
  )
  return (
    <div className="min-h-screen bg-charcoal text-white lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-white/10 bg-forest lg:block">{nav}</aside>
      {open && <div className="fixed inset-0 z-[70] lg:hidden"><div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} /><aside className="relative h-full w-72 max-w-[85vw] border-r border-white/10 bg-forest">{nav}<button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 p-1 text-soft"><X size={20} /></button></aside></div>}
      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-white/10 bg-charcoal/90 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" className="p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
            <div className="min-w-0"><p className="truncate font-display text-xl font-semibold uppercase tracking-wide">Welcome back, {admin?.name}</p><p className="hidden text-xs text-muted sm:block">{today}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 sm:flex"><span className="grid h-9 w-9 place-items-center border border-white/20 bg-forest text-sm font-semibold" aria-hidden="true">{admin?.name?.[0]?.toUpperCase()}</span><span className="max-w-[12rem] truncate text-xs text-soft">{admin?.email}</span></div>
            <button type="button" onClick={() => void logout()} className="inline-flex items-center gap-2 border border-white/25 px-3 py-2 text-[11px] uppercase tracking-[0.18em] hover:border-crimson"><LogOut size={14} />Logout</button>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-8 sm:py-8"><Outlet /></main>
      </div>
    </div>
  )
}
