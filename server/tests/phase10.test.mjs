/**
 * Phase 10 backend tests: email notifications (real SMTP delivery to a local SMTP server + Resend request
 * format against a local stub), shared Redis rate limiting, orphan-upload cleanup, resume concurrency guard,
 * session revocation/expiry, env validation.
 *
 * !! Disposable test database only. Needs: PostgreSQL with migrations applied + seed + admin created, and
 * !! `redis-server` on PATH.   Run:  TEST_DATABASE_URL=postgresql://… node tests/phase10.test.mjs
 */
import { spawn, spawnSync } from 'node:child_process'
import http from 'node:http'
import { SMTPServer } from 'smtp-server'
import pg from 'pg'

const DB = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:pgpass@localhost:5432/portfolio_test'
const ADMIN = { email: process.env.TEST_ADMIN_EMAIL ?? 'admin@example.com', password: process.env.TEST_ADMIN_PASSWORD ?? 'Str0ngPassw0rd!x' }
const ORIGIN = 'http://localhost:5173'
let pass = 0, fail = 0; const failures = []
const check = (n, c, x = '') => { if (c) pass++; else { fail++; failures.push(n + (x ? ' → ' + x : '')) } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const sql = new pg.Pool({ connectionString: DB })
const q = async (text, params) => (await sql.query(text, params)).rows
async function until(fn, ms = 8000) { const t = Date.now(); while (Date.now() - t < ms) { const v = await fn(); if (v) return v; await sleep(100) } return null }

const baseEnv = { ...process.env, NODE_ENV: 'test', DATABASE_URL: DB, JWT_SECRET: 'phase10-test-secret-phase10-test-secret-123', FRONTEND_URL: ORIGIN, STORAGE_DRIVER: 'memory' }
function start(name, port, env = {}) {
  const logs = []
  const child = spawn('node_modules/.bin/tsx', ['src/index.ts'], { env: { ...baseEnv, PORT: String(port), ...env }, detached: true, cwd: new URL('..', import.meta.url).pathname })
  child.stdout.on('data', (d) => logs.push(String(d))); child.stderr.on('data', (d) => logs.push(String(d)))
  const inst = { name, port, base: `http://localhost:${port}`, logs, child, exited: false, stop: async () => { try { process.kill(-child.pid) } catch {} await sleep(300) } }
  child.on('exit', (code) => { inst.exited = true; inst.code = code })
  return inst
}
async function ready(inst) {
  const ok = (await until(async () => { if (inst.exited) return 'exited'; try { return (await fetch(inst.base + '/api/health')).ok } catch { return false } }, 20000)) === true
  if (!ok) console.error(`[harness] instance ${inst.name} not ready. exited=${inst.exited} code=${inst.code}\n${inst.logs.join('').slice(0, 800)}`)
  return ok
}
function client(inst) {
  const c = { jar: '', csrf: '', async call(method, path, { body, form, cookie = true, csrf = true } = {}) {
    const h = { Origin: ORIGIN }; if (cookie && c.jar) h.Cookie = c.jar; if (csrf && c.csrf && method !== 'GET') h['X-CSRF-Token'] = c.csrf
    let b; if (form) b = form; else if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body) }
    const r = await fetch(inst.base + path, { method, headers: h, body: b }); let json = null; try { json = await r.json() } catch {}
    return { status: r.status, json, headers: r.headers, setCookie: r.headers.getSetCookie?.() ?? [] }
  },
  async login(pw = ADMIN.password) { const r = await c.call('POST', '/api/auth/login', { body: { email: ADMIN.email, password: pw }, cookie: false }); if (r.status === 200) { c.jar = r.setCookie.map((x) => x.split(';')[0]).join('; '); c.csrf = r.json.data.csrfToken } return r } }
  return c
}
const contact = (inst, over = {}) => fetch(inst.base + '/api/public/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Visitor', email: 'visitor@example.com', subject: 'Hello there', message: 'A real message for the notification test.', ...over }) })
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
const upload = (c, name) => { const f = new FormData(); f.append('category', 'image'); f.append('folder', 'misc'); f.append('file', new Blob([Buffer.concat([png, Buffer.from(name)])], { type: 'image/png' }), name + '.png'); return c.call('POST', '/api/admin/uploads', { form: f }) }

