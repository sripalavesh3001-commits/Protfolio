/** Type only. The current published resume is served by /api/public/resume (older versions are never exposed). */
export interface ResumeVersion {
  id: string
  title: string
  description?: string
  fileUrl: string
  /** ISO 'YYYY-MM-DD'. */
  lastUpdated?: string
  isCurrent: boolean
  published: boolean
}
