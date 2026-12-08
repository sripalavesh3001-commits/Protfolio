import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

export default function RotatingText({ words }: { words: string[] }) {
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return
    const t = setInterval(() => setI((p) => (p + 1) % words.length), 2800)
    return () => clearInterval(t)
  }, [words.length, reduce])
  return (
    <span className="relative inline-flex h-7 overflow-hidden align-bottom" aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.span key={i} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -24, opacity: 0 }}
          transition={{ duration: 0.45 }} className="text-crimson-text font-medium">{words[i]}</motion.span>
      </AnimatePresence>
    </span>
  )
}
