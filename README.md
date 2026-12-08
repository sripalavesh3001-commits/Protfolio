# Sripalavesh M — Portfolio (React + Express + PostgreSQL)

Full-stack portfolio with a public website and a private admin CMS.

| Part | Tech | Where |
|---|---|---|
| Public site | React 18, TypeScript, Vite 7, Tailwind, Framer Motion, React Router 7 | `/src` |
| Admin dashboard | same app, lazy-loaded at `/admin/*` | `/src/admin` |
| API | Node, Express, TypeScript, Zod | `/server` |
| Database | PostgreSQL via Prisma 7 | `/server/prisma` |
| Files | Cloudinary (uploaded server-side) | `/server/src/storage` |

Public pages: Home (Hero, Skills preview, About, Education, Skills, Projects, Experience / Certifications / Achievements previews, Resume & Contact), `/projects/:slug`, `/experience`, `/experience/:slug`, `/certifications`, `/certifications/:slug`, `/achievements`, `/achievements/:slug`, `/resume`, `/contact`.
Admin: `/admin/login`, `/admin/dashboard` (Overview, Skills, Projects, Experience, Certifications, Achievements, Resume, Contact Details, Messages, Settings).

**Education and About remain static** (unchanged). Everything else on the public site is read from the database through `/api/public/*`; unpublished items are never returned.

## Run locally
Prerequisites: Node ≥ 20.19, PostgreSQL, a Cloudinary account (only needed to test uploads).

```bash
# 1. API
cd server
cp .env.example .env            # fill in DATABASE_URL, JWT_SECRET, FRONTEND_URL, CLOUDINARY_*
npm install
npm run migrate:deploy          # create/update tables (migrations 0001, 0002)
npm run seed                    # load the existing portfolio content (safe to re-run, never overwrites edits)
ADMIN_EMAIL=you@example.com ADMIN_INITIAL_PASSWORD='a-long-Passw0rd-here' npm run admin:create   # one time
npm run dev                     # http://localhost:4000

# 2. Website (new terminal, project root)
cp .env.example .env.local      # VITE_API_BASE_URL=http://localhost:4000
npm install
npm run dev                     # http://localhost:5173  ·  admin: http://localhost:5173/admin/login
```
Always open the site as `http://localhost:5173` (not `127.0.0.1`) so the login cookie works.

## Scripts
| Where | Command | Purpose |
|---|---|---|
| root | `npm run dev` / `build` / `typecheck` | website dev server / production build / type-check |
| root | `npm run audit:secrets [dir…]` | scan the project (and build folders) for committed secrets |
| `server` | `npm run dev` / `build` / `start` | API dev / production bundle / run bundle |
| `server` | `npm run migrate:deploy` · `migrate:dev` | apply migrations / create new ones during development |
| `server` | `npm run seed` · `admin:create` | initial content / one-time admin |
| `server` | `npm run db:backup` · `db:restore` | PostgreSQL backup and recovery (needs `pg_dump`/`pg_restore`) |
| `server` | `npm run media:cleanup -- --dry-run` | list/delete expired unused uploads |
| `server` | `npm run verify:deployment -- --site … --api …` | check a live deployment from outside |
| `server` | `node tests/api.test.mjs`, `node tests/phase10.test.mjs` | API and Phase 10 integration suites (**throwaway DB only**) |

## Environment variables
Frontend (`.env.example`): `VITE_API_BASE_URL`, `VITE_SITE_URL` — public values only.
API (`server/.env.example`): `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `CLOUDINARY_*` (required); `REDIS_URL`, `EMAIL_PROVIDER` + `EMAIL_FROM`/`NOTIFY_EMAIL`/`RESEND_API_KEY` or `SMTP_*`, `UPLOAD_ORPHAN_TTL_HOURS`, `MEDIA_CLEANUP_ENABLED`, `COOKIE_SAME_SITE` (optional). The server validates them at start-up and refuses unsafe configurations.

## Managing content
Sign in at `/admin/login`. Each module supports add / edit / delete, publish-unpublish and display order. Project pages are built from content blocks (paragraphs, lists, steps, cards, equations, tables, notes, images), so a new project needs no code. Uploads go through the server to Cloudinary with progress and preview. Replaced/removed files are cleaned up when nothing references them, and **Settings → Storage cleanup** removes uploads that were never saved to a record. New contact messages are stored first and optionally emailed (Settings → Send test email).

Resume rules: only the version that is **current and published** is public; other versions stay unpublished. (Their file URLs are not listed anywhere, but are not access-controlled.)

## Deployment
Follow **[DEPLOYMENT.md](DEPLOYMENT.md)** (Vercel + Render + PostgreSQL + Cloudinary, first-time data, cookies, verification script, backups and recovery, troubleshooting). This package has **not** been deployed.

## Quality reports
[docs/TEST_REPORT.md](docs/TEST_REPORT.md) · [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) · browser test scripts in `tests/browser/`.

## Known limitations
- Real Cloudinary and Resend delivery, and the live Vercel/Render deployment, have **not** been tested (no credentials/access when this was built).
- Rate limits are per instance unless `REDIS_URL` is set.
- No CAPTCHA or multi-factor authentication; see the security report for the full list.
- Text colours use slightly lighter tints of crimson and muted grey for WCAG contrast (`tailwind.config.js`).
