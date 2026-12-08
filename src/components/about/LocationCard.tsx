import { motion } from 'framer-motion'
import { about } from '../../config/site'

/** Decorative, map-inspired graphic. No real coordinates or address are shown. */
export default function LocationCard() {
  return (
    <div className="relative h-full overflow-hidden border border-white/10 bg-forest/60">
      <svg viewBox="0 0 400 200" className="h-44 w-full sm:h-52" role="img" aria-label={`Location illustration: ${about.place.town}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="mapgrid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#fff" strokeOpacity=".06" /></pattern>
          <radialGradient id="mapglow"><stop offset="0" stopColor="#A31C1B" stopOpacity=".45" /><stop offset="1" stopColor="#A31C1B" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="400" height="200" fill="url(#mapgrid)" />
        <g fill="none" stroke="#fff" strokeOpacity=".12">
          <path d="M-10 150C60 120 110 170 190 140S320 90 410 120" />
          <path d="M-10 175C70 150 130 195 210 165S330 120 410 150" />
          <path d="M40 -10C70 50 40 90 90 130S170 200 150 215" />
          <ellipse cx="200" cy="100" rx="120" ry="60" strokeDasharray="3 6" />
          <ellipse cx="200" cy="100" rx="70" ry="34" />
        </g>
        <circle cx="200" cy="100" r="80" fill="url(#mapglow)" />
        {[0, 1].map((i) => (
          <motion.circle key={i} cx="200" cy="100" r="10" fill="none" stroke="#A31C1B" strokeWidth="1.5"
            initial={{ opacity: 0.8, scale: 1 }} animate={{ opacity: [0.8, 0], scale: [1, 4] }}
            transition={{ duration: 3, repeat: Infinity, delay: i * 1.5, ease: 'easeOut' }} style={{ transformOrigin: '200px 100px' }} />
        ))}
        <path d="M200 112c-9-11-14-18-14-26a14 14 0 0 1 28 0c0 8-5 15-14 26z" fill="#A31C1B" />
        <circle cx="200" cy="86" r="5" fill="#171717" />
      </svg>
      <div className="border-t border-white/10 p-5">
        <p className="text-[10px] uppercase tracking-[0.25em] text-muted">Based in</p>
        <p className="mt-1 font-display text-2xl font-semibold tracking-wide">{about.place.town}</p>
        <p className="text-sm text-soft">{about.place.region}</p>
      </div>
    </div>
  )
}
