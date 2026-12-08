# Functional testing report (Phase 10)

**Legend** — ✅ Tested successfully · 🟡 Implemented, only partly tested (see note) · ⛔ Blocked (missing credentials or external access) · ❌ Not implemented

Environment: PostgreSQL 16, Node 22, Chromium (Playwright), local Redis, local SMTP receiver. All destructive tests ran against **separate throwaway databases**; no real portfolio data was touched.

## Result table
| Module | Test performed | Result |
|---|---|---|
| Frontend | All 15 public routes incl. 9 detail pages (1 `<h1>`, title, description, images load, no console/page errors, no CSP violations) | ✅ Pass |
| Frontend | Link crawl (all internal links resolve, anchors exist, external links safe); refresh on nested routes | ✅ Pass |
| Frontend | Loading, empty and error states (slow API, network failure, 500, retry, unknown slug) | ✅ Pass |
| Frontend | Contact form validation (empty submit, bad email, short message) | ✅ Pass |
| Frontend | Responsive: no horizontal overflow on 15 routes at 390 / 820 / 1440 px | ✅ Pass (Chromium emulation, no real devices) |
| Frontend | No duplicate API calls on Home and detail pages | ✅ Pass |
| Frontend | Accessibility: axe-core (WCAG 2 A/AA + best practices) on 26 public + admin pages → 0 violations; keyboard skip link and focus indicators | ✅ Pass (automated only; no screen-reader testing) |
| Frontend | Resume/certificate PDF sources and downloads serve real PDFs; image preview + larger view | ✅ Pass 🟡 (actual on-screen PDF rendering in a browser PDF viewer was not visually verified) |
| Backend | 138-check API suite on the **production bundle** (public API, auth, CSRF, CORS, CRUD ×6 modules, validation, uploads, messages, rate limits) | ✅ Pass 138/138 |
| Backend | 63-check Phase 10 suite (email, Redis, cleanup, resume race, sessions, env validation) | ✅ Pass 63/63 |
| Backend | Production build (`npm run build`) and start | ✅ Pass |
| Database | PostgreSQL: migrations 0001+0002 on a fresh DB; seed (idempotent, content identical to Phase 8); admin bootstrap (one-time) | ✅ Pass |
| Database | Upgrade path: Phase 9 DB with rows → backup → migration 0002 → all rows preserved | ✅ Pass |
| Database | Backup, restore into a new DB, restore with `--clean`, confirmation prompt; recovery order (restore old backup → re-apply migrations) | ✅ Pass |
| Database | Constraints: duplicate slug / admin email / second current resume rejected; timestamps set | ✅ Pass |
| Database | **`prisma migrate deploy` CLI itself** | ⛔ Blocked: the test sandbox cannot download Prisma's migration engine. The migration SQL was applied directly with `psql`. Run `npm run migrate:deploy` once on your machine. |
| Authentication | Login (wrong/unknown user generic error), logout, protected routes, cookie flags, expiry (short-lived session → 401), password change revokes other sessions, rate limit | ✅ Pass |
| Admin Dashboard | **Browser-tested:** Skills (create, edit, unpublish, delete, validation), Projects (edit existing, create with block editor + thumbnail upload), Experience (create with image + PDF upload), Certifications (create with PDF), Resume (upload, validation, publish, unpublish), Contact details + social link, Messages (open, mark read/unread, delete), Settings (weak password), Overview counts, mobile sidebar | ✅ Pass |
| Admin Dashboard | Achievements module create/edit **through the admin UI** | 🟡 Only the fake-image rejection was exercised in the browser; Achievements CRUD, publish and visibility were tested through the API |
| Admin Dashboard | Display order, publish/unpublish → public site sync, unpublished never visible | ✅ Pass |
| File Storage | Upload validation, size limits, safe names, previews, replace/delete, orphan detection, expired-upload cleanup (manual, CLI, scheduled), shared-file safety — using the in-memory test driver | ✅ Pass |
| File Storage | **Real Cloudinary uploads/deletes** | ⛔ Blocked: no credentials/network. The Cloudinary SDK path ran and failed safely without credentials. |
| File Storage | Compensating delete when saving an upload record fails | 🟡 Implemented, not failure-tested |
| Contact | Form → PostgreSQL, validation, honeypot (not stored), sanitising, rate limit (429), admin read/unread/delete | ✅ Pass |
| Contact | **Email notification via SMTP**: real delivery to a local SMTP server (recipient, subject, Reply-To, body), dashboard recipient override, test-email button, header-injection attempt, SMTP down → message still stored + status *failed* + safe log, retry → *sent*, disabled mode | ✅ Pass |
| Contact | Email via Resend | 🟡 Request format verified against a local stub (auth header, JSON, success/failure handling). **Real delivery not tested** (⛔ no API key/network). |
| Resume | Upload, replace, current/published rules, privacy of old versions, concurrent set-current, public download | ✅ Pass |
| Security | Authentication/authorization, CSRF, CORS, validation, headers, secrets scan, env validation, dependency audit | ✅ Pass (see SECURITY_AUDIT.md; one accepted dev-only advisory) |
| Rate limiting | Redis shared across two instances (5 allowed total, then 429 on both); memory mode per instance; Redis down at start → logged fallback | ✅ Pass |
| Deployment | Production URL testing on Vercel/Render | ⛔ **Not deployed. Not tested.** `npm run verify:deployment` is provided and passed 37/37 against a *local* stack only. |
| Deployment | Render/Vercel config files, build/start commands | 🟡 Build and start commands verified locally; the platform dashboards were not exercised |

## Counts of automated checks that passed
API 138 · Phase 10 backend 63 · browser end-to-end 68 · browser audit 49 (45 + 4) · deployment verifier (local) 37.

## Not tested at all
Lighthouse performance scores; Safari, Firefox, iOS, Android devices; screen readers; load testing; the live internet deployment; real Cloudinary/Resend delivery; the scheduled cleanup running for hours (it was verified with a 2-second start delay).

## Notes on changes made while testing
- **Colour contrast (design-affecting):** axe found the crimson `#A31C1B` used as small *text* on charcoal is only ~2.3:1 and the muted grey `#777` ~4.0:1 (WCAG AA needs 4.5:1). Text now uses a lighter tint (`crimson-text` `#E8605F`, `muted` `#8F8F8F`); fills, borders and buttons keep `#A31C1B`. To restore the exact original look, change those two values in `tailwind.config.js`; the accessibility finding will then return.
- Found by installing the release ZIP from scratch: copying `server/.env.example` to `.env` made the API refuse to start (blank `COOKIE_SAME_SITE=` rejected) and the placeholder `JWT_SECRET` was accepted. Blank values now mean "not set" and the placeholder secret is refused in production (warning in development); both are covered by tests.
- Fixed during testing: React warning on the Hero image attribute, brand-link accessible name, `aria-label` on a plain element, skipped heading levels, missing `<main>` on admin login, home meta description length, a race in "set current resume".
