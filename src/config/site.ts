export interface NavItem {
  label: string
  id: string
  ready: boolean
  /** Set when the item opens its own page (e.g. '/experience') instead of scrolling on Home. */
  route?: string
}

/** Set `ready: true` when a section is built in a later phase. */
export const navItems: NavItem[] = [
  { label: 'Home', id: 'home', ready: true },
  { label: 'About', id: 'about', ready: true },
  { label: 'Education', id: 'education', ready: true },
  { label: 'Skills', id: 'skills', ready: true },
  { label: 'Projects', id: 'projects', ready: true },
  { label: 'Experience', id: 'experience', ready: true, route: '/experience' },
  { label: 'Certifications', id: 'certifications', ready: true, route: '/certifications' },
  { label: 'Resume', id: 'resume', ready: true, route: '/resume' },
  { label: 'Contact', id: 'contact', ready: true, route: '/contact' },
]

export const site = {
  name: 'SRIPALAVESH M',
  title: 'Chemical Engineering Student',
  intro: 'Exploring the science behind industrial processes, engineering innovation, and sustainable technologies.',
  rotating: ['Aspiring Process Engineer', 'Chemical Engineering Enthusiast', 'Process Simulation Learner', 'Future Industry Professional'],
  location: 'Tamil Nadu, India',
  /** Image lives at public/profile/profile.png (transparent PNG). */
  profileImage: '/profile/profile.png',
}

export type InfoKey = 'name' | 'hometown' | 'district' | 'location' | 'education' | 'institution'
export interface InfoItem { key: InfoKey; label: string; value: string }

export const about = {
  label: 'Get to know me',
  headingTop: 'Beyond the',
  headingAccent: 'Engineering',
  subheading: "Hello, I'm Sripalavesh.",
  intro:
    'I am Sripalavesh M, a B.Tech Chemical Engineering student at Kongu Engineering College. I am passionate about industrial processes, chemical manufacturing, and sustainable technologies. I continuously develop my technical knowledge and practical skills through academic projects, industrial training, and workshops. I aspire to become a skilled Chemical Engineer and contribute to industrial growth through innovation, safety, and efficiency.',
  journeyTitle: 'My Journey So Far',
  journey:
    'Currently pursuing my undergraduate degree in Chemical Engineering at Kongu Engineering College, I am building my understanding of chemical processes, industrial operations, and engineering fundamentals while exploring opportunities to develop practical technical skills.',
  place: { town: 'Kallidaikurichi', region: 'Tirunelveli, Tamil Nadu, India' },
  info: [
    { key: 'name', label: 'Full Name', value: 'SRIPALAVESH M' },
    { key: 'hometown', label: 'Hometown', value: 'Kallidaikurichi' },
    { key: 'district', label: 'District', value: 'Tirunelveli' },
    { key: 'location', label: 'Location', value: 'Tamil Nadu, India' },
    { key: 'education', label: 'Current Education', value: 'B.Tech Chemical Engineering' },
    { key: 'institution', label: 'Institution', value: 'Kongu Engineering College' },
  ] as InfoItem[],
}

export type EducationIcon = 'primary' | 'school' | 'college'
export interface EducationDetail { label: string; value: string }
export interface EducationEntry {
  id: string
  stage: string
  institution: string
  icon: EducationIcon
  /** Highlights the milestone as the current education. */
  current?: boolean
  /** Descriptive paragraph shown in the Education section. */
  description: string
  /** Key facts shown beneath the paragraph. */
  details: EducationDetail[]
}

export const educationCopy = {
  heading: 'My Education',
  fullSub: 'An Academic Journey from School to Engineering',
}

