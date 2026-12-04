# Security Review — Project Universe

Date: 2026-12-04 (updated for Phase 10 production hardening) · Scope: backend API, admin console, public site

## Authentication & sessions

| Control | Implementation | Status |
| --- | --- | --- |
| Password storage | bcrypt hash on seed/change; plaintext never stored | OK |
| Access token | JWT, short TTL, `httpOnly` cookie | OK |
| Refresh token | JWT, longer TTL, `httpOnly` cookie scoped to `Path=/api/admin/auth`, rotated on use, session revoked on logout | OK |
| Cookie flags | `httpOnly`, `Secure` in production, `SameSite=Lax` (Phase 10 — admin traffic is same-origin via `/api-proxy`, so `None` was unnecessary), `SameSite=Lax` in dev; refresh cookie path configurable via `AUTH_REFRESH_COOKIE_PATH` (must match the `/api-proxy` prefix used by the frontend — fixed in Phase 9 after live verification showed sessions expired at 15 min) | OK |
| Session persistence | Server-side session documents with TTL index; revocation works | OK |
| Secret strength | `JWT_*_SECRET` require ≥32 chars; `ADMIN_INITIAL_PASSWORD` ≥12 chars (env validation); JWT secrets now **required** when `NODE_ENV=production` | OK |

## Authorization & transport

| Control | Implementation | Status |
| --- | --- | --- |
| Route protection | `requireAdmin` guards every `/api/admin` route after auth endpoints | OK |
| CORS | Single `FRONTEND_URL` origin, `credentials: true`; no wildcard | OK |
| CSRF | `SameSite` cookies + `requireAllowedOrigin` middleware on **all** `/api/admin` routes including login/refresh/logout (extended in Phase 9 — previously only protected routes) | OK |
| Rate limiting | Login endpoint throttled (`loginLimiter`, 10/15min per IP+email); upload signature + delete endpoints throttled (30/hour per admin); `trust proxy` enabled so `req.ip` is the real client behind Render's proxy; refresh/logout unthrottled (token-bound, origin-checked). Limiter is in-memory — correct for the single Render instance; revisit if the API scales horizontally | OK |
| Security headers | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` on all API responses; `x-powered-by` disabled | OK |
| Body size | JSON body limit 100kb | OK |

## Input validation & injection

| Control | Implementation | Status |
| --- | --- | --- |
| Request validation | Zod schemas on all admin writes; `400 VALIDATION_ERROR` with issue details | OK |
| Mongo injection | Native driver with typed queries; no string-concatenated filters | OK |
| XSS | React escapes all rendered content; no `dangerouslySetInnerHTML`/`innerHTML`/`eval` in frontend | OK |
| URL validation | `z.string().url()` on project/section links; gallery `alt`/`caption` length-capped | OK |
| Slug safety | Format-validated slugs used only in parameterized queries | OK |
| Media uploads | Signed direct-to-Cloudinary uploads only; timestamp/public ID/folder/`allowed_formats` generated server-side; API secret never leaves the backend; formats restricted to JPEG/PNG/WebP/GIF/AVIF, 5 MB client cap | OK |
| Media deletion | `DELETE /api/admin/uploads` accepts a body-validated public ID restricted to the `pu/` namespace; deletion blocked when a published project or another project references the asset; authenticated Cloudinary Admin API used; provider errors mapped to safe codes | OK |

## Data exposure

| Control | Implementation | Status |
| --- | --- | --- |
| Public DTOs | Explicit response shapes; `internalNotes` and draft content never serialized | OK |
| Visibility | `visibility` field enforced in repository queries; unpublished projects 404 publicly | OK |
| Cache headers | Public GETs `max-age=30, stale-while-revalidate=120`; admin `no-store` | OK |
| Secrets in repo | `.env` gitignored; only `.env.example` with placeholders tracked | OK |

## Known accepted risks

- **18 moderate dev-only vulnerabilities** in the Jest → `glob`/`test-exclude` → `minimatch` chain. Dev/test tooling only; production dependency audit reports **0 vulnerabilities**. No non-breaking fix exists (`npm audit fix --force` would downgrade Jest); revisit when the upstream chain patches.
- **Atlas DB password + JWT secrets + initial admin password** were used during development and shared in dev chat — rotate before/with production hardening (see `docs/DEPLOYMENT.md` §0).
- **No CAPTCHA/WebAuthn** on admin login — rate limiting + strong password is the current posture; adequate for a single-admin portfolio.
- Gallery images may still reference arbitrary external `https?` URLs alongside Cloudinary uploads — uploaded assets are namespaced and deletable, but hand-entered URLs are not proxied or scanned; consider server-side image proxying if untrusted URLs become a concern.
- ~~`SameSite=Lax` hardening requires a backend redeploy~~ — resolved 2026-12-04: Render auto-deployed the merge and production now serves `SameSite=Lax` on both auth cookies (verified via login probe).

## Verification evidence

- 66 backend tests pass, including auth flow (login → me → refresh → logout), refresh-token reuse rejection, rate limiting, origin checks (covering auth endpoints), change-password session revocation, admin CRUD authorization, and media upload signature/delete validation (Phase 11).
- Live production E2E (2026-12-03): full admin journey executed against `shanubuildfolio.vercel.app` → Render API → Atlas — login, session, diagnostics, project create/edit/publish/visibility/unpublish/delete, question template + answer, theme lifecycle, logout revocation. Test data fully removed afterwards.
- Live auth verification (2026-12-04, Phase 10): login → refresh rotation → **refresh-token reuse rejected (401)** → **16.5-min access-token expiry survived via proxied refresh** → logout revocation; 11th bad login → 429; foreign-origin mutations → 403; forged access token → 401.
- Live header checks: public/admin `Cache-Control` and security headers confirmed on the deployed API; CORS origin restricted to the Vercel frontend.
