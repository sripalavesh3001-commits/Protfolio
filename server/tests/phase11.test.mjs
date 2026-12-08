/**
 * Phase 11 API tests: visitor analytics + exit feedback, against a real (disposable) test database.
 * Start the API as described in api.test.mjs, then:  DATABASE_URL=<same test db> node tests/phase11.test.mjs
 * (The DB URL is only used to back-date rows so the 30-minute / daily / monthly rules can be tested.)
 */
import { randomUUID } from 'node:crypto'
import pg from 'pg'
const B = process.env.API_URL ?? 'http://localhost:4100', ORIGIN = process.env.TEST_ORIGIN ?? 'http://localhost:5173'
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL ?? 'admin@example.com', ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD ?? 'Str0ngPassw0rd!x'
let pass = 0, fail = 0; const failures = []
const check = (n, c, x = '') => { if (c) pass++; else { fail++; failures.push(n + (x ? ' → ' + x : '')) } }
let jar = '', csrf = ''
async function call(method, path, { body, cookie = false, ua = 'Mozilla/5.0 (Linux; Android 14) Chrome/126 Mobile Safari/537.36', origin = ORIGIN, csrfToken = csrf } = {}) {
  const h = { 'User-Agent': ua }; if (origin) h.Origin = origin
  if (cookie && jar) h.Cookie = jar
  if (cookie && csrfToken && method !== 'GET') h['X-CSRF-Token'] = csrfToken
  let b; if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body) }
  const r = await fetch(B + path, { method, headers: h, body: b })
  let j = null; try { j = await r.json() } catch { /* none */ }
  return { status: r.status, json: j, headers: r.headers }
}
const visit = (id, o) => call('POST', '/api/public/analytics/visit', { body: { visitorId: id }, ...o })
const fb = (body, o) => call('POST', '/api/public/feedback', { body, ...o })
const admin = (m, p, body) => call(m, '/api/admin' + p, { body, cookie: true })
const db = new pg.Client({ connectionString: process.env.DATABASE_URL ?? 'postgresql://pf:pf@localhost:5544/pftest' })
await db.connect()
const IST = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)

// ---------- auth: private endpoints are not public ----------
for (const [m, p] of [['GET', '/analytics'], ['GET', '/feedback'], ['GET', '/feedback?response=YES'], ['DELETE', '/feedback/x']]) {
  const r = await call(m, '/api/admin' + p); check(`${m} /api/admin${p} without session → 401`, r.status === 401, String(r.status))
}
check('no public GET for feedback list', (await call('GET', '/api/public/feedback')).status === 404)
check('no public GET for analytics', (await call('GET', '/api/public/analytics')).status === 404)
const lr = await call('POST', '/api/auth/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD }, origin: ORIGIN })
const ck = (await fetch(B + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN }, body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }) }))
jar = ck.headers.getSetCookie().map((c) => c.split(';')[0]).join('; '); csrf = (await ck.json()).data.csrfToken
check('admin login works', lr.status === 200 && !!jar)

await db.query('TRUNCATE "ExitFeedback", "VisitEvent", "Visitor" CASCADE')
const empty = (await admin('GET', '/analytics')).json.data
check('empty state: zero totals (no dummy data)', empty.totals.totalVisits === 0 && empty.totals.uniqueVisitors === 0 && empty.totals.todaysVisitors === 0 && empty.totals.returningVisitors === 0)
check('daily has 30 zero-filled days', empty.daily.length === 30 && empty.daily.every((d) => d.visits === 0))
check('monthly has 12 zero-filled months', empty.monthly.length === 12)
check('empty feedback summary zeros', (await admin('GET', '/feedback')).json.data.summary.total === 0)

