import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { projectsCopy } from '../../config/site'
import type { Project } from '../../data/projects'
import { rememberScroll } from '../ScrollManager'
import Reveal from '../Reveal'
import ProjectThumb from './ProjectThumb'

export default function ProjectCard({ project, delay = 0 }: { project: Project; delay?: number }) {
  return (
    <Reveal delay={delay} className="h-full">
      <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.3 }} className="h-full">
        <Link to={`/projects/${project.slug}`} onClick={rememberScroll}
          className="group relative flex h-full flex-col overflow-hidden border border-white/10 bg-white/[0.03] transition-colors duration-300 hover:border-crimson/60">
          <span aria-hidden="true" className="absolute left-0 top-0 z-10 h-10 w-[3px] bg-crimson transition-all duration-500 group-hover:h-full" />
          <div className="overflow-hidden">
            <ProjectThumb project={project} className="aspect-[4/3] transition-transform duration-700 group-hover:scale-105" />
          </div>
          <div className="flex flex-1 flex-col justify-between gap-5 p-5 sm:p-6">
            <h3 className="font-display text-2xl font-bold uppercase leading-tight tracking-wide sm:text-[1.7rem]">{project.title}</h3>
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-crimson-text">
              {projectsCopy.cta}
              <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </Link>
      </motion.div>
    </Reveal>
  )
}
