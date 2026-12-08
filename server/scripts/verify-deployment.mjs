#!/usr/bin/env node
/**
 * Verifies a LIVE deployment (frontend + API) from the outside. Safe: read-only, plus one honeypot contact
 * request that the API ignores (nothing is stored). Usage:
 *   node scripts/verify-deployment.mjs --site https://your-site.vercel.app --api https://your-api.onrender.com
 *   VERIFY_ADMIN_EMAIL=you@example.com VERIFY_ADMIN_PASSWORD='…' node scripts/verify-deployment.mjs --site … --api …   (adds login/cookie checks)
 * Add --allow-insecure only for local http:// testing.
 */
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined }
const site = (arg('site') ?? '').replace(/\/$/, ''), api = (arg('api') ?? '').replace(/\/$/, ''), insecureOk = process.argv.includes('--allow-insecure')
if (!site || !api) { console.error('Usage: node scripts/verify-deployment.mjs --site <frontend-url> --api <api-url>'); process.exit(2) }
const rows = []; const rec = (area, name, ok, info = '') => rows.push({ area, name, ok, info })
const get = async (url, opt = {}) => { try { return await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30000), ...opt }) } catch (e) { return { status: 0, headers: new Headers(), text: async () => '', json: async () => ({}), err: e.message } } }
const origin = new URL(site).origin

