import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import Reveal from '../Reveal'

interface InfoCardProps { label: string; value: string; Icon: LucideIcon; delay?: number }

export default function InfoCard({ label, value, Icon, delay = 0 }: InfoCardProps) {
  return (
    <Reveal delay={delay} className="h-full">
      <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.3 }}
        className="group relative h-full border border-white/10 bg-white/[0.03] p-4 transition-colors duration-300 hover:border-crimson/60 hover:bg-forest/70 sm:p-5">
        <span aria-hidden="true" className="absolute left-0 top-0 h-6 w-px bg-crimson transition-all duration-500 group-hover:h-full" />
        <Icon size={18} className="text-crimson-text" aria-hidden="true" />
        <p className="mt-3 text-[10px] uppercase tracking-[0.25em] text-muted">{label}</p>
        <p className="mt-1 break-words text-sm font-medium sm:text-base">{value}</p>
      </motion.div>
    </Reveal>
  )
}
