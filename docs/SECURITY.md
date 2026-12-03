# Security Review — Project Universe

Date: 2026-12-03 · Scope: backend API, admin console, public site

## Authentication & sessions

| Control | Implementation | Status |
| --- | --- | --- |
| Password storage | bcrypt hash on seed/change; plaintext never stored | OK |
| Access token | JWT, short TTL, `httpOnly` cookie | OK |
| Refresh token | JWT, longer TTL, `httpOnly` cookie scoped to `Path=/api/admin/auth`, rotated on use, session revoked on logout | OK |
| Cookie flags | `httpOnly`, `Secure` + `SameSite=None` in production, `SameSite=Lax` in dev | OK |
| Session persistence | Server-side session documents with TTL index; revocation works | OK |
| Secret strength | `JWT_*_SECRET` require ≥32 chars; `ADMIN_INITIAL_PASSWORD` ≥12 chars (env validation) | OK |

## Authorization & transport

| Control | Implementation | Status |
| --- | --- | --- |
| Route protection | `requireAdmin` guards every `/api/admin` route after auth endpoints | OK |
| CORS | Single `FRONTEND_URL` origin, `credentials: true`; no wildcard | OK |
| CSRF | `SameSite` cookies + `requireAllowedOrigin` middleware on all admin mutations | OK |
| Rate limiting | Login endpoint throttled (`loginLimiter`); refresh/logout unthrottled (acceptable — token-bound) | OK |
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

## Data exposure

| Control | Implementation | Status |
| --- | --- | --- |
| Public DTOs | Explicit response shapes; `internalNotes` and draft content never serialized | OK |
| Visibility | `visibility` field enforced in repository queries; unpublished projects 404 publicly | OK |
| Cache headers | Public GETs `max-age=30, stale-while-revalidate=120`; admin `no-store` | OK |
| Secrets in repo | `.env` gitignored; only `.env.example` with placeholders tracked | OK |

## Known accepted risks

- **18 moderate dev-only vulnerabilities** in the Jest → `glob`/`test-exclude` → `minimatch` chain. Dev/test tooling only; production dependency audit reports **0 vulnerabilities**. No non-breaking fix exists (`npm audit fix --force` would downgrade Jest); revisit when the upstream chain patches.
- **Atlas DB password + initial admin password** were shared during development — rotate before real deployment (Phase 9).
- **No CAPTCHA/WebAuthn** on admin login — rate limiting + strong password is the current posture; adequate for a single-admin portfolio.
- Gallery images accept any `https?` URL — no upload pipeline yet (Cloudinary deferred to Phase 9); consider server-side image proxying if untrusted URLs become a concern.

## Verification evidence

- 45 backend tests pass, including auth flow (login → me → refresh → logout), rate limiting, origin checks, and admin CRUD authorization.
- Live Atlas verification: seeded admin, cookie auth, diagnostics, publish/unpublish cycle.
- Manual header checks: public/admin `Cache-Control` and new security headers confirmed on running server.
