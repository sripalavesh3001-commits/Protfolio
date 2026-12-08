# Portfolio API (Express + TypeScript + Prisma + PostgreSQL + Cloudinary)

REST API and admin backend for the portfolio. Public endpoints serve **published** content only; every `/api/admin/*` endpoint requires a valid session.

## Structure
```
server/
├─ prisma/
│  ├─ schema.prisma            # data model (13 models)
│  ├─ migrations/0001_init/    # SQL migration
│  ├─ seed.ts + seed-data/     # loads the Phase 1–8 content (idempotent)
├─ src/
│  ├─ index.ts, app.ts, env.ts, db.ts
│  ├─ routes/    auth · public · admin · crud (generic CRUD) · uploads
│  ├─ middleware/ auth (JWT cookie + CSRF + Origin) · limits (rate limiting) · error
│  ├─ validation/schemas.ts    # Zod schemas for every write
│  ├─ storage/   cloudinary (production) · memory (tests only; refused in production)
│  ├─ services/  media (orphan-safe file cleanup) · activity log
│  └─ scripts/bootstrap-admin.ts
└─ tests/api.test.mjs          # 138-check integration suite (use a throwaway DB!)
```

## Local setup
1. **PostgreSQL** running locally (or a free Neon/Supabase/Render database).
2. `cp .env.example .env` and fill in `DATABASE_URL`, `JWT_SECRET` (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`), `FRONTEND_URL`, and the `CLOUDINARY_*` values.
3. Install, migrate, seed:
   ```bash
   npm install              # also runs `prisma generate`
   npm run migrate:deploy   # applies prisma/migrations (use `npm run migrate:dev` while developing the schema)
   npm run seed             # inserts the existing portfolio content; safe to re-run
   ```
4. **Create the admin (one time):**
   ```bash
   ADMIN_EMAIL=you@example.com ADMIN_INITIAL_PASSWORD='a-long-Passw0rd-here' npm run admin:create
   ```
   The password needs 12+ characters with upper-case, lower-case and a number. The command refuses to run again once an admin exists. Afterwards remove `ADMIN_INITIAL_PASSWORD` from your environment and change passwords in **Dashboard → Settings**. There is no registration page and no default password.
5. `npm run dev` → API on `http://localhost:4000` (`GET /api/health`).

## Production build
`npm run build` (generate client → type-check → bundle to `dist/index.js`) then `npm start`.

## Security model
- **Passwords**: bcrypt (cost 12). Login errors are generic and timing-equalised; 8 failed attempts / 15 min / IP are rate limited.
- **Session**: JWT (HS256, 8 h) in an `HttpOnly` cookie, `Secure` + `SameSite=None` in production (`Lax` in development). Nothing is stored in localStorage.
- **CSRF**: every state-changing admin request must send `X-CSRF-Token` (a per-session value bound to the JWT) and an allowed `Origin`.
- **Authorization**: `requireAdmin` guards the whole `/api/admin` router and re-checks the admin in the database on each request.
- **Validation**: Zod on every write; unknown fields are dropped; URLs must be `http(s)`.
- **Contact form**: validated, tag-stripped, honeypot (`website` field), 5 messages / hour / IP; stored in PostgreSQL.
- **Uploads**: server-side only (secrets never reach the browser), file type detected from magic bytes (images ≤ 5 MB, PDFs ≤ 10 MB, resume PDF ≤ 5 MB), SVG rejected, safe random filenames. Replaced/removed files are deleted from Cloudinary only when no record references them.
- **Headers/CORS**: Helmet; CORS restricted to `FRONTEND_URL`. Errors never expose stack traces or secrets.
- `STORAGE_DRIVER=memory` exists for automated tests and is refused when `NODE_ENV=production`.

## API
Envelope: `{ ok: true, data }` or `{ ok: false, error: { code, message, details? } }`.

Public (no auth): `GET /api/public/{skills, projects, projects/:slug, experiences, experiences/:slug, certifications, certifications/:slug, achievements, achievements/:slug, resume, contact-info}` and `POST /api/public/contact`.
Auth: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
Admin (session required): `GET /api/admin/dashboard`; CRUD + `PATCH /:id/publish` for `skills, projects, experiences, certifications, achievements, social-links`; `resumes` (+ `PATCH /:id/current`, `/:id/publish`); `GET|PUT contact-info`; `messages` (+ `PATCH /:id/read`); `GET|PUT settings`, `POST settings/password`; `POST /api/admin/uploads`, `DELETE /api/admin/uploads/:id`.

Only the single resume that is both **current** and **published** is ever returned publicly; older versions never are.

## Email notifications (optional)
New contact messages are **always stored in PostgreSQL first**; email is sent afterwards and can never lose a message. Set `EMAIL_PROVIDER` to `resend` (needs `RESEND_API_KEY`, `EMAIL_FROM`) or `smtp` (needs `SMTP_HOST`, `EMAIL_FROM`, optional `SMTP_PORT/SMTP_SECURE/SMTP_USER/SMTP_PASS`). The recipient is the address saved in **Dashboard → Settings**, or `NOTIFY_EMAIL`. Each message records `notifyStatus` (`none`/`sent`/`failed`) and can be retried from the dashboard. With `EMAIL_PROVIDER=none` (default) nothing is sent. Failures are logged without credentials.
*Tested:* SMTP delivery against a local SMTP receiver; Resend request format against a local stub. *Not tested:* delivery through the real Resend service.

## Rate limiting
In-memory by default (**per instance**). Set `REDIS_URL` to share limits across instances; the dashboard (Settings → System) shows which mode is active, and the API logs a warning in production when running in memory mode. If Redis is unreachable at start-up the API falls back to memory mode and says so; if it fails later, requests are allowed rather than blocked.

## Uploads: lifecycle and cleanup
Every upload is recorded in `MediaAsset`. A file counts as *used* if any record (published or draft) references its URL. Replacing/removing a file deletes it from storage only when nothing else uses it. Uploads never attached to a record are *temporary*: after `UPLOAD_ORPHAN_TTL_HOURS` (default 24) they can be removed with **Settings → Storage cleanup**, `npm run media:cleanup -- --dry-run` (then without `--dry-run`), or automatically with `MEDIA_CLEANUP_ENABLED=true`. Cleanup re-checks references right before each deletion and is guarded by a database lock (one instance at a time).

## Backups and recovery
`npm run db:backup` (needs `pg_dump`) before every production migration; `npm run db:restore -- <file>` with `TARGET_DATABASE_URL` (restore into a new database first). Restoring an old backup restores the old schema, so re-run `npm run migrate:deploy` afterwards. Cloudinary files are not part of database backups. Details: `../DEPLOYMENT.md` §3 and §10.

## Migrations
`0001_init` (tables) and `0002_phase10_hardening` (message notification columns + a PostgreSQL partial unique index guaranteeing at most one current resume). The partial index cannot be expressed in `schema.prisma`; it lives only in the SQL migration, so keep it if Prisma ever suggests changes.
Note: the migration SQL was verified by applying it to PostgreSQL 16 with `psql`; the Prisma `migrate` CLI could not be run in the build sandbox, so run `npm run migrate:deploy` once yourself.

## Tests
`tests/api.test.mjs` (138 checks) and `tests/phase10.test.mjs` (61 checks: SMTP + Resend stub, Redis, cleanup, resume race, sessions, env validation; needs `redis-server`). Both create and delete data: **use a throwaway database only**. `npm run verify:deployment` checks a live deployment from the outside.

## Not included (be aware)
- Real Cloudinary and real Resend delivery were not testable in the build environment (no credentials/network) and are untested.
- No CAPTCHA, no multi-factor authentication; limits are per IP (see `../docs/SECURITY_AUDIT.md`).
