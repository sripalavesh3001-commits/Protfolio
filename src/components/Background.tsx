import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const nodes: [number, number][] = [[60,90],[150,50],[240,110],[200,200],[100,190],[320,60],[330,170],[420,120]]
const bonds: [number, number][] = [[0,1],[1,2],[2,3],[3,4],[4,0],[1,5],[2,6],[5,6],[6,7],[5,7]]

export function Molecule({ className, delay = 0 }: { className: string; delay?: number }) {
  const reduce = useReducedMotion()
  return (
    <motion.svg viewBox="0 0 480 260" className={`pointer-events-none absolute ${className}`} aria-hidden="true"
      animate={reduce ? undefined : { y: [0, -14, 0], rotate: [0, 2, 0] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', delay }}>
      {bonds.map(([a, b], k) => <line key={k} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="#fff" strokeOpacity=".12" />)}
      {nodes.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k % 3 === 0 ? 7 : 4} fill={k % 4 === 0 ? '#A31C1B' : 'none'} stroke={k % 4 === 0 ? '#A31C1B' : '#fff'} strokeOpacity={k % 4 === 0 ? 0.7 : 0.2} />)}
    </motion.svg>
  )
}

function Particles() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current!, ctx = c.getContext('2d')!
    let w = 0, h = 0, raf = 0
    const resize = () => { w = c.width = c.offsetWidth; h = c.height = c.offsetHeight }
    resize(); window.addEventListener('resize', resize)
    const n = window.innerWidth < 640 ? 22 : 45
    const ps = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + 0.4, v: Math.random() * 0.25 + 0.05, red: Math.random() < 0.2 }))
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of ps) {
        p.y -= p.v; if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fillStyle = p.red ? 'rgba(163,28,27,.6)' : 'rgba(255,255,255,.25)'; ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize) }
  }, [])
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
}

export default function Background() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-br from-charcoal via-charcoal to-forest" />
      <div className="absolute -right-40 top-1/3 h-[34rem] w-[34rem] rounded-full bg-forest blur-[120px] opacity-90" />
      <div className="absolute -left-32 -top-24 h-96 w-96 rounded-full bg-crimson/20 blur-[130px]" />
      <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px', maskImage: 'radial-gradient(ellipse at 60% 50%,#000 10%,transparent 70%)', WebkitMaskImage: 'radial-gradient(ellipse at 60% 50%,#000 10%,transparent 70%)' }} />
      <svg className="absolute bottom-24 left-0 hidden w-full opacity-30 md:block" viewBox="0 0 1200 40" preserveAspectRatio="none">
        <path d="M0 20 H300 V8 H520 V32 H760 V20 H1200" fill="none" stroke="#A31C1B" strokeOpacity=".5" strokeDasharray="6 8" />
      </svg>
      <Molecule className="-left-10 top-24 w-[22rem] opacity-70 sm:w-[28rem]" />
      <Molecule className="-right-16 bottom-10 w-[22rem] opacity-60 sm:w-[30rem]" delay={3} />
      <Particles />
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-transparent to-charcoal/40" />
    </div>
  )
}
