# Deployment guide — Vercel (website) + Render (API) + PostgreSQL + Cloudinary

> **Status:** this project has **not been deployed** by the author of this package (no accounts or credentials were available).
> Everything below is a tested-in-parts recipe, not a record of a successful deployment. After you deploy, run
> `npm run verify:deployment` (step 8) to find out whether *your* deployment works.

Order matters: **database → Cloudinary → API → website → connect the two → verify**. Allow about 45 minutes.
Prepare a text file for notes; you will copy a few URLs and keys between dashboards. **Never paste secrets into the code or into chat.**

## 0. Before you start
1. Put the project in a **private** GitHub repository (Vercel and Render deploy from GitHub). Do not commit `.env` files (the `.gitignore` already blocks them).
2. Run `npm run audit:secrets` in the project root. It must say `No secrets found.`
3. Run `npm run typecheck`, then `cd server && npm run build` once locally to be sure it builds on your machine.

## 1. PostgreSQL
Choose one (check each provider's *current* free-plan limits; some free databases expire or pause):
- **Neon** (neon.tech) or **Supabase**: create a project → copy the **connection string**. Neon usually needs `?sslmode=require` at the end.
- **Render PostgreSQL**: New → PostgreSQL → copy the **Internal Database URL** (for the API on Render) and the **External Database URL** (for running seed/admin commands from your PC). Render's free database has a limited lifetime: use a paid plan or another provider for a real portfolio.

Keep the URL private. Format: `postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require`.

## 2. Cloudinary
Create a free account → Dashboard → **API Keys**. Note `cloud name`, `API key`, `API secret`. Files are stored under a `portfolio/` folder automatically.

## 3. Back up before you migrate (every time)
First deployment: the database is empty, nothing to lose. For every later deployment that adds a migration:
```bash
cd server
DATABASE_URL='<external db url>' npm run db:backup        # writes backups/portfolio-<date>.dump
```
(Windows: use Git Bash/WSL, or pgAdmin → right-click the database → **Backup…**.) Also note that Cloudinary files are **not** inside this backup.

## 4. API on Render
1. render.com → **New → Blueprint** → pick your repo (it reads `render.yaml`). *Or* New → Web Service with: Root Directory `server`, Build `npm install --include=dev && npm run build && npm run migrate:deploy`, Start `npm start`, Health Check Path `/api/health`.
2. Fill the environment variables:

| Variable | Required | Value |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `NODE_VERSION` | yes | `22` |
| `DATABASE_URL` | yes | the Postgres URL (internal URL if the DB is on Render) |
| `JWT_SECRET` | yes | 48+ random characters: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `FRONTEND_URL` | yes | your website URL, **no trailing slash** (set a placeholder now, fix in step 6). Several origins: comma separated |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | yes for uploads | from step 2 |
| `EMAIL_PROVIDER`, `EMAIL_FROM`, `NOTIFY_EMAIL`, `RESEND_API_KEY` (or `SMTP_*`) | optional | see step 9 |
| `REDIS_URL` | optional | only when running more than one instance (step 9) |
| `COOKIE_SAME_SITE` | optional | leave empty (see "Cookies" below) |

3. Deploy. In the logs you should see the migration being applied and `API listening on port … (production)`. A warning *"Rate limiting is in-memory…"* is expected without Redis.
4. Open `https://<your-api>.onrender.com/api/health` → `{"ok":true,"data":{"status":"up"}}`.
   Render's free instances sleep when idle, so the first request after a pause can take about a minute.

## 5. First-time data and your admin account (from your PC)
Run these **once** against the production database (use the *external* URL). Seeding is create-only: it never overwrites content you edit later.

macOS/Linux/Git Bash:
```bash
cd server && npm install
export DATABASE_URL='<external db url>'
npm run seed
ADMIN_EMAIL='you@example.com' ADMIN_INITIAL_PASSWORD='a-long-Passw0rd-123' npm run admin:create
```
Windows Command Prompt: use `set DATABASE_URL=...` / `set ADMIN_EMAIL=...` / `set ADMIN_INITIAL_PASSWORD=...` on separate lines, then the `npm run` commands. PowerShell: `$env:DATABASE_URL='...'`.
The password needs 12+ characters with upper-case, lower-case and a digit. The command refuses to run twice. Close the terminal afterwards so the password does not stay in the environment; change it later in **Dashboard → Settings**.

## 6. Website on Vercel
1. vercel.com → **Add New → Project** → import the repo. Framework: **Vite**. Root Directory: the project root (not `server`).
2. Environment variables (Production):
   - `VITE_API_BASE_URL` = `https://<your-api>.onrender.com` (no trailing slash)
   - `VITE_SITE_URL` = your real site address, e.g. `https://your-site.vercel.app` (or your custom domain). It is used for canonical tags, `sitemap.xml` and `robots.txt`.
3. Deploy. `vercel.json` already contains the SPA rewrite (so refreshing `/projects/...` or `/admin/...` works) and the security headers.
4. **Connect the two sides:** copy the final website URL into Render → `FRONTEND_URL` (no trailing slash; add preview URLs comma-separated if you use them) → redeploy the API. Without this, the browser blocks requests (CORS) and admin login fails.
5. `sitemap.xml` is generated at build time from the published content. After adding content, **redeploy** (or "Redeploy" in Vercel) to refresh it.

## 7. Cookies and domains (admin login)
Production cookies are `HttpOnly; Secure; SameSite=None` so a `*.vercel.app` site and a `*.onrender.com` API can share a session. Some browsers (notably Safari and some privacy settings) block such third-party cookies. The most reliable setup is **one parent domain**: `www.yourname.com` (Vercel) and `api.yourname.com` (Render custom domain). Then set `COOKIE_SAME_SITE=lax` on the API and use those two URLs everywhere.

## 8. Verify the live deployment
From the `server` folder on your PC:
```bash
npm run verify:deployment -- --site https://<your-site> --api https://<your-api>
# add login/cookie checks (password is read from the environment, not the command line):
VERIFY_ADMIN_EMAIL='you@example.com' VERIFY_ADMIN_PASSWORD='…' npm run verify:deployment -- --site https://<your-site> --api https://<your-api>
```
It checks: API health and public endpoints, CORS for your site, admin API protection, every route loading directly (refresh/rewrite), robots/sitemap, security headers, that the website was built with the right API URL, no secrets in the bundle, and (with credentials) cookie flags, session and CSRF. Fix every `FAIL` line, then do the manual checks:

| # | Manual production check (do these in a browser, on the real URLs) | Done |
|---|---|---|
| 1 | Public website loads; all navbar links work | ☐ |
| 2 | `/admin/login` signs you in; dashboard opens; refresh keeps you signed in | ☐ |
| 3 | Add and edit a skill/project; publish and unpublish it; check the public site each time | ☐ |
| 4 | Upload an image (project thumbnail) and see the preview | ☐ |
| 5 | Upload a certificate PDF; open its public page; the PDF shows and downloads | ☐ |
| 6 | Upload the resume PDF, mark it current + published; `/resume` shows and downloads it | ☐ |
| 7 | Send a message from `/contact`; it appears under Messages (and in your inbox if email is set up) | ☐ |
| 8 | Refresh a nested page such as `/projects/<slug>` | ☐ |
| 9 | Open the site on a phone | ☐ |
| 10 | Logout; `/admin/dashboard` redirects to login | ☐ |

## 9. Optional features
- **Email notifications.** Messages are always stored first; email is a bonus. *Resend:* create an API key, verify a sending domain/address, set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM="Portfolio <notify@your-domain>"`, `NOTIFY_EMAIL` (or set the address in Dashboard → Settings). *SMTP (e.g. Brevo, Mailgun, Gmail app password):* `EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`. Then use **Settings → Send test email**. Failed notifications show as *Failed* on the message with a **Retry** button.
- **Shared rate limiting (Redis).** Needed only if you scale to several API instances. Create a Redis/Key Value instance (Render Key Value, Upstash) and set `REDIS_URL`. Dashboard → Settings → System then shows *Shared (Redis)*. Without it, limits are per instance (fine for one instance).
- **Automatic cleanup of unused uploads.** `MEDIA_CLEANUP_ENABLED=true` (and optionally `UPLOAD_ORPHAN_TTL_HOURS`). You can also use **Settings → Storage cleanup** or `npm run media:cleanup -- --dry-run` first. Files used by any record are never deleted.

## 10. Recovery
- **Restore into a NEW database first:** `TARGET_DATABASE_URL='<new db url>' npm run db:restore -- backups/<file>.dump` (type `RESTORE` to confirm), check the content, then point `DATABASE_URL` at it and redeploy.
- A restored **old** backup brings back the **old schema**. Re-run `npm run migrate:deploy` afterwards (a redeploy does it) so the database matches the code again.
- Cloudinary files are separate from database backups; do not delete files from the Cloudinary dashboard manually.
- Code rollback: redeploy the previous commit in Render/Vercel. If the failed release added a migration, restore the pre-migration backup first.

## 11. Updating later
Push to GitHub → Vercel and Render redeploy automatically; Render applies new migrations during the build. Schema changes: edit `server/prisma/schema.prisma`, run `npm run migrate:dev` locally, commit the new `prisma/migrations/…` folder, take a backup, then deploy.

## 12. Troubleshooting
| Symptom | Likely cause and fix |
|---|---|
| Browser console: *blocked by CORS policy* | `FRONTEND_URL` on Render does not exactly equal the site origin (https, no trailing slash). Fix and redeploy the API. |
| Site shows *"The API address is not configured"* | `VITE_API_BASE_URL` was not set when Vercel built. Add it and **redeploy**. |
| Admin login works but you are sent back to the login page | Cookie blocked cross-site. Use one parent domain (step 7) or another browser to confirm. |
| Admin says *Origin not allowed* / *Invalid CSRF token* | Origin mismatch (see CORS) or you opened the site on a different URL than `FRONTEND_URL`. |
| 404 on refresh | `vercel.json` rewrite missing or Root Directory wrong. |
| Images/PDF blocked | Only Cloudinary images are allowed by the site's Content-Security-Policy. Upload through the dashboard instead of pasting external URLs, or add the host to `vercel.json`. |
| Uploads fail with *not configured* | `CLOUDINARY_*` missing/wrong on Render. |
| Build fails at `prisma generate` | Build command must install dev dependencies (`npm install --include=dev`). |
| `P1000` authentication failed | `DATABASE_URL` still has placeholder `USER`/`PASSWORD`, or special characters in the password are not URL-encoded. |