// API
let r = await get(`${api}/api/health`); const hj = r.status ? await r.json().catch(() => ({})) : {}
rec('API', 'health endpoint reports database up', r.status === 200 && hj.ok === true, `HTTP ${r.status}${r.err ? ' ' + r.err : ''}`)
const data = {}
for (const ep of ['skills', 'projects', 'experiences', 'certifications', 'achievements', 'resume', 'contact-info']) {
  r = await get(`${api}/api/public/${ep}`, { headers: { Origin: origin } }); const j = r.status ? await r.json().catch(() => null) : null
  rec('API', `GET /api/public/${ep}`, r.status === 200 && j?.ok === true && 'data' in j, `HTTP ${r.status}`); data[ep] = j?.data
}
r = await get(`${api}/api/public/skills`, { headers: { Origin: origin } })
rec('CORS', 'frontend origin is allowed (with credentials)', r.headers.get('access-control-allow-origin') === origin && r.headers.get('access-control-allow-credentials') === 'true', `ACAO=${r.headers.get('access-control-allow-origin')}`)
r = await get(`${api}/api/auth/login`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,x-csrf-token' } })
rec('CORS', 'preflight for login/admin requests succeeds', r.status === 204 && r.headers.get('access-control-allow-origin') === origin, `HTTP ${r.status}`)
r = await get(`${api}/api/public/skills`, { headers: { Origin: 'https://evil.example' } }); rec('CORS', 'unknown origin is NOT allowed', !r.headers.get('access-control-allow-origin'))
r = await get(`${api}/api/public/skills`); rec('API', 'security headers present, no X-Powered-By', !!r.headers.get('x-content-type-options') && !r.headers.get('x-powered-by'))
r = await get(`${api}/api/admin/dashboard`); rec('Security', 'admin API rejects unauthenticated requests (401)', r.status === 401, `HTTP ${r.status}`)
r = await get(`${api}/api/public/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ name: 'Deployment check', email: 'check@example.com', subject: 'Deployment check', message: 'Honeypot request; nothing is stored.', website: 'bot' }) })
rec('Contact', 'contact endpoint reachable from the frontend origin (honeypot, nothing stored)', r.status === 200, `HTTP ${r.status}`)
// Frontend
const first = (k) => data[k]?.[0]?.slug
const paths = ['/', '/experience', '/certifications', '/achievements', '/resume', '/contact', '/admin/login', ...[['projects', 'projects'], ['experiences', 'experience'], ['certifications', 'certifications'], ['achievements', 'achievements']].filter(([k]) => first(k)).map(([k, p]) => `/${p}/${first(k)}`)]
let indexHtml = ''
for (const p of paths) { r = await get(site + p); const t = r.status ? await r.text() : ''; if (p === '/') indexHtml = t; rec('Frontend', `${p} loads directly (SPA rewrite / refresh)`, r.status === 200 && t.includes('<div id="root">'), `HTTP ${r.status}`) }
for (const f of ['/robots.txt', '/sitemap.xml', '/favicon.svg']) { r = await get(site + f); rec('SEO', `${f} is served`, r.status === 200, `HTTP ${r.status}`) }
r = await get(site + '/'); rec('Frontend', 'security headers (CSP, nosniff, frame, referrer)', ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy'].every((h) => r.headers.get(h)))
r = await get(site + '/admin/login'); rec('Frontend', '/admin is marked noindex', /noindex/i.test(r.headers.get('x-robots-tag') ?? ''))
const js = [...indexHtml.matchAll(/src="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]); let bundle = ''
for (const s of js) bundle += await (await get(site + s)).text().catch(() => '')
const lazy = [...bundle.matchAll(/assets\/[\w-]+\.js/g)].slice(0, 0)
rec('Integration', 'frontend bundle contains the API URL (VITE_API_BASE_URL was set at build time)', bundle.includes(new URL(api).origin), bundle ? '' : 'could not read bundle')
rec('Security', 'frontend bundle contains no server secrets', !/(JWT_SECRET|DATABASE_URL|CLOUDINARY_API_SECRET|RESEND_API_KEY|SMTP_PASS)/.test(bundle))
// Admin session (optional)
const email = process.env.VERIFY_ADMIN_EMAIL, pw = process.env.VERIFY_ADMIN_PASSWORD
if (email && pw) {
  r = await get(`${api}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ email, password: pw }) })
  const sc = (r.headers.getSetCookie?.() ?? [])[0] ?? ''; const lj = r.status ? await r.json().catch(() => ({})) : {}
  rec('Auth', 'admin login succeeds', r.status === 200 && lj.ok === true, `HTTP ${r.status}`)
  rec('Auth', 'session cookie is HttpOnly' + (insecureOk ? '' : ' + Secure + SameSite'), /HttpOnly/i.test(sc) && (insecureOk || (/Secure/i.test(sc) && /SameSite=(None|Lax|Strict)/i.test(sc))), sc.replace(/pf_session=[^;]*/, 'pf_session=<jwt>'))
  const cookie = sc.split(';')[0]; r = await get(`${api}/api/auth/me`, { headers: { Cookie: cookie, Origin: origin } }); rec('Auth', 'session is accepted by /api/auth/me', r.status === 200)
  r = await get(`${api}/api/admin/dashboard`, { headers: { Cookie: cookie, Origin: origin } }); rec('Auth', 'authenticated dashboard API works', r.status === 200)
  r = await get(`${api}/api/admin/skills`, { method: 'POST', headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' }, body: '{}' }); rec('Security', 'write without CSRF token is rejected (403)', r.status === 403, `HTTP ${r.status}`)
  await get(`${api}/api/auth/logout`, { method: 'POST', headers: { Cookie: cookie, Origin: origin } })
} else console.log('(skipped login checks: set VERIFY_ADMIN_EMAIL and VERIFY_ADMIN_PASSWORD to include them)')
let area = ''; let bad = 0
for (const x of rows) { if (x.area !== area) { area = x.area; console.log(`\n${area}`) } console.log(`  ${x.ok ? 'PASS' : 'FAIL'}  ${x.name}${x.ok || !x.info ? '' : '  → ' + x.info}`); if (!x.ok) bad++ }
console.log(`\n${rows.length - bad}/${rows.length} checks passed.${bad ? ' Fix the FAIL lines above (see DEPLOYMENT.md → Troubleshooting).' : ''}`)
process.exit(bad ? 1 : 0)
