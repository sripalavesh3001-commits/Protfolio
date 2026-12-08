# Browser test scripts (reference)

These are the scripts used for the Phase 10 browser testing. They are **not** needed to run or deploy the site.
They use Python Playwright against a **throwaway test stack** (never your production site or database).

Requirements: `pip install playwright && playwright install chromium`, and `npm i -D axe-core` (or set `AXE_PATH`).

Test stack: PostgreSQL test DB (migrations + seed + admin from `server/README.md`), the API with
`NODE_ENV=test STORAGE_DRIVER=memory` on port 4100 (`FRONTEND_URL` must include `http://localhost:4173`), the frontend built with
`VITE_API_BASE_URL=http://localhost:4100 VITE_SITE_URL=https://portfolio.example.test`, then:

```bash
TEST_CONNECT_SRC=http://localhost:4100 node tests/browser/static-server.mjs dist 4173 vercel.json   # serves dist with the real vercel.json headers (CSP etc.)
python tests/browser/e2e.py                       # public pages from DB + admin login/CRUD/uploads/resume/messages/logout (fresh seeded DB only)
node tests/browser/seed-demo.mjs                  # adds demo content with images/PDFs through the admin API (test DB only!)
python tests/browser/audit-routes.py              # every route, link crawl, images, PDFs, loading/error states, keyboard, SEO, headers
python tests/browser/audit-responsive-a11y.py     # overflow at 390/820/1440 px + axe accessibility on public and admin pages
```
The default admin credentials in the scripts (`admin@example.com` / `Str0ngPassw0rd!x`) are for the test database only.
