import Hero from '../components/Hero'
import SkillsPreview from '../components/SkillsPreview'
import About from '../components/About'
import Education from '../components/Education'
import Skills from '../components/Skills'
import Projects from '../components/Projects'
import ExperiencePreview from '../components/ExperiencePreview'
import CertificationsPreview from '../components/CertificationsPreview'
import ResumeContactPreview from '../components/ResumeContactPreview'

export default function HomePage() {
  return (
    <>
      <Hero />
      <SkillsPreview />
      <About />
      <Education />
      <Skills />
      <Projects />
      <ExperiencePreview />
      <CertificationsPreview />
      <ResumeContactPreview />
      {/* Phase 9 (backend/admin) integrates here */}
    </>
  )
}
