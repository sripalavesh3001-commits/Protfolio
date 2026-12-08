import { Suspense, lazy, useEffect } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import ScrollManager from './components/ScrollManager'
import VisitTracker from './components/VisitTracker'
import ExitFeedbackModal from './components/feedback/ExitFeedbackModal'
import HomePage from './pages/HomePage'
import { setEnabled as setExitGuardEnabled } from './lib/exitGuard'

// Home loads immediately; every other page (and the admin app) is split into its own chunk.
const ProjectPage = lazy(() => import('./pages/ProjectPage'))
const ExperiencePage = lazy(() => import('./pages/ExperiencePage'))
const ExperienceDetailPage = lazy(() => import('./pages/ExperienceDetailPage'))
const CertificationsPage = lazy(() => import('./pages/CertificationsPage'))
const CertificationDetailPage = lazy(() => import('./pages/CertificationDetailPage'))
const ResumePage = lazy(() => import('./pages/ResumePage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const AdminApp = lazy(() => import('./admin/AdminApp'))

const SITE_TITLE = 'Sripalavesh M | Chemical Engineering Student & Aspiring Process Engineer'
const ROUTE_DESCRIPTIONS: Record<string, string> = {
  '/': 'Portfolio of Sripalavesh M, B.Tech Chemical Engineering student at Kongu Engineering College: projects, skills, experience, certifications and achievements.',
  '/experience': 'Industrial training, workshops and leadership experience of Sripalavesh M, a chemical engineering student.',
  '/certifications': 'Courses, workshops and certificates earned by Sripalavesh M, chemical engineering student.',
  '/resume': 'View or download the resume of Sripalavesh M, chemical engineering student and aspiring process engineer.',
  '/contact': 'Contact Sripalavesh M, a chemical engineering student from Tamil Nadu, India.',
}

/** Default <title>/<meta description> for the Home page and the list pages (detail pages set their own). */
function RouteMeta() {
  const { pathname } = useLocation()
  useEffect(() => {
    const d = ROUTE_DESCRIPTIONS[pathname.replace(/\/$/, '') || '/']
    if (!d) return
    let m = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m) }
    m.content = d
    if (pathname === '/') document.title = SITE_TITLE
  }, [pathname])
  return null
}

const Fallback = () => <div role="status" className="grid min-h-[60vh] place-items-center text-sm text-soft">Loading…</div>

export default function App() {
  const { pathname } = useLocation()
  // The exit-feedback popup is for visitors only: switch it off inside the admin area (this also covers client-side navigation to /admin).
  useEffect(() => { setExitGuardEnabled(!pathname.startsWith('/admin')) }, [pathname])
  if (pathname.startsWith('/admin'))
    return <Suspense fallback={<div className="grid min-h-screen place-items-center bg-charcoal text-sm text-soft">Loading…</div>}><AdminApp /></Suspense>
  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only z-[100] bg-crimson px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
      <Navbar />
      <ScrollManager />
      <RouteMeta />
      <VisitTracker />
      <ExitFeedbackModal />
      <motion.main id="main" tabIndex={-1} key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} className="outline-none">
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/projects/:slug" element={<ProjectPage />} />
            <Route path="/experience" element={<ExperiencePage />} />
            <Route path="/experience/:slug" element={<ExperienceDetailPage />} />
            <Route path="/certifications" element={<CertificationsPage />} />
            <Route path="/certifications/:slug" element={<CertificationDetailPage />} />
            <Route path="/resume" element={<ResumePage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </motion.main>
    </MotionConfig>
  )
}