// ---------- visit tracking ----------
const A = randomUUID(), Bv = randomUUID(), C = randomUUID()
let r = await visit(A); check('first visit counted', r.status === 200 && r.json.data.counted === true, JSON.stringify(r.json))
r = await visit(A); check('refresh (same visitor, <30 min) not counted again', r.json.data.counted === false)
r = await visit(A); check('second refresh not counted', r.json.data.counted === false)
r = await visit(Bv); check('different visitor counted', r.json.data.counted === true)
let s = (await admin('GET', '/analytics')).json.data.totals
check('totals: 2 visits, 2 unique, 2 today', s.totalVisits === 2 && s.uniqueVisitors === 2 && s.todaysVisitors === 2 && s.returningVisitors === 0, JSON.stringify(s))
// returning visitor after the 30 min session window
await db.query(`UPDATE "Visitor" SET "lastSeenAt" = now() - interval '31 minutes' WHERE "visitorKey" = encode(sha256($1::bytea), 'hex')`, [A])
r = await visit(A); check('visit after 30+ min counts as new visit', r.json.data.counted === true)
s = (await admin('GET', '/analytics')).json.data.totals
check('returning visitor tracked: 3 visits, 2 unique, 1 returning', s.totalVisits === 3 && s.uniqueVisitors === 2 && s.returningVisitors === 1 && s.newVisitors === 1, JSON.stringify(s))
check('today visitors still distinct (2), today visits 3', s.todaysVisitors === 2 && s.todaysVisits === 3)
// concurrency: 10 simultaneous first requests → exactly one visitor + one visit
const D = randomUUID(); const burst = await Promise.all(Array.from({ length: 10 }, () => visit(D)))
check('burst of 10 identical first visits: all 200', burst.every((x) => x.status === 200))
check('burst creates exactly 1 visitor / 1 event', (await db.query(`SELECT count(*)::int n FROM "VisitEvent" e JOIN "Visitor" v ON v.id=e."visitorId" WHERE v."visitorKey"=encode(sha256($1::bytea),'hex')`, [D])).rows[0].n === 1)
// validation + bots
check('invalid visitor id → 400', (await visit('not-a-uuid')).status === 400)
check('missing body → 400', (await call('POST', '/api/public/analytics/visit', { body: {} })).status === 400)
check('SQL-ish id → 400', (await visit("1' OR '1'='1")).status === 400)
r = await visit(randomUUID(), { ua: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }); check('crawler not counted', r.status === 200 && r.json.data.counted === false)
check('crawler left no row', (await db.query('SELECT count(*)::int n FROM "Visitor"')).rows[0].n === 3)
// privacy: stored columns
const cols = (await db.query(`SELECT column_name FROM information_schema.columns WHERE table_name IN ('Visitor','VisitEvent','ExitFeedback')`)).rows.map((x) => x.column_name.toLowerCase())
check('no ip / user-agent / location columns stored', !cols.some((c) => /ip|agent|ua$|location|email|name|phone/.test(c) && c !== 'visitorkey'), cols.join())
check('raw visitor id is not stored (hash only)', (await db.query(`SELECT count(*)::int n FROM "Visitor" WHERE "visitorKey" = $1`, [A])).rows[0].n === 0)

// ---------- daily / monthly grouping ----------
const now = new Date(), yest = IST(new Date(now.getTime() - 86400e3)), lastMonthDay = IST(new Date(now.getTime() - 40 * 86400e3))
const vid = (await db.query(`SELECT id FROM "Visitor" LIMIT 1`)).rows[0].id
await db.query(`INSERT INTO "VisitEvent"(id,"visitorId",day,"isReturning") VALUES ('t1',$1,$2,false),('t2',$1,$2,true),('t3',$1,$3,false)`, [vid, yest, lastMonthDay])
const an = (await admin('GET', '/analytics?days=30&months=12')).json.data
const yd = an.daily.find((d) => d.date === yest)
check('daily: yesterday has 2 visits / 1 unique / 1 returning', yd.visits === 2 && yd.uniqueVisitors === 1 && yd.returningVisits === 1, JSON.stringify(yd))
check('daily: last entry is today', an.daily.at(-1).date === an.today && an.today === IST(now))
check('daily sorted ascending', an.daily.every((d, i) => i === 0 || an.daily[i - 1].date < d.date))
const thisM = IST(now).slice(0, 7)
check('monthly: current month includes today\'s visits', an.monthly.at(-1).month === thisM && an.monthly.at(-1).visits >= 3)
check('monthly: 40-day-old visit lands in an earlier month', an.monthly.filter((m) => m.month !== thisM).reduce((a, m) => a + m.visits, 0) >= 1)
check('range params honoured', (await admin('GET', '/analytics?days=7&months=3')).json.data.daily.length === 7 && (await admin('GET', '/analytics?days=7&months=3')).json.data.monthly.length === 3)
check('bad range → 400', (await admin('GET', '/analytics?days=9999')).status === 400)
check('analytics response has no visitor ids / keys', !JSON.stringify(an).includes('visitorKey'))