// ---------- local SMTP receiver ----------
const mails = []
function smtpServer(port) {
  return new Promise((resolve, reject) => {
    const s = new SMTPServer({ authOptional: true, allowInsecureAuth: true, disabledCommands: ['STARTTLS'], logger: false,
      onAuth: (a, sess, cb) => cb(null, { user: a.username }),
      onData(stream, session, cb) { let raw = ''; stream.on('data', (d) => (raw += d)); stream.on('end', () => { mails.push({ raw, to: session.envelope.rcptTo.map((r) => r.address) }); cb() }) } })
    s.on('error', reject); s.listen(port, '127.0.0.1', () => resolve(s))
  })
}
function bodyOf(raw) {
  const [head, ...rest] = raw.split('\r\n\r\n'); let body = rest.join('\r\n\r\n')
  if (/Content-Transfer-Encoding:\s*base64/i.test(head)) return Buffer.from(body.replace(/\s+/g, ''), 'base64').toString('utf8')
  if (/Content-Transfer-Encoding:\s*quoted-printable/i.test(head)) { body = body.replace(/=\r?\n/g, ''); return Buffer.from(body.replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8') }
  return body
}
const header = (raw, name) => (raw.match(new RegExp(`^${name}:\\s*(.+)$`, 'mi')) ?? [])[1]

async function main() {
  let r
  // ======== 1. env validation ========
  for (const [label, env, expect] of [['resend without key', { EMAIL_PROVIDER: 'resend', EMAIL_FROM: 'a@b.co' }, 'RESEND_API_KEY'], ['smtp without host', { EMAIL_PROVIDER: 'smtp', EMAIL_FROM: 'a@b.co' }, 'SMTP_HOST']]) {
    const x = spawnSync('node_modules/.bin/tsx', ['src/index.ts'], { env: { ...baseEnv, PORT: '4190', ...env }, encoding: 'utf8', timeout: 20000 })
    check(`env: ${label} refuses to start`, x.status !== 0 && (x.stderr + x.stdout).includes(expect))
  }

  const blank = spawnSync('node_modules/.bin/tsx', ['src/index.ts'], { env: { ...baseEnv, PORT: '4192', COOKIE_SAME_SITE: '', REDIS_URL: '', EMAIL_PROVIDER: '', NOTIFY_EMAIL: '', RESEND_API_KEY: '' }, encoding: 'utf8', timeout: 9000 })
  check('env: blank optional values (as copied from .env.example) are accepted', (blank.stdout + blank.stderr).includes('API listening'), (blank.stdout + blank.stderr).slice(0, 200))
  const ph = spawnSync('node_modules/.bin/tsx', ['src/index.ts'], { env: { ...baseEnv, NODE_ENV: 'production', PORT: '4193', STORAGE_DRIVER: 'cloudinary', JWT_SECRET: 'replace-with-a-long-random-secret-at-least-32-characters' }, encoding: 'utf8', timeout: 15000 })
  check('env: placeholder JWT_SECRET is refused in production', ph.status !== 0 && (ph.stderr + ph.stdout).includes('placeholder'))
  // ======== 2. email notifications via real SMTP ========
  const smtp = await smtpServer(2525)
  let S = start('smtp', 4110, { EMAIL_PROVIDER: 'smtp', SMTP_HOST: '127.0.0.1', SMTP_PORT: '2525', SMTP_USER: 'mailer-user', SMTP_PASS: 'super-secret-smtp-pass', EMAIL_FROM: 'Portfolio <notify@portfolio.test>', NOTIFY_EMAIL: 'owner@example.com' })
  check('smtp instance starts', await ready(S))
  const A = client(S); await A.login()
  r = await A.call('GET', '/api/admin/settings'); check('settings reports email configured (no secrets)', r.json.data.system.emailConfigured === true && r.json.data.system.emailProvider === 'smtp' && !JSON.stringify(r.json).includes('super-secret'))
  r = await contact(S, { subject: 'Question about your project', message: 'I would like to discuss a collaboration.' }); check('contact → 201', r.status === 201)
  const got = await until(() => mails.find((m) => /Question about your project/.test(m.raw)))
  check('REAL delivery: mail received by SMTP server', !!got)
  if (got) {
    check('mail: recipient = NOTIFY_EMAIL', got.to.includes('owner@example.com')); check('mail: subject prefixed', /^New portfolio message: Question about your project/m.test(header(got.raw, 'Subject') ?? ''))
    check('mail: Reply-To is the visitor', (header(got.raw, 'Reply-To') ?? '').includes('visitor@example.com')); check('mail: body has the message', bodyOf(got.raw).includes('I would like to discuss a collaboration.'))
    check('mail: From header correct', (header(got.raw, 'From') ?? '').includes('notify@portfolio.test'))
  }
  const row1 = await until(async () => (await q(`SELECT * FROM "ContactMessage" WHERE subject='Question about your project' AND "notifyStatus"='sent'`))[0])
  check('DB: message stored with notifyStatus=sent + notifiedAt', !!row1 && !!row1.notifiedAt)
  const before = mails.length
  r = await contact(S, { subject: 'Header test\r\nBcc: evil@example.com', message: 'Trying to inject a Bcc header here.' }); const inj = await until(() => mails.find((m) => /Header test/.test(m.raw)))
  check('header injection: no Bcc header, no extra recipient', !!inj && !/^Bcc:/mi.test(inj.raw.split('\r\n\r\n')[0]) && !inj.to.includes('evil@example.com'))
  r = await A.call('PUT', '/api/admin/settings', { body: { notificationEmail: 'dashboard-set@example.com' } }); r = await A.call('POST', '/api/admin/settings/test-email')
  check('test-email endpoint → 200', r.status === 200); check('test email delivered to dashboard-configured address', !!(await until(() => mails.find((m) => /Portfolio test email/.test(m.raw) && m.to.includes('dashboard-set@example.com')))))
  // failure path: SMTP down
  await new Promise((res) => smtp.close(res)); r = await contact(S, { subject: 'Sent while mail is down', message: 'This must still be saved when email fails.' })
  check('SMTP down: visitor still gets 201', r.status === 201)
  const failedRow = await until(async () => (await q(`SELECT * FROM "ContactMessage" WHERE subject='Sent while mail is down' AND "notifyStatus"='failed'`))[0], 20000)
  check('SMTP down: message stored in PostgreSQL, status=failed', !!failedRow)
  check('SMTP down: failure logged without credentials', S.logs.join('').includes('[email] notification') && !S.logs.join('').includes('super-secret-smtp-pass') && !S.logs.join('').includes('mailer-user'))
  const smtp2 = await smtpServer(2525)
  r = await A.call('POST', `/api/admin/messages/${failedRow?.id}/notify`); check('retry notification after recovery → sent', r.status === 200 && r.json.data.notifyStatus === 'sent')
  check('admin sees notifyStatus in messages list', (await A.call('GET', '/api/admin/messages')).json.data.some((m) => m.notifyStatus === 'sent'))
  await S.stop(); await new Promise((res) => smtp2.close(res))
  // disabled
  S = start('noemail', 4111, { EMAIL_PROVIDER: 'none' }); await ready(S); const N = client(S); await N.login()
  r = await contact(S, { subject: 'No email configured', message: 'Stored without any notification.' }); check('email disabled: 201', r.status === 201)
  await sleep(500); check('email disabled: status stays none, message stored', (await q(`SELECT "notifyStatus" FROM "ContactMessage" WHERE subject='No email configured'`))[0]?.notifyStatus === 'none')
  check('email disabled: test-email → 409', (await N.call('POST', '/api/admin/settings/test-email')).status === 409)
  await S.stop()
  // Resend request format against a local stub
  await q(`DELETE FROM "SiteSetting"`) // forget the dashboard address so NOTIFY_EMAIL applies again
  const stub = []; let stubStatus = 200
  const rs = http.createServer((req, res) => { let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => { stub.push({ headers: req.headers, body: JSON.parse(b || '{}'), url: req.url }); res.writeHead(stubStatus, { 'Content-Type': 'application/json' }); res.end('{"id":"x"}') }) }).listen(4199)
  S = start('resend', 4112, { EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_test_super_secret_key', RESEND_API_URL: 'http://127.0.0.1:4199/emails', EMAIL_FROM: 'Portfolio <notify@portfolio.test>', NOTIFY_EMAIL: 'owner@example.com' }); await ready(S)
  await contact(S, { subject: 'Resend stub test', message: 'Checking the Resend request format.' }); await until(() => stub.length)
  const rq = stub[0]; check('resend: Bearer auth + JSON body (from/to/subject/text/reply_to)', !!rq && rq.headers.authorization === 'Bearer re_test_super_secret_key' && rq.body.to[0] === 'owner@example.com' && rq.body.reply_to === 'visitor@example.com' && /Resend stub test/.test(rq.body.subject) && /Checking the Resend/.test(rq.body.text), JSON.stringify(rq))
  check('resend: 2xx → status sent', !!(await until(async () => (await q(`SELECT 1 FROM "ContactMessage" WHERE subject='Resend stub test' AND "notifyStatus"='sent'`))[0])))
  stubStatus = 401; await contact(S, { subject: 'Resend rejected', message: 'The provider rejects this request.' })
  check('resend: provider error → message stored, status failed', !!(await until(async () => (await q(`SELECT 1 FROM "ContactMessage" WHERE subject='Resend rejected' AND "notifyStatus"='failed'`))[0])))
  check('resend: API key never logged', !S.logs.join('').includes('re_test_super_secret_key'))
  await S.stop(); rs.close()

  // ======== 3. Redis shared rate limiting ========
  const redis = spawn('redis-server', ['--port', '6390', '--save', '', '--appendonly', 'no'], { detached: true, stdio: 'ignore' }); await sleep(1500)
  const R1 = start('r1', 4120, { REDIS_URL: 'redis://127.0.0.1:6390' }), R2 = start('r2', 4121, { REDIS_URL: 'redis://127.0.0.1:6390' })
  check('two instances with Redis start', (await ready(R1)) && (await ready(R2)))
  const RC = client(R1); await RC.login(); check('settings report rateLimit=redis', (await RC.call('GET', '/api/admin/settings')).json.data.system.rateLimit === 'redis')
  const codes = []; for (let i = 0; i < 3; i++) codes.push((await contact(R1)).status); for (let i = 0; i < 3; i++) codes.push((await contact(R2)).status); codes.push((await contact(R1)).status, (await contact(R2)).status)
  check('Redis: limit of 5 is SHARED across both instances (201×5 then 429×3)', codes.filter((c) => c === 201).length === 5 && codes.filter((c) => c === 429).length === 3, codes.join(','))
  await R1.stop(); await R2.stop()
  const M1 = start('m1', 4122, {}), M2 = start('m2', 4123, {}); await ready(M1); await ready(M2)
  const mc = []; for (let i = 0; i < 5; i++) mc.push((await contact(M1)).status); for (let i = 0; i < 5; i++) mc.push((await contact(M2)).status)
  check('WITHOUT Redis: each instance counts separately (10×201) → documented limitation', mc.every((c) => c === 201), mc.join(','))
  check('settings report rateLimit=memory', (await (async () => { const c = client(M1); await c.login(); return c.call('GET', '/api/admin/settings') })()).json.data.system.rateLimit === 'memory')
  await M1.stop(); await M2.stop()
  const D = start('redisdown', 4124, { REDIS_URL: 'redis://127.0.0.1:6399' }); check('Redis unreachable at start: server still starts (fallback)', await ready(D)); await sleep(500)
  check('Redis unreachable: fallback is logged honestly', D.logs.join('').includes('PER-INSTANCE')); await D.stop()
  try { process.kill(-redis.pid) } catch {}

  // ======== 4. media cleanup ========
  const T = start('media', 4130, {}); await ready(T); const C = client(T); await C.login()
  const up = async (n) => (await upload(C, n)).json.data
  const [fa, fb, fc, fd] = [await up('attached'), await up('unsaved-old'), await up('unsaved-recent'), await up('shared')]
  check('4 uploads created', [fa, fb, fc, fd].every((x) => x?.id))
  const exp = (await C.call('POST', '/api/admin/experiences', { body: { title: 'Cleanup Exp', organization: 'O', category: 'academic', type: 'Workshop', images: [{ src: fa.url, alt: 'a' }, { src: fd.url, alt: 'd' }], published: true } })).json.data
  const cert = (await C.call('POST', '/api/admin/certifications', { body: { title: 'Cleanup Cert', issuer: 'I', category: 'Other Certifications', imageUrl: fd.url, published: false } })).json.data
  await q(`UPDATE "MediaAsset" SET "createdAt" = now() - interval '48 hours' WHERE id = ANY($1)`, [[fa.id, fb.id, fd.id]])
  r = await C.call('GET', '/api/admin/media/orphans?hours=24'); check('orphans preview lists ONLY the unsaved old file', r.json.data.orphans.length === 1 && r.json.data.orphans[0].id === fb.id, JSON.stringify(r.json.data.orphans.map((o) => o.originalName)))
  r = await C.call('POST', '/api/admin/media/cleanup', { body: { olderThanHours: 24, dryRun: true } }); check('dry run deletes nothing', r.json.data.deleted === 0 && (await fetch(fb.url)).status === 200)
  const [x1, x2] = await Promise.all([C.call('POST', '/api/admin/media/cleanup', { body: { olderThanHours: 24 } }), C.call('POST', '/api/admin/media/cleanup', { body: { olderThanHours: 24 } })])
  check('concurrent cleanups: no errors (lock → one runs, other 409 or no-op)', [x1, x2].every((x) => x.status === 200 || x.status === 409), `${x1.status},${x2.status}`)
  check('expired unsaved file removed from storage + DB', (await fetch(fb.url)).status === 404 && (await q(`SELECT 1 FROM "MediaAsset" WHERE id=$1`, [fb.id])).length === 0)
  check('referenced file kept (even though old)', (await fetch(fa.url)).status === 200); check('recent unsaved file kept (not expired yet)', (await fetch(fc.url)).status === 200)
  check('file shared by experience + certificate kept', (await fetch(fd.url)).status === 200)
  await C.call('DELETE', `/api/admin/experiences/${exp.id}`)
  check('deleting one record: file still used by another record is NOT deleted', (await fetch(fd.url)).status === 200 && (await q(`SELECT 1 FROM "MediaAsset" WHERE id=$1`, [fd.id])).length === 1)
  check('deleting one record: its exclusive file IS deleted', (await fetch(fa.url)).status === 404)
  await C.call('DELETE', `/api/admin/certifications/${cert.id}`); check('deleting the last reference removes the shared file', (await fetch(fd.url)).status === 404)
  check('unsaved recent file still tracked', (await q(`SELECT 1 FROM "MediaAsset" WHERE id=$1`, [fc.id])).length === 1)
  await q(`UPDATE "MediaAsset" SET "createdAt" = now() - interval '72 hours' WHERE id=$1`, [fc.id])
  const cli = spawnSync('node_modules/.bin/tsx', ['src/scripts/media-cleanup.ts', '--dry-run', '--hours', '24'], { env: { ...baseEnv, PORT: '4131' }, encoding: 'utf8', timeout: 30000, cwd: new URL('..', import.meta.url).pathname })
  check('CLI preview (npm run media:cleanup -- --dry-run) lists the file, deletes nothing', cli.stdout.includes('Unreferenced: 1') && (await fetch(fc.url)).status === 200, cli.stdout + cli.stderr)
  await T.stop()
  const SC = start('sched', 4132, { MEDIA_CLEANUP_ENABLED: 'true', MEDIA_CLEANUP_INITIAL_DELAY_SECONDS: '2', UPLOAD_ORPHAN_TTL_HOURS: '24' }); await ready(SC)
  const gone = await until(async () => (await q(`SELECT 1 FROM "MediaAsset" WHERE id=$1`, [fc.id])).length === 0, 15000)
  check('scheduled cleanup removes the expired unreferenced file automatically', !!gone); await SC.stop()
  r = await q(`SELECT 1 FROM "MediaAsset"`); check('no stray media rows left', r.length === 0)

  // ======== 5. resume guard ========
  const Z = start('resume', 4140, {}); await ready(Z); const RZ = client(Z); await RZ.login()
  const mk = async (t) => (await RZ.call('POST', '/api/admin/resumes', { body: { title: t, fileUrl: `https://example.com/${t}.pdf`, isCurrent: false, published: true } })).json.data
  const [ra, rb] = [await mk('RA'), await mk('RB')]
  const results = await Promise.all(Array.from({ length: 12 }, (_, i) => RZ.call('PATCH', `/api/admin/resumes/${i % 2 ? ra.id : rb.id}/current`, { body: {} })))
  check('concurrent set-current: every request handled cleanly (200, or 409 — never 500)', results.every((x) => x.status === 200 || x.status === 409), results.map((x) => x.status).join(','))
  check('exactly ONE current resume after the race', (await q(`SELECT count(*)::int AS n FROM "ResumeVersion" WHERE "isCurrent"`))[0].n === 1)
  let guard = ''; try { await q(`UPDATE "ResumeVersion" SET "isCurrent"=true`) } catch (e) { guard = e.message }
  check('database itself rejects two current resumes', /ResumeVersion_single_current_idx|duplicate key/.test(guard), guard)
  await q(`DELETE FROM "ResumeVersion"`)
  check('no-store on admin/auth responses', RZ.call && (await RZ.call('GET', '/api/admin/dashboard')).headers.get('cache-control') === 'no-store' && (await RZ.call('GET', '/api/auth/me')).headers.get('cache-control') === 'no-store')
  await Z.stop()

  // ======== 6. sessions ========
  const P = start('session', 4150, {}); await ready(P); const s1 = client(P), s2 = client(P); await s1.login(); await s2.login()
  const oldCookie = s1.jar
  r = await s1.call('POST', '/api/admin/settings/password', { body: { currentPassword: ADMIN.password, newPassword: 'Phase10NewPassw0rd' } }); check('password change → 200 with new csrf', r.status === 200 && !!r.json.data.csrfToken)
  const fresh = r.setCookie.map((x) => x.split(';')[0]).join('; '); const newCsrf = r.json.data.csrfToken
  check('OTHER sessions are revoked by the password change', (await s2.call('GET', '/api/auth/me')).status === 401)
  const stale = client(P); stale.jar = oldCookie; check('old cookie of the same browser is revoked too', (await stale.call('GET', '/api/auth/me')).status === 401)
  const freshC = client(P); freshC.jar = fresh; freshC.csrf = newCsrf; check('new session returned by the change works (reads + writes)', (await freshC.call('GET', '/api/auth/me')).status === 200 && (await freshC.call('PUT', '/api/admin/settings', { body: { name: 'Admin' } })).status === 200)
  check('old password rejected, new accepted', (await client(P).login(ADMIN.password)).status === 401 && (await client(P).login('Phase10NewPassw0rd')).status === 200)
  const back = client(P); await back.login('Phase10NewPassw0rd'); await back.call('POST', '/api/admin/settings/password', { body: { currentPassword: 'Phase10NewPassw0rd', newPassword: ADMIN.password } })
  await P.stop()
  const E = start('expiry', 4151, { JWT_EXPIRES_HOURS: '0.0008' }); await ready(E); const ec = client(E); await ec.login()
  check('short-lived session valid immediately', (await ec.call('GET', '/api/auth/me')).status === 200); await sleep(4000)
  r = await ec.call('GET', '/api/auth/me'); check('expired session → 401 "Session expired"', r.status === 401 && /expired/i.test(r.json.error.message))
  check('expired session cannot write', (await ec.call('POST', '/api/admin/skills', { body: { name: 'x' } })).status === 401); await E.stop()

  console.log(`\nPHASE10 PASS ${pass}  FAIL ${fail}`); if (fail) console.log('FAILURES:\n - ' + failures.join('\n - '))
}
main().catch((e) => { console.error('TEST HARNESS ERROR:', e); process.exitCode = 1 }).finally(async () => { await sql.end(); process.exit() })
