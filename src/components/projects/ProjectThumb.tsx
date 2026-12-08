import type { Project } from '../../data/projects'
import OptImg from '../OptImg'

const lines = 'stroke-white/25'

function Art({ visual }: { visual: Project['thumbnail']['visual'] }) {
  if (visual === 'urea')
    return (
      <g fill="none" strokeWidth="2">
        <g className={lines}>
          <line x1="200" y1="150" x2="130" y2="205" /><line x1="200" y1="150" x2="270" y2="205" />
          <line x1="192" y1="150" x2="192" y2="85" /><line x1="208" y1="150" x2="208" y2="85" />
          <line x1="130" y1="205" x2="100" y2="240" /><line x1="130" y1="205" x2="160" y2="245" />
          <line x1="270" y1="205" x2="240" y2="245" /><line x1="270" y1="205" x2="300" y2="240" />
        </g>
        <circle cx="200" cy="150" r="20" fill="#171717" stroke="#fff" strokeOpacity=".6" />
        <circle cx="200" cy="72" r="18" fill="#A31C1B" stroke="#A31C1B" />
        <circle cx="130" cy="205" r="18" fill="#171717" stroke="#fff" strokeOpacity=".6" />
        <circle cx="270" cy="205" r="18" fill="#171717" stroke="#fff" strokeOpacity=".6" />
        {[[100, 240], [160, 245], [240, 245], [300, 240]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="8" fill="#171717" stroke="#fff" strokeOpacity=".35" />)}
        <g fill="#fff" stroke="none" fontSize="14" fontWeight="600" textAnchor="middle"><text x="200" y="155">C</text><text x="200" y="77">O</text><text x="130" y="210">N</text><text x="270" y="210">N</text></g>
      </g>
    )
  if (visual === 'thermochromic')
    return (
      <g>
        <defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stopColor="#0d2a1c" /><stop offset=".55" stopColor="#1f4d34" /><stop offset="1" stopColor="#A31C1B" /></linearGradient></defs>
        <rect x="50" y="120" width="300" height="64" rx="10" fill="url(#tg)" stroke="#fff" strokeOpacity=".3" />
        <g className="stroke-white/40" strokeWidth="1.5">{Array.from({ length: 13 }, (_, i) => <line key={i} x1={62 + i * 23} y1="106" x2={62 + i * 23} y2={i % 4 === 0 ? 90 : 98} />)}</g>
        <g fill="#B8B8B8" fontSize="11" textAnchor="middle"><text x="62" y="82">COLD</text><text x="338" y="82" fill="#A31C1B">WARM</text></g>
        <circle cx="200" cy="152" r="18" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
        <path d="M120 215c30 20 60 20 80 0s60-20 80 0" fill="none" stroke="#fff" strokeOpacity=".15" strokeWidth="2" />
      </g>
    )
  return (
    <g fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="2">
      <rect x="30" y="125" width="52" height="50" rx="4" /><circle cx="150" cy="150" r="26" /><rect x="205" y="115" width="60" height="70" rx="6" stroke="#A31C1B" strokeOpacity="1" /><rect x="320" y="100" width="52" height="100" rx="4" />
      <g strokeOpacity=".6"><line x1="82" y1="150" x2="124" y2="150" /><line x1="176" y1="150" x2="205" y2="150" /><line x1="265" y1="150" x2="320" y2="150" /></g>
      <path d="M346 200V240H150V176" strokeDasharray="5 6" strokeOpacity=".3" />
      <g fill="#A31C1B" stroke="none"><path d="M124 145l8 5-8 5z" /><path d="M205 145l-3 5 3 5z" transform="translate(-4 0)" /><path d="M316 145l8 5-8 5z" /></g>
    </g>
  )
}

export default function ProjectThumb({ project, className = '' }: { project: Project; className?: string }) {
  const { thumbnail } = project
  return (
    <div className={`relative overflow-hidden bg-forest ${className}`}>
      {thumbnail.image ? (
        <OptImg src={thumbnail.image} alt={thumbnail.alt} sizes="(min-width:1024px) 420px, (min-width:640px) 50vw, 100vw" className="h-full w-full object-cover" />
      ) : (
        <svg viewBox="0 0 400 300" role="img" aria-label={thumbnail.alt} className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="tgrid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#fff" strokeOpacity=".05" /></pattern>
            <radialGradient id="tglow" cx=".5" cy=".5" r=".6"><stop offset="0" stopColor="#A31C1B" stopOpacity=".28" /><stop offset="1" stopColor="#A31C1B" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width="400" height="300" fill="#06110C" /><rect width="400" height="300" fill="url(#tgrid)" /><rect width="400" height="300" fill="url(#tglow)" />
          <Art visual={thumbnail.visual} />
        </svg>
      )}
    </div>
  )
}
