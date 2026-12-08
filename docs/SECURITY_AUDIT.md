# Security audit report (Phase 10)

Scope: the React frontend, the Express API, PostgreSQL schema, file uploads, configuration and dependencies.
Method: code review plus **executed tests** against a real PostgreSQL database, a real Redis, a real SMTP receiver and a real browser.
No real secrets are printed here. Not covered: penetration testing by a third party, the live production environment (nothing is deployed), Cloudinary's and the hosting providers' own security.

## 1. Result summary
| Area | Result | Evidence |
|---|---|---|
| Password storage | Verified | bcrypt, cost 12; hash prefix `$2…$` seen in the database; hashes never returned by any endpoint (API suite). |
| Session cookie | Verified | `HttpOnly`; in production `Secure; SameSite=None` (checked on a production-mode server); `Lax` in development. No token in localStorage/sessionStorage (browser test). |
| Authorization | Verified | Every `/api/admin/*` route rejects missing/invalid sessions (401), checked for uploads, CRUD, messages, settings. Admin is re-checked in the database on every request. |
| CSRF | Verified | Writes without or with a wrong `X-CSRF-Token` → 403; foreign `Origin` → 403. |
| CORS | Verified | Foreign origin gets no CORS headers; the configured origin gets credentials access. |
| Input validation | Verified | Zod on every write; invalid type/category/URL/slug/date → 400 with field messages; `javascript:` and `file:` URLs rejected. |
| Upload safety | Verified (server logic) | Type detected from file bytes; fake PNG (text), SVG, PDF-as-image, image-as-resume all rejected; 6 MB image rejected; random safe filenames. Cloudinary itself not reached (see §4). |
| Rate limiting | Verified | Login: 429 after 8 failures. Contact: 429 after 5/hour. **Redis mode shared across two instances (tested); memory mode is per instance (tested, documented).** |
| Error responses | Verified | Malformed JSON → 400 without stack trace; storage failure → generic message (details only in server log); 500 pages show a generic message. |
| Environment validation | Verified | Missing/short `JWT_SECRET`, invalid `FRONTEND_URL`, `STORAGE_DRIVER=memory` in production, incomplete email settings → server refuses to start with a clear message. |
| Secrets in code/builds | Verified | `npm run audit:secrets` over source + frontend build + server build: none. Scanner self-test detects planted secrets without printing them. Frontend bundle contains only the API URL. No `.env` in the release. |
| Dependencies | **Production: 0 known vulnerabilities. Dev tooling: 1 unpatched advisory** | See §3. |
| Frontend security headers | Verified in a harness | CSP, `nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy, HSTS, `noindex` for `/admin` (from `vercel.json`); the whole site and admin ran under this CSP with zero violations. Live Vercel headers not verified. |

## 2. Vulnerabilities and weaknesses found in Phase 10, and fixed
| # | Finding | Fix | Test |
|---|---|---|---|
| 1 | **Sessions survived a password change** (a stolen session stayed valid for up to 8 h). | Sessions are bound to the password version; changing the password invalidates every other session and issues a fresh one. | Other session → 401, old cookie → 401, new session works. |
| 2 | **`zod` 3.x high-severity advisory** (memory exhaustion when validating oversized collections). | Upgraded to zod 4. | Full 138-check API suite re-run, no regressions. |
| 3 | **Race condition**: simultaneous "set current resume" requests produced HTTP 500 and could in theory leave two current resumes. | Operations are serialised with a database lock **and** PostgreSQL itself now enforces "at most one current resume" (partial unique index, migration 0002). | 12 concurrent requests: only 200/409, never 500; exactly one current row; direct SQL attempt rejected. |
| 4 | Admin/auth responses could be cached by browsers/proxies. | `Cache-Control: no-store` on `/api/auth` and `/api/admin`. | Header checked. |
| 5 | Frontend served without security headers / CSP. | Headers added to `vercel.json`. | Whole site + admin audited under the CSP: 0 violations. |
| 6 | Dev-tooling advisories (Vite/esbuild dev server, React Router) in the frontend. | Upgraded to Vite 7, React Router 7, esbuild 0.28. | Build + 316 automated checks pass. |
| 7 | Uploaded file could remain in storage with no database record if saving the record failed. | Compensating delete. | **Implemented, failure path not tested** (hard to trigger). |
| 8 | Email header-injection risk when notifications were added. | Single-line sanitising + library header protection. | Injected `Bcc:` in a subject: not present in the delivered mail. |
| 9 | Email credentials could leak into logs. | Errors are redacted before logging. | Failure logs checked for the SMTP and Resend secrets: absent. |
| 10 | **Placeholder `JWT_SECRET` from `.env.example` was accepted** (public value → forgeable admin sessions if deployed unchanged). | Refused in production, warned in development. | Tested (production start with the placeholder exits with an error). |

## 3. Known remaining risks (accepted or open)
1. **Unpatched dev-tool advisory** — *picomatch ReDoS (GHSA-fc5q-39xc-vjpf)*, reported as 11 transitive "high" findings in `npm audit` for the frontend (Vite, Tailwind CLI tooling). No patched picomatch release exists yet (4.0.7 is the latest and is affected). It only matters if an attacker controls glob patterns passed to the build tools; here the patterns are fixed in config and **nothing from picomatch ships to visitors** (`npm audit --omit=dev` = 0). `npm audit fix --force` would downgrade Vite and jump Tailwind a major version, so it was **not** applied. Re-run `npm audit fix` when a patched release appears.
2. **Stateless sessions**: logging out clears the cookie, but a *stolen* token stays valid until it expires (default 8 h) unless the password is changed. Lower `JWT_EXPIRES_HOURS` for a stricter policy.
3. **No multi-factor authentication** and no per-account lockout (limits are per IP).
4. **Public file URLs**: Cloudinary files (including older resume versions) are not listed anywhere on the site/API, but anyone who knows the exact URL can fetch them. "Private" means not published, not access-controlled.
5. **Contact spam**: honeypot + rate limit only; there is no CAPTCHA.
6. **CSP**: `style-src 'unsafe-inline'` is required by the animation library; `connect-src https:` is broad because the API URL is not known in advance. Tighten `connect-src` to your API URL in `vercel.json` once you know it.
7. **Cross-site cookies** can be blocked by some browsers (see DEPLOYMENT.md §7).
8. **Rate limiting without Redis** is per instance.
9. External image URLs are blocked by the CSP (images must come from Cloudinary).

## 4. What could not be audited here
- Live deployment (Vercel/Render/Neon): not deployed.
- Real Cloudinary: no credentials/network in the test environment; the Cloudinary calls were exercised only to the point of failing safely.
- Real email providers: SMTP verified against a local SMTP receiver; Resend verified only for request format against a local stub.
- Safari/Firefox/iOS/Android real devices.

## 5. Recommendations
Rotate `JWT_SECRET`/database/Cloudinary credentials if they were ever shared; use a unique strong admin password; enable provider 2FA on GitHub, Vercel, Render, Cloudinary and the database; keep `npm audit` in your routine; take a database backup before each migration.
