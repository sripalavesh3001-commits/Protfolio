import type { ReactNode } from 'react'
import { Badge } from './ui'

export type Option = { value: string; label: string }
export type FieldDef =
  | { type: 'text' | 'textarea' | 'number' | 'date'; name: string; label: string; required?: boolean; help?: string; placeholder?: string; rows?: number }
  | { type: 'select'; name: string; label: string; options: Option[] | ((v: Record<string, any>) => Option[]); required?: boolean }
  | { type: 'checkbox'; name: string; label: string }
  | { type: 'lines' | 'facts' | 'blocks' | 'team' | 'gallery' | 'documents'; name: string; label: string; help?: string; folder?: string }
  | { type: 'image'; name: string; label: string; folder: string } | { type: 'file'; name: string; label: string; folder: string }
  | { type: 'heading'; label: string }

export interface ResourceConfig {
  key: string; title: string; singular: string; path: string
  columns: { label: string; render: (r: any) => ReactNode }[]
  fields: FieldDef[]; defaults: Record<string, any>
}
const opts = (...v: string[]): Option[] => v.map((x) => ({ value: x, label: x }))
const status = (r: any) => <Badge tone={r.published ? 'green' : 'grey'}>{r.published ? 'Published' : 'Draft'}</Badge>
const common: FieldDef[] = [{ type: 'number', name: 'displayOrder', label: 'Display order (lower shows first)' }, { type: 'checkbox', name: 'published', label: 'Published (visible on the public website)' }]
const slug: FieldDef = { type: 'text', name: 'slug', label: 'URL slug', help: 'Leave blank to generate from the title. Lowercase letters, numbers and hyphens.' }
const PRO = ['Industrial Training', 'Internship', 'Industrial Visit'], ACA = ['Workshop', 'Technical Event', 'Organizing Role', 'Volunteering']

