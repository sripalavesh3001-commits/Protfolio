# Phase 11 – work in progress (not finalized)

Built on the Phase 10 project. Contains (A) Tab-key fix, (B) image upload for 5 sections, (C) visitor analytics, (D) exit feedback.

## Deploy
1. `cd server && npm run migrate:deploy` (adds migrations `0003_phase11_images` and `0004_phase11_analytics_feedback`; additive only).
2. Optional env: `ANALYTICS_TIMEZONE` (IANA name, default `Asia/Kolkata`) decides which calendar day a visit belongs to.
3. Frontend needs no new env vars (uses the existing `VITE_API_BASE_URL`).

## A. Admin Tab-key fix
`Modal` (src/admin/ui.tsx) re-ran its focus effect on every keystroke (callers pass a new inline `onClose`), pulling focus back to the dialog. Now focus is set once on open; only Escape/Tab are handled; Tab/Shift+Tab wrap inside the dialog.

## B. Image upload (Skills, Projects, Experience, Achievements, Certificates)
JPG/JPEG/PNG/WEBP, max 5 MB, validated in the browser and on the server (magic bytes). Skills: `imageUrl`/`imageAlt`. Projects and Certificates: new `images` galleries. Experience/Achievements: existing galleries. Shared lightbox with zoom and prev/next (src/components/media/). Broken URLs show a placeholder.

## C. Visitor analytics
- Public: `POST /api/public/analytics/visit` `{visitorId}` (UUID from localStorage/cookie). One visit per session; server ignores repeats within 30 min; bots ignored. Stores only a SHA-256 of the id: no IP, user-agent or location.
- Admin (session required): `GET /api/admin/analytics?days=30&months=12`.
- Tables: `Visitor`, `VisitEvent`. Admin page: Visitor Analytics (cards, daily + monthly charts, new vs returning, table views).
- Browsers where the owner has signed in to the admin are not counted.

## D. Exit feedback
- Public: `POST /api/public/feedback` `{visitorId?, response: YES|NO, message?}` (NO requires 3–1000 chars; HTML stripped; one answer per visitor per 24 h; rate-limited; honeypot field `website`).
- Admin (session required): `GET /api/admin/feedback?response=YES|NO&page=&pageSize=`, `DELETE /api/admin/feedback/:id`. Table: `ExitFeedback`. Admin page: Portfolio Feedback.
- Back-button logic: src/lib/exitGuard.ts (history layout documented at the top of the file). Popup: src/components/feedback/ExitFeedbackModal.tsx.
- Mobile Chrome ignores history entries added without a user gesture, so the guard arms on the first tap/key press.

## Tests
- `server/tests/api.test.mjs` (138, existing) and `server/tests/phase11.test.mjs` (70 new; needs `DATABASE_URL` of the disposable test DB) – see headers for how to run.
- `tests/browser/exit-feedback.py` (80: tracking, popup, Back / back-swipe flows on emulated Android + desktop).
- `server/tests/phase11-images.schema.test.ts` (validation/serializer checks for image fields).
