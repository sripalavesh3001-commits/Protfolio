import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface RevealProps { children: ReactNode; delay?: number; x?: number; y?: number; amount?: number; className?: string }

/** Scroll-triggered fade/slide-in. Reduced motion is handled globally by MotionConfig. */
export default function Reveal({ children, delay = 0, x = 0, y = 28, amount = 0.25, className }: RevealProps) {
  return (
    <motion.div className={className} initial={{ opacity: 0, x, y }} whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount }} transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  )
}