/** Single source of truth for the Education section. */
export const education: EducationEntry[] = [
  {
    id: 'primary', stage: 'Primary School', icon: 'primary',
    institution: 'Mahatma Gandhi Matriculation Higher Secondary School',
    description:
      'My education began at Mahatma Gandhi Matriculation Higher Secondary School, where I studied from LKG to 5th Standard in English medium. These early years were the starting point of my academic journey and the foundation of my formal schooling.',
    details: [{ label: 'Level', value: 'LKG – 5th Standard' }],
  },
  {
    id: 'higher-school', stage: 'Higher School Education', icon: 'school',
    institution: 'Tilak Vidhyalaya Higher Secondary School',
    description:
      'I continued my schooling at Tilak Vidhyalaya Higher Secondary School, where I studied from 6th Standard to 12th Standard in Tamil medium, I chose the Maths-Biology group. These seven years completed my school education and led to my admission into engineering.',
    details: [{ label: 'Level', value: '6th – 12th Standard' }],
  },
  {
    id: 'college', stage: 'Higher Education', icon: 'college', current: true,
    institution: 'Kongu Engineering College',
    description:
      'I am currently pursuing B.Tech Chemical Engineering at Kongu Engineering College (KEC), where I was admitted through Engineering Counselling. Through this programme I am building my understanding of chemical processes, industrial operations, and engineering fundamentals, while working towards a career in process engineering.',
    details: [
      { label: 'Degree', value: 'B.Tech Chemical Engineering' },
      { label: 'Department', value: 'Chemical Engineering' },
      { label: 'Admission', value: 'Engineering Counselling' },
      { label: 'Status', value: 'Currently Pursuing' },
    ],
  },
]

export const skillsCopy = {
  previewHeading: 'My Technical Skills',
  previewSub: 'Tools and technologies I am exploring.',
  previewCta: 'Explore All Skills',
  heading: 'My Skills',
  sub: 'Technical Knowledge & Engineering Tools',
  intro:
    'Throughout my Chemical Engineering journey, I am continuously developing my technical knowledge and learning engineering software tools that help me understand industrial processes and engineering applications.',
}

export const projectsCopy = {
  label: 'Projects',
  heading: 'My',
  accent: 'Projects',
  sub: 'Select a project to explore its details.',
  cta: 'View Project',
  back: 'Back to Projects',
}

export const experienceCopy = {
  label: 'Experience',
  previewSub: 'A glimpse of my industrial exposure and academic involvement.',
  previewCta: 'View All Experiences',
  cardCta: 'View Experience',
  detailsCta: 'View Details',
  heading: 'My',
  accent: 'Experience',
  sub: 'Industrial exposure, technical learning, and academic involvement.',
  back: 'Back to Experience',
}

export const certCopy = {
  label: 'Certifications', heading: 'My', accent: 'Certifications',
  sub: 'Courses, training, and workshops that support my learning.',
  previewSub: 'Certificates that support my learning.',
  previewCta: 'View All Certifications', cardCta: 'View Certificate', detailsCta: 'View Details', back: 'Back to Certifications',
  empty: 'No certificates have been added yet. Certificates will appear here with their images and original files once they are added.',
}

export const achCopy = {
  label: 'Achievements', heading: 'My', accent: 'Achievements',
  sub: 'Awards, recognitions, and accomplishments.',
  previewSub: 'Awards and recognitions.',
  previewCta: 'View All Achievements', cardCta: 'View Achievement', detailsCta: 'View Details', back: 'Back to Achievements',
  empty: 'No achievements have been added yet. Awards, competition results, and recognitions will appear here once they are added.',
}

export const resumeCopy = {
  label: 'Resume', heading: 'My', accent: 'Resume',
  sub: 'View my latest resume online or download a copy.',
  previewHeading: 'Let’s Connect', previewSub: 'See my resume or get in touch.',
  view: 'View Resume', download: 'Download Resume', open: 'Open in New Tab', contact: 'Contact Me',
  emptyTitle: 'Resume will be available soon.', emptyText: 'My resume has not been published yet. Please check back later.',
}

export const contactCopy = {
  label: 'Contact', heading: 'Get In', accent: 'Touch',
  sub: 'I would be glad to hear from you.',
  unavailable: 'Message sending is not available yet. This form will be activated once the secure message service is connected.',
}