export const resources: Record<string, ResourceConfig> = {
  skills: {
    key: 'skills', title: 'Skills', singular: 'skill', path: '/skills', defaults: { level: 'Basic Knowledge', icon: 'software', published: true },
    columns: [{ label: 'Skill', render: (r) => r.name }, { label: 'Category', render: (r) => r.category }, { label: 'Level', render: (r) => r.level }, { label: 'Order', render: (r) => r.displayOrder }, { label: 'Status', render: status }],
    fields: [
      { type: 'text', name: 'name', label: 'Skill name', required: true }, slug, { type: 'text', name: 'category', label: 'Category', required: true, help: 'Skills with the same category are grouped together.' },
      { type: 'select', name: 'level', label: 'Knowledge level', options: opts('Basic Knowledge', 'Intermediate Knowledge', 'Advanced Knowledge') },
      { type: 'select', name: 'icon', label: 'Icon', options: opts('simulation', 'software', 'code', 'data', 'analysis', 'hardware', 'lab') },
      { type: 'image', name: 'imageUrl', label: 'Skill image / logo (optional, replaces the icon on the card)', folder: 'skills' }, { type: 'text', name: 'imageAlt', label: 'Skill image alt text' },
      { type: 'textarea', name: 'summary', label: 'Short summary (Home preview)', rows: 2 }, { type: 'textarea', name: 'description', label: 'Description', rows: 4 }, ...common,
    ],
  },
  projects: {
    key: 'projects', title: 'Projects', singular: 'project', path: '/projects', defaults: { status: 'sample', visual: 'simulation', facts: [], sections: [], images: [], published: true },
    columns: [{ label: 'Title', render: (r) => r.title }, { label: 'Category', render: (r) => r.category }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }, { label: 'Order', render: (r) => r.displayOrder }, { label: 'Visibility', render: status }],
    fields: [
      { type: 'text', name: 'title', label: 'Project title', required: true }, slug, { type: 'text', name: 'category', label: 'Category', required: true },
      { type: 'select', name: 'status', label: 'Project status', options: opts('sample', 'preliminary', 'completed') },
      { type: 'image', name: 'thumbnailUrl', label: 'Thumbnail image', folder: 'projects' }, { type: 'text', name: 'thumbnailAlt', label: 'Thumbnail alt text' },
      { type: 'gallery', name: 'images', label: 'Project images: prototype photos, screenshots, diagrams, working model (multiple)', folder: 'projects' },
      { type: 'select', name: 'visual', label: 'Fallback visual (used when no thumbnail)', options: opts('urea', 'thermochromic', 'simulation') },
      { type: 'textarea', name: 'overview', label: 'Overview', required: true, rows: 5 }, { type: 'facts', name: 'facts', label: 'Key facts (up to 8)' },
      { type: 'textarea', name: 'notice', label: 'Notice banner (optional)', rows: 2 }, { type: 'heading', label: 'Detailed project content' }, { type: 'blocks', name: 'sections', label: 'Content sections' }, ...common,
    ],
  },
  experiences: {
    key: 'experiences', title: 'Experience', singular: 'experience', path: '/experiences', defaults: { category: 'professional', type: 'Industrial Training', status: 'confirmed', published: true, images: [], documents: [] },
    columns: [{ label: 'Title', render: (r) => r.title }, { label: 'Organization', render: (r) => r.organization }, { label: 'Type', render: (r) => r.type }, { label: 'Order', render: (r) => r.displayOrder }, { label: 'Status', render: status }],
    fields: [
      { type: 'text', name: 'title', label: 'Title', required: true }, slug, { type: 'text', name: 'organization', label: 'Organization / institution', required: true },
      { type: 'select', name: 'category', label: 'Category', options: [{ value: 'professional', label: 'Professional & Industrial Experience' }, { value: 'academic', label: 'Academic & Leadership Experience' }] },
      { type: 'select', name: 'type', label: 'Experience type', options: (v) => opts(...(v.category === 'academic' ? ACA : PRO)) },
      { type: 'text', name: 'role', label: 'Role / position' },
      { type: 'date', name: 'startDate', label: 'Start date', placeholder: 'YYYY-MM or YYYY-MM-DD' }, { type: 'date', name: 'endDate', label: 'End date', placeholder: 'YYYY-MM or YYYY-MM-DD' },
      { type: 'checkbox', name: 'ongoing', label: 'Ongoing (shows “Present”)' }, { type: 'select', name: 'status', label: 'Entry status', options: opts('confirmed', 'preliminary') },
      { type: 'textarea', name: 'overview', label: 'Overview', rows: 4 }, { type: 'lines', name: 'activities', label: 'Activities & responsibilities' }, { type: 'lines', name: 'technicalExposure', label: 'Technical exposure' },
      { type: 'lines', name: 'learned', label: 'Processes / equipment / technologies learned' }, { type: 'lines', name: 'skillsDeveloped', label: 'Skills developed' }, { type: 'lines', name: 'keyLearnings', label: 'Key learnings' },
      { type: 'gallery', name: 'images', label: 'Images: company, training photos, documents (first image is the cover)', folder: 'experience' }, { type: 'documents', name: 'documents', label: 'Supporting documents', folder: 'experience' },
      { type: 'textarea', name: 'notice', label: 'Notice banner (optional)', rows: 2 }, ...common,
    ],
  },
  certifications: {
    key: 'certifications', title: 'Certifications', singular: 'certification', path: '/certifications', defaults: { category: 'Online Courses', images: [], published: true },
    columns: [{ label: 'Title', render: (r) => r.title }, { label: 'Issuer', render: (r) => r.issuer }, { label: 'Category', render: (r) => r.category }, { label: 'Order', render: (r) => r.displayOrder }, { label: 'Status', render: status }],
    fields: [
      { type: 'text', name: 'title', label: 'Certificate title', required: true }, slug, { type: 'text', name: 'issuer', label: 'Issuing organization', required: true },
      { type: 'select', name: 'category', label: 'Category', options: opts('Online Courses', 'NPTEL Certifications', 'Industrial Training Certificates', 'Workshop Certificates', 'Technical Event Certificates', 'Seminar Certificates', 'Hackathon', 'Other Certifications') },
      { type: 'date', name: 'issueDate', label: 'Issue date', placeholder: 'YYYY-MM or YYYY-MM-DD' }, { type: 'text', name: 'duration', label: 'Course / programme duration', placeholder: 'e.g. 12 weeks' },
      { type: 'textarea', name: 'description', label: 'Short description (cards)', rows: 2 }, { type: 'textarea', name: 'overview', label: 'Overview', rows: 4 },
      { type: 'lines', name: 'topics', label: 'Topics covered' }, { type: 'lines', name: 'skills', label: 'Skills / knowledge gained' },
      { type: 'image', name: 'imageUrl', label: 'Certificate image (thumbnail)', folder: 'certificates' }, { type: 'text', name: 'imageAlt', label: 'Image alt text' },
      { type: 'gallery', name: 'images', label: 'Additional certificate images (multiple, optional)', folder: 'certificates' },
      { type: 'file', name: 'fileUrl', label: 'Original certificate (PDF or image)', folder: 'certificates' }, ...common,
    ],
  },
  socialLinks: {
    key: 'socialLinks', title: 'Professional profiles', singular: 'profile link', path: '/social-links', defaults: { platform: 'linkedin', published: true },
    columns: [{ label: 'Label', render: (r) => r.label }, { label: 'Platform', render: (r) => r.platform }, { label: 'URL', render: (r) => (r.url ? <span className="break-all">{r.url}</span> : <span className="text-muted">Not set (hidden)</span>) }, { label: 'Status', render: status }],
    fields: [{ type: 'select', name: 'platform', label: 'Platform', options: opts('linkedin', 'github', 'portfolio', 'other') }, { type: 'text', name: 'label', label: 'Label', required: true }, { type: 'text', name: 'url', label: 'Profile URL (https://…)', help: 'Profiles without a URL are hidden on the public site.' }, ...common],
  },
}
