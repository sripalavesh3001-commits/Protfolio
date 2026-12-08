/** Types + pure helpers. The values themselves now come from the database via /api/public/contact-info. */
export type SocialPlatform = 'linkedin' | 'github' | 'portfolio' | 'other'
export type ProfileKey = 'linkedin' | 'github' | 'email'

export interface ContactInfo { email?: string; phone?: string; location?: string; availability?: string }
export interface SocialLink { id: string; platform: SocialPlatform; label: string; url: string; displayOrder: number; published: boolean }
export interface ContactPayload { contactInfo: ContactInfo; socialLinks: SocialLink[] }

const isHttpUrl = (u?: string) => !!u && /^https?:\/\//i.test(u.trim())

export const visibleSocialLinks = (p?: ContactPayload): SocialLink[] => (p?.socialLinks ?? []).filter((s) => s.published && isHttpUrl(s.url)).sort((a, b) => a.displayOrder - b.displayOrder)
export const emailHrefOf = (i?: ContactInfo) => (i?.email?.trim() ? `mailto:${i.email.trim()}` : undefined)
export const phoneHrefOf = (i?: ContactInfo) => (i?.phone?.trim() ? `tel:${i.phone.replace(/[^\d+]/g, '')}` : undefined)

/** URL for the Hero icons; undefined when not configured. */
export function profileHref(p: ContactPayload | undefined, key: ProfileKey): string | undefined {
  if (key === 'email') return emailHrefOf(p?.contactInfo)
  return visibleSocialLinks(p).find((s) => s.platform === key)?.url
}
