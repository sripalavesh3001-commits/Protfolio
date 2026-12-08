import { existsSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const STATIC_ROUTES = ['/', '/experience', '/certifications', '/achievements', '/resume', '/contact']
const DYNAMIC: [string, string][] = [['projects', 'projects'], ['experiences', 'experience'], ['certifications', 'certifications'], ['achievements', 'achievements']]

/**
 * SEO files that depend on the real website address. Set VITE_SITE_URL (for example https://your-site.vercel.app)
 * at build time to get: canonical + og:url tags, sitemap.xml (static pages + the published items fetched from the API),
 * and a Sitemap line in robots.txt. Without it, no domain is invented: robots.txt is still emitted, sitemap/canonical are skipped.
 */
function seoPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '')
  const site = (env.VITE_SITE_URL ?? '').trim().replace(/\/$/, '')
  const api = (env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
  return {
    name: 'portfolio-seo',
    transformIndexHtml() {
      if (!site) return
      const tags: { tag: string; attrs: Record<string, string>; injectTo: 'head' }[] = [
        { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: `${site}/` }, injectTo: 'head' },
      ]
      if (existsSync('public/og-image.png')) tags.push(
        { tag: 'meta', attrs: { property: 'og:image', content: `${site}/og-image.png` }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' })
      return tags
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /admin\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ''}` })
      if (!site) { this.warn('VITE_SITE_URL is not set: sitemap.xml and canonical tags were skipped.'); return }
      const paths = [...STATIC_ROUTES]
      if (api) {
        for (const [endpoint, prefix] of DYNAMIC) {
          try {
            const res = await fetch(`${api}/api/public/${endpoint}`, { signal: AbortSignal.timeout(8000) })
            const json = (await res.json()) as { data?: { slug: string }[] }
            for (const item of json.data ?? []) if (item.slug) paths.push(`/${prefix}/${item.slug}`)
          } catch { this.warn(`Could not fetch ${endpoint} for the sitemap; only static pages were listed for it.`) }
        }
      }
      const urls = [...new Set(paths)].map((p) => `  <url><loc>${site}${p}</loc></url>`).join('\n')
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), seoPlugin(mode)],
  build: {
    rollupOptions: {
      output: { manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], motion: ['framer-motion'] } },
    },
  },
}))
