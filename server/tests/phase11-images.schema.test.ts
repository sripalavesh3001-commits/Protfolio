import { skillSchema, projectSchema, certificationSchema } from '../src/validation/schemas'
import { skillPublic, projectPublic, certificationPublic } from '../src/serializers'
const ok = (n: string, c: boolean) => console.log(c ? 'PASS' : 'FAIL', n)
const img = { src: 'https://res.cloudinary.com/x/image/upload/a.jpg', alt: 'a' }
const s = skillSchema.parse({ name: 'CFD', category: 'Sim', level: 'Basic Knowledge', imageUrl: img.src, imageAlt: 'cfd' })
ok('skill accepts image', s.imageUrl === img.src && s.imageAlt === 'cfd')
ok('skill without image -> null', skillSchema.parse({ name: 'x', category: 'y', level: 'Basic Knowledge' }).imageUrl === null)
ok('skill rejects javascript: url', !skillSchema.safeParse({ name: 'x', category: 'y', level: 'Basic Knowledge', imageUrl: 'javascript:alert(1)' }).success)
const p = projectSchema.parse({ title: 'T', category: 'C', overview: 'O', images: [img, { ...img, caption: 'cap' }] })
ok('project accepts images', p.images.length === 2)
ok('project default images []', projectSchema.parse({ title: 'T', category: 'C', overview: 'O' }).images.length === 0)
ok('project rejects >30 images', !projectSchema.safeParse({ title: 'T', category: 'C', overview: 'O', images: Array(31).fill(img) }).success)
const c = certificationSchema.parse({ title: 'T', issuer: 'I', category: 'Online Courses', images: [img] })
ok('cert accepts images', c.images.length === 1)
ok('skillPublic image', (skillPublic({ slug: 'a', name: 'n', imageUrl: img.src, imageAlt: '' }) as any).image.alt === 'n skill')
ok('skillPublic no image has no key', !('image' in skillPublic({ slug: 'a', name: 'n', imageUrl: null })))
ok('project thumb falls back to gallery', (projectPublic({ id: '1', title: 'T', images: [img], thumbnailUrl: null, visual: 'urea', thumbnailAlt: '' }) as any).thumbnail.image === img.src)
ok('cert public images', (certificationPublic({ id: '1', title: 'T', images: [img] }) as any).images.length === 1)
