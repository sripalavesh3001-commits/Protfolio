import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { navItems, site, type NavItem } from '../config/site'
import { useActiveSection } from '../hooks/useActiveSection'

/** Scroll-spy targets on Home, in page order (the Experience preview maps to the Experience item). */
/** Home preview sections that belong to a page-based nav item. */
const previewMap: Record<string, string> = { 'experience-preview': 'experience', 'certifications-preview': 'certifications', 'achievements-preview': 'achievements', 'resume-contact-preview': 'resume' }
const sectionIds = [...navItems.filter((n) => n.ready && !n.route).map((n) => n.id), ...Object.keys(previewMap)]
const hrefFor = (it: NavItem) => it.route ?? (it.id === 'home' ? '/' : `/#${it.id}`)

interface ItemProps { it: NavItem; active: string; mobile?: boolean; onNavigate: (it: NavItem) => void }

function NavEntry({ it, active, mobile, onNavigate }: ItemProps) {
  const isActive = it.ready && active === it.id
  const base = mobile ? 'font-display text-4xl uppercase tracking-wide' : 'text-[11px] uppercase tracking-[0.2em]'
  if (!it.ready)
    return <span aria-disabled="true" title="Coming soon" className={`${base} text-muted/70 cursor-not-allowed select-none`}>{it.label}</span>
  return (
    <Link to={hrefFor(it)} onClick={() => onNavigate(it)} aria-current={isActive ? 'page' : undefined}
      className={`${base} relative py-2 transition-colors ${isActive ? 'text-white' : 'text-soft hover:text-white'}`}>
      {it.label}
      {isActive && <motion.span layoutId={mobile ? 'ind-m' : 'ind'} className="absolute -bottom-0.5 left-0 h-[2px] w-full bg-crimson" />}
    </Link>
  )
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname, hash } = useLocation()
  const spy = useActiveSection(sectionIds)
  const pageItem = navItems.find((n) => n.route && (pathname === n.route || pathname.startsWith(`${n.route}/`)))
  const active = pageItem ? pageItem.id : pathname.startsWith('/projects') ? 'projects' : previewMap[spy] ?? spy

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : '' }, [open])

  const onNavigate = (it: NavItem) => {
    setOpen(false)
    if (it.id === 'home' && pathname === '/' && !hash) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <motion.header initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled || open ? 'bg-charcoal/85 backdrop-blur-md border-b border-white/5 py-3' : 'bg-transparent py-5'}`}>
      <nav aria-label="Primary" className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link to="/" onClick={() => onNavigate(navItems[0])} className="flex items-center gap-3">
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center border border-crimson font-display text-lg font-bold text-white">SM</span>
          <span className="whitespace-nowrap font-display text-xl font-semibold tracking-[0.18em]">{site.name}</span>
        </Link>
        <ul className="hidden items-center gap-6 xl:flex">
          {navItems.map((it) => <li key={it.id}><NavEntry it={it} active={active} onNavigate={onNavigate} /></li>)}
        </ul>
        <button className="p-2 xl:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div id="mobile-menu" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: '100dvh' }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden xl:hidden">
            <ul className="flex flex-col gap-4 px-8 pt-10">
              {navItems.map((it, i) => (
                <motion.li key={it.id} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.05 * i + 0.1 }}>
                  <NavEntry it={it} active={active} mobile onNavigate={onNavigate} />
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
