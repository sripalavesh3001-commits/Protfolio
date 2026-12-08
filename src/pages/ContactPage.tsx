import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Clock, Github, Globe, Link as LinkIcon, Linkedin, Mail, MapPin, Phone, type LucideIcon } from 'lucide-react'
import { contactCopy } from '../config/site'
import { useContactInfo } from '../api/content'
import { emailHrefOf, phoneHrefOf, visibleSocialLinks, type SocialPlatform } from '../data/contact'
import { Molecule } from '../components/Background'
import Reveal from '../components/Reveal'
import ContactForm from '../components/contact/ContactForm'

const platformIcon: Record<SocialPlatform, LucideIcon> = { linkedin: Linkedin, github: Github, portfolio: Globe, other: LinkIcon }
const card = 'group relative flex items-start gap-4 border border-white/10 bg-white/[0.03] p-5 transition-colors duration-300'

function InfoCard({ Icon, label, children, href }: { Icon: LucideIcon; label: string; children: ReactNode; href?: string }) {
  const inner = (
    <>
      <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-[3px] bg-crimson transition-all duration-500 group-hover:h-full" />
      <span className="grid h-11 w-11 shrink-0 place-items-center border border-crimson/50 bg-charcoal"><Icon size={18} className="text-crimson-text" aria-hidden="true" /></span>
      <span className="min-w-0"><span className="block text-[10px] uppercase tracking-[0.25em] text-muted">{label}</span><span className="mt-1 block break-words text-sm font-medium sm:text-base">{children}</span></span>
    </>
  )
  return href ? <a href={href} className={`${card} hover:border-crimson/60`}>{inner}</a> : <div className={card}>{inner}</div>
}

export default function ContactPage() {
  const { data } = useContactInfo()
  const contactInfo = data?.contactInfo ?? {}
  const socials = visibleSocialLinks(data)
  const email = contactInfo.email?.trim()
  const phone = contactInfo.phone?.trim()
  useEffect(() => {
    const prev = document.title
    document.title = 'Contact | Sripalavesh M'
    return () => { document.title = prev }
  }, [])
  return (
    <section aria-labelledby="contact-h" className="relative min-h-screen overflow-hidden bg-forest pb-24 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-charcoal" />
        <div className="absolute -right-40 top-20 h-[32rem] w-[32rem] rounded-full bg-crimson/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
        <Molecule className="-left-16 top-28 hidden w-[26rem] opacity-30 md:block" delay={1} />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Link to="/" className="group inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition hover:text-white">
          <ArrowLeft size={16} className="text-crimson-text transition-transform group-hover:-translate-x-1.5" />Back to Home
        </Link>
        <Reveal className="mb-14 mt-10 text-center">
          <p className="mb-5 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft"><span className="h-px w-8 bg-crimson" />{contactCopy.label}<span className="h-px w-8 bg-crimson" /></p>
          <h1 id="contact-h" className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">{contactCopy.heading} <span className="text-crimson-text">{contactCopy.accent}</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-soft sm:text-lg">{contactCopy.sub}</p>
        </Reveal>

        <div className="grid gap-10 lg:grid-cols-5 lg:gap-12">
          <div className="space-y-10 lg:col-span-2">
            <Reveal amount={0.05}>
              <h2 className="mb-5 text-[11px] uppercase tracking-[0.3em] text-crimson-text">Contact Information</h2>
              <ul className="space-y-4">
                <li><InfoCard Icon={Mail} label="Email" href={email ? emailHrefOf(contactInfo) : undefined}>{email || <span className="font-normal text-muted">To be added</span>}</InfoCard></li>
                {phone && <li><InfoCard Icon={Phone} label="Phone" href={phoneHrefOf(contactInfo)}>{phone}</InfoCard></li>}
                {contactInfo.location && <li><InfoCard Icon={MapPin} label="Location">{contactInfo.location}</InfoCard></li>}
                {contactInfo.availability && <li><InfoCard Icon={Clock} label="Availability">{contactInfo.availability}</InfoCard></li>}
              </ul>
            </Reveal>
            {socials.length > 0 && (
              <Reveal amount={0.05}>
                <h2 className="mb-5 text-[11px] uppercase tracking-[0.3em] text-crimson-text">Profiles</h2>
                <ul className="flex flex-wrap gap-3">
                  {socials.map((s) => {
                    const Icon = platformIcon[s.platform]
                    return (
                      <li key={s.id}>
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-3 border border-white/15 px-4 py-3 text-sm transition hover:border-crimson hover:text-white">
                          <Icon size={18} className="text-crimson-text" aria-hidden="true" />{s.label}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </Reveal>
            )}
          </div>
          <Reveal amount={0.05} className="lg:col-span-3">
            <h2 className="mb-5 text-[11px] uppercase tracking-[0.3em] text-crimson-text">Send a Message</h2>
            <ContactForm />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
