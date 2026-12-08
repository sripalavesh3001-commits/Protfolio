import { useState } from 'react'
import { motion } from 'framer-motion'
import { site } from '../config/site'

export default function ProfileVisual({ inView = false }: { inView?: boolean }) {
  const target = { opacity: 1, scale: 1, y: 0 }
  const [missing, setMissing] = useState(false)
  return (
    <motion.div initial={{ opacity: 0, scale: 0.94, y: 30 }} {...(inView ? { whileInView: target, viewport: { once: true, amount: 0.3 } } : { animate: target })}
      transition={{ duration: 1.2, delay: inView ? 0.1 : 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto flex h-[26rem] w-full max-w-md items-end justify-center sm:h-[32rem] lg:h-[40rem] lg:max-w-xl">
      <div className="absolute bottom-0 left-1/2 h-[85%] w-[85%] -translate-x-1/2 rounded-full bg-crimson/25 blur-[90px]" />
      <div className="absolute bottom-6 left-1/2 h-[70%] w-[70%] -translate-x-1/2 rounded-t-full border border-white/10" />
      <div className="absolute -bottom-2 left-1/2 h-10 w-2/3 -translate-x-1/2 rounded-full bg-black/70 blur-xl" />
      {missing ? (
        <svg viewBox="0 0 400 520" role="img" aria-label="Profile photo placeholder" className="relative z-10 h-full w-auto opacity-80">
          <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2a2a" /><stop offset="1" stopColor="#171717" /></linearGradient></defs>
          <circle cx="200" cy="170" r="85" fill="url(#g)" stroke="#fff" strokeOpacity=".12" />
          <path d="M30 520c0-130 80-210 170-210s170 80 170 210z" fill="url(#g)" stroke="#fff" strokeOpacity=".12" />
          <text x="200" y="440" textAnchor="middle" fill="#777" fontSize="14" letterSpacing="3">ADD public/profile/profile.png</text>
        </svg>
      ) : (
        <img src={site.profileImage} alt={`Portrait of ${site.name}`} onError={() => setMissing(true)} decoding="async" {...({ fetchpriority: 'high' } as object)}
          className="relative z-10 h-full w-auto object-contain object-bottom drop-shadow-[0_20px_40px_rgba(0,0,0,.6)]" />
      )}
    </motion.div>
  )
}