// ---------- feedback ----------
r = await fb({ visitorId: A, response: 'YES' }); check('YES saved (201)', r.status === 201 && r.json.data.saved === true, JSON.stringify(r.json))
r = await fb({ visitorId: A, response: 'NO', message: 'second answer same day' }); check('same visitor second answer ignored as duplicate', r.status === 200 && r.json.data.duplicate === true)
check('duplicate not stored', (await db.query(`SELECT count(*)::int n FROM "ExitFeedback"`)).rows[0].n === 1)
r = await fb({ visitorId: Bv, response: 'NO' }); check('NO without text rejected', r.status === 400)
r = await fb({ visitorId: Bv, response: 'NO', message: '  ' }); check('NO with blank text rejected', r.status === 400)
r = await fb({ visitorId: Bv, response: 'NO', message: 'ab' }); check('NO with 2 chars rejected', r.status === 400)
r = await fb({ visitorId: Bv, response: 'NO', message: 'x'.repeat(1001) }); check('NO over 1000 chars rejected', r.status === 400)
r = await fb({ visitorId: Bv, response: 'NO', message: '<script>alert(1)</script>Add more project <b>photos</b>\n\n\n\nand a dark mode' }); check('NO with text saved', r.status === 201, JSON.stringify(r.json))
const bad = [{ response: 'MAYBE' }, { response: 'yes' }, {}, { response: 'YES', visitorId: 'nope' }]
for (const b of bad) check('invalid feedback body rejected: ' + JSON.stringify(b), (await fb(b)).status === 400)
r = await fb({ response: 'YES', website: 'http://spam' }); check('honeypot: neutral 200, nothing stored', r.status === 200 && (await db.query('SELECT count(*)::int n FROM "ExitFeedback"')).rows[0].n === 2)
r = await fb({ response: 'YES' }); check('feedback without visitor id accepted (anonymous)', r.status === 201)
r = await fb({ visitorId: C, response: 'NO', message: 'Too slow on my phone' }); check('visitor with no recorded visit can still send', r.status === 201)
r = await fb({ visitorId: D, response: 'YES', message: 'ignored text on yes' }); check('YES ignores message', r.status === 201)

let list = (await admin('GET', '/feedback')).json.data
check('summary: 3 YES, 2 NO, total 5', list.summary.yes === 3 && list.summary.no === 2 && list.summary.total === 5, JSON.stringify(list.summary))
check('percentages 60 / 40', list.summary.positivePercent === 60 && list.summary.negativePercent === 40)
check('latest first', list.items.every((x, i) => i === 0 || new Date(list.items[i - 1].createdAt) >= new Date(x.createdAt)) && list.items[0].number > list.items.at(-1).number)
check('items show Visitor N / response / message / date', list.items.every((x) => /^Visitor \d+$/.test(x.visitor) && ['YES', 'NO'].includes(x.response) && x.createdAt))
const nos = (await admin('GET', '/feedback?response=NO')).json.data
check('NO filter returns only NO (2)', nos.total === 2 && nos.items.every((x) => x.response === 'NO' && x.message))
check('summary unaffected by filter', nos.summary.total === 5)
const yes = (await admin('GET', '/feedback?response=YES')).json.data
check('YES filter returns only YES (3) with no message', yes.total === 3 && yes.items.every((x) => x.response === 'YES' && x.message === null))
const html = nos.items.find((x) => /photos/.test(x.message))
check('HTML tags stripped, text kept, blank lines collapsed', html && !/[<>]/.test(html.message) && /Add more project photos/.test(html.message) && !/\n{3}/.test(html.message), html?.message)
const p1 = (await admin('GET', '/feedback?pageSize=2&page=1')).json.data, p3 = (await admin('GET', '/feedback?pageSize=2&page=3')).json.data
check('pagination: 3 pages, 2/2/1 items', p1.pages === 3 && p1.items.length === 2 && p3.items.length === 1)
check('bad filter → 400', (await admin('GET', '/feedback?response=MAYBE')).status === 400)
// persistence ("refresh"): a brand-new request chain sees the same data
const again = (await admin('GET', '/feedback')).json.data
check('data persists across requests (DB-backed)', again.summary.total === 5 && again.items.length === 5)
// delete needs auth + CSRF
const target = again.items[0].id
check('delete without session → 401', (await call('DELETE', `/api/admin/feedback/${target}`)).status === 401)
check('delete without CSRF → 403', (await call('DELETE', `/api/admin/feedback/${target}`, { cookie: true, csrfToken: '' })).status === 403)
check('delete with session+CSRF → 200', (await admin('DELETE', `/feedback/${target}`)).status === 200)
check('delete unknown → 404', (await admin('DELETE', `/feedback/${target}`)).status === 404)
check('total reduced to 4', (await admin('GET', '/feedback')).json.data.summary.total === 4)
check('CORS: public tracking allowed from the site origin', (await visit(randomUUID())).headers.get('access-control-allow-origin') === ORIGIN)

// ---------- rate limit on public feedback ----------
let limited = false
for (let i = 0; i < 25 && !limited; i++) limited = (await fb({ response: 'YES' })).status === 429
check('feedback endpoint is rate limited', limited)

await db.query('TRUNCATE "ExitFeedback", "VisitEvent", "Visitor" CASCADE'); await db.end()
console.log(`\nPASS ${pass}  FAIL ${fail}`); if (failures.length) console.log(failures.map((f) => ' ✗ ' + f).join('\n'))
process.exit(fail ? 1 : 0)
