import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Download, Github, Linkedin, Mail, MapPin, type LucideIcon } from 'lucide-react'
import { site } from '../config/site'
import { useContactInfo, useResume } from '../api/content'
import { profileHref, type ProfileKey } from '../data/contact'
import Background from './Background'
import ProfileVisual from './ProfileVisual'
import RotatingText from './RotatingText'

const ease = [0.22, 1, 0.36, 1] as const
const fade = (d: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay: d, ease } })

const socials: { key: ProfileKey; label: string; Icon: LucideIcon }[] = [
  { key: 'linkedin', label: 'LinkedIn', Icon: Linkedin },
  { key: 'github', label: 'GitHub', Icon: Github },
  { key: 'email', label: 'Email', Icon: Mail },
]

export default function Hero() {
  const resumeFile = useResume().data?.fileUrl
  const contact = useContactInfo().data
  const [toast, setToast] = useState('')
  const notify = (m: string) => { setToast(m); window.setTimeout(() => setToast(''), 2600) }
  const [first, ...rest] = site.name.split(' ')
  const letters = (s: string) => s.split('').map((ch, i) => (
    <span key={i} className="inline-block overflow-hidden align-bottom">
      <motion.span className="inline-block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.5 + i * 0.045, ease }}>{ch}</motion.span>
    </span>
  ))
  return (
    <section id="home" className="relative flex min-h-[100svh] items-center overflow-hidden pt-24 pb-20">
      <Background />
      <div className="absolute left-4 top-1/2 hidden -translate-y-1/2 xl:block" aria-hidden="true">
        <span className="text-[10px] uppercase tracking-[0.5em] text-muted [writing-mode:vertical-rl] rotate-180">Chemical Engineering</span>
      </div>
      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-6 px-5 sm:px-8 lg:grid-cols-2 lg:gap-8 xl:pl-16">
        <div className="order-2 text-center lg:order-1 lg:text-left">
          <motion.p {...fade(0.2)} className="mb-5 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft lg:justify-start">
            <span className="h-px w-8 bg-crimson" />Hello, welcome to my portfolio
          </motion.p>
          <h1 className="font-display font-bold uppercase leading-[0.9]">
            <motion.span {...fade(0.3)} className="block text-2xl font-semibold normal-case tracking-wide text-soft sm:text-3xl">Hi, I'm</motion.span>
            <span className="mt-2 block text-[3.4rem] tracking-tight sm:text-7xl xl:text-[6.5rem]">
              <span className="sr-only">{site.name}</span>
              <span aria-hidden="true">{letters(first)}</span>{' '}<span aria-hidden="true" className="text-crimson-text">{rest.map((r, i) => <span key={i}>{letters(r)}</span>)}</span>
            </span>
          </h1>
          <motion.p {...fade(1.1)} className="mt-6 text-lg font-light tracking-wide sm:text-xl">{site.title}</motion.p>
          <motion.p {...fade(1.2)} className="mt-1 text-sm text-soft sm:text-base"><RotatingText words={site.rotating} /></motion.p>
          <motion.p {...fade(1.3)} className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-soft sm:text-base lg:mx-0">{site.intro}</motion.p>
          <motion.div {...fade(1.45)} className="mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:justify-center lg:justify-start">
            <button onClick={() => notify('Projects section arrives in a later phase.')}
              className="group inline-flex items-center justify-center gap-3 bg-crimson px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition hover:bg-[#c02524] hover:shadow-[0_0_30px_rgba(163,28,27,.5)]">
              Explore my work <ArrowRight size={16} className="transition-transform group-hover:translate-x-1.5" />
            </button>
            {resumeFile ? (
              <a href={resumeFile} download className="group inline-flex items-center justify-center gap-3 border border-white/30 px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition hover:border-white hover:bg-white hover:text-charcoal">
                Download resume <Download size={16} />
              </a>
            ) : (
              <button onClick={() => notify('Resume will be available soon.')} className="group inline-flex items-center justify-center gap-3 border border-white/30 px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition hover:border-white hover:bg-white hover:text-charcoal">
                Download resume <Download size={16} className="transition-transform group-hover:translate-y-0.5" />
              </button>
            )}
          </motion.div>
          <motion.div {...fade(1.6)} className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-4 lg:justify-start">
            <span className="flex items-center gap-2 text-xs uppercase tracking-widest text-soft"><MapPin size={14} className="text-crimson-text" />{site.location}</span>
            <span className="hidden h-4 w-px bg-white/15 sm:block" />
            <ul className="flex gap-3">
              {socials.map(({ key, label, Icon }) => {
                const url = profileHref(contact, key)
                const cls = 'grid h-10 w-10 place-items-center border border-white/15 transition'
                return <li key={key}>{url
                  ? <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className={`${cls} hover:border-crimson hover:text-crimson-text`}><Icon size={16} /></a>
                  : <span aria-label={`${label} (link not set)`} title={`${label} – coming soon`} className={`${cls} cursor-not-allowed text-muted`}><Icon size={16} /></span>}</li>
              })}
            </ul>
            {contact?.contactInfo.availability && <span className="flex items-center gap-2 text-xs uppercase tracking-widest text-soft"><span className="h-2 w-2 rounded-full bg-green-500" />{contact.contactInfo.availability}</span>}
          </motion.div>
        </div>
        <div className="order-1 lg:order-2"><ProfileVisual /></div>
      </div>
      <motion.a href="#skills-preview" aria-label="Scroll down" {...fade(2)} className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-muted sm:flex">
        Scroll
        <span className="relative h-10 w-px overflow-hidden bg-white/15">
          <motion.span className="absolute left-0 top-0 h-4 w-px bg-crimson" animate={{ y: [-16, 40] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }} />
        </span>
      </motion.a>
      <AnimatePresence>
        {toast && <motion.div role="status" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 border border-crimson/60 bg-charcoal/95 px-5 py-3 text-xs uppercase tracking-widest backdrop-blur">{toast}</motion.div>}
      </AnimatePresence>
    </section>
  )
}
