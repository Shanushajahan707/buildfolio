# Audit — Project Universe

Date: 2026-12-04 (Phase 10 update) · Branch: `feature/phase-10-production-hardening` · Base: `main` @ `27c08d7` (Phase 10 merged via PR #4)

## Phase 10 verification (2026-12-04, live)

| Check | Result |
| --- | --- |
| Deployed backend freshness | Phase 9 cookie-path fix confirmed live (`pu_rt` → `Path=/api-proxy/admin/auth`) |
| Auth E2E via `/api-proxy` | Login, `/auth/me`, diagnostics, refresh rotation, logout revocation all 200/401 as expected |
| Refresh-token reuse | Replayed rotated-out token → 401 `AUTH_SESSION_EXPIRED`; session unaffected |
| 15-min access-token expiry | `/auth/me` 401 after expiry → proxied refresh 200 → `/auth/me` 200; session survives |
| Rate limiting | 11th bad login in 15 min → 429 |
| Origin enforcement | Foreign `Origin` on login/refresh/logout → 403 `FORBIDDEN_ORIGIN` |
| Public API | Correct cache/security/CORS headers; warm timings 0.36–1.6s |
| SEO | `robots.txt` + `sitemap.xml` live; `/console` disallowed |

### Fixes made during Phase 10

- `SameSite=None` → `Lax` in production cookies (admin traffic is same-origin via `/api-proxy`; `None` was unnecessary attack surface). **Pending backend redeploy.**
- `trust proxy` enabled so rate limiting keys on real client IPs behind Render's proxy.
- Unexpected 500s now logged (were silent).
- Mongo `serverSelectionTimeoutMS` 30s → 5s (fails fast vs. frontend's 8s timeout).
- Rate-limit test timeout raised (bcrypt cost exceeded Jest's 5s default).

### Still outstanding

- Atlas least-privilege user + network-access review; secrets rotation — manual checklist in `docs/DEPLOYMENT.md` §0/§1.
- Cloudinary uploads deferred (`docs/CLOUDINARY.md`).
- Performance findings from the Lighthouse pass (LCP 4.2s / TBT 4.27s / one color-contrast issue) — optimization deferred to a dedicated pass.

### Phase 10 continuation (2026-12-04, second session)

- Backend redeploy confirmed live: Render auto-deployed the merge; `SameSite=Lax` now served on auth cookies; admin CRUD re-verified post-deploy.
- Cursor pagination verified at scale: 26 temporary published fixtures → 28 projects paged with `limit=12`, zero duplicates/missing, ordering + category/technology/search filters correct, featured endpoint clean; all fixtures deleted afterwards.
- Local gates re-run on `main` @ `27c08d7`: backend typecheck/lint/49 tests, frontend typecheck/lint/6 tests/production build — all pass.
- Lighthouse on production: Performance 52, Accessibility 96, Best Practices 100, SEO 100 (lab, throttled).

## Scope

Final quality and security audit covering the implemented system: Next.js 16 public site + admin console, Express/MongoDB backend, Atlas database, auth, theming, storytelling editor, performance work (Phases 1–7), plus Phase 9 production-readiness verification against the live Vercel/Render/Atlas deployment.

## Production verification (2026-12-03, live)

| Check | Result |
| --- | --- |
| Frontend `https://shanubuildfolio.vercel.app` | 200; landing, archive, project detail render real API data |
| Backend `https://shanubuildfolio.onrender.com` | `/api/health` 200; CORS locked to Vercel origin; security + cache headers correct |
| Public API DTOs | Explicit shapes only; draft/private projects 404 publicly |
| Admin auth | Login → httpOnly cookies → `/auth/me`, `/diagnostics` 200; bad login 401; admin routes 401 anonymous |
| Admin CRUD E2E | Create → edit → publish → public visibility → private/unpublish → delete all verified live; question template + answer verified; theme create/publish/activate/restore/delete verified |
| Session logout | Refresh token revoked server-side (verified 401 after logout) |
| SEO | `robots.txt` + `sitemap.xml` added this phase (previously absent); admin routes `noindex` |

## Issues found and fixed during Phase 9

- **Refresh cookie path bug (high):** `pu_rt` was scoped to `Path=/api/admin/auth`, but the admin UI proxies all API calls through `/api-proxy/admin/*`, so browsers never sent the refresh cookie — sessions expired after 15 minutes. Fixed via `AUTH_REFRESH_COOKIE_PATH` env var (`render.yaml` sets `/api-proxy/admin/auth`). Requires backend redeploy to take effect.
- **Auth endpoints lacked origin checks:** `requireAllowedOrigin` now covers login/refresh/logout (cross-site refresh rotation / login CSRF hardening).
- **Production env validation gap:** `JWT_*_SECRET` now required when `NODE_ENV=production`.
- **`render.yaml` plan contradiction:** `plan: starter` (paid) contradicted documented free tier — set to `free`; `NODE_VERSION=22` pinned.
- **Missing sitemap/robots:** added `app/sitemap.ts` + `app/robots.ts`.

## Results summary

| Area | Result | Notes |
| --- | --- | --- |
| Security | Pass with accepted risks | See `docs/SECURITY.md`. No critical/high issues. 18 moderate dev-only npm advisories (Jest toolchain) accepted and documented. |
| Tests | Pass | Backend: 7 suites / 46 tests. Frontend: 2 suites / 4 tests + lint/typecheck/build. All executed against real code paths (auth flows, CRUD, public API contracts), not just written. |
| Accessibility | Pass (minor notes) | Skip link, semantic landmarks, form labels, `aria` on interactive controls, focus styles. Gallery `alt` text is editor-supplied and may be empty for decorative images — acceptable, flagged. |
| Responsive | Pass | Fluid layouts, `sm:` breakpoints throughout public and admin surfaces; verified via build + manual review. |
| Performance | Pass | `"use cache"` + 1m `cacheLife` on public fetchers; `/` and `/projects` prerender static; detail page PPR; lazy Three.js hero; cursor pagination (24/page); featured endpoint avoids full-collection fetch; 8s/15s timeouts + single retry; connection indicator without polling. |
| Secrets hygiene | Pass | `.env` never committed (verified via `git log`/`git ls-files`); env validation enforces minimum secret lengths. |

## Issues found and fixed during audit

- `LoginForm` called `router.replace()` during render → moved to `useEffect` (was causing Next.js dev-overlay error). `e597f29`
- GSAP init raced React hydration on streamed pages → deferred to `window.load` + rAF. `f22d4d8`-era fix
- `state.pointer` never updated (canvas was `pointer-events-none`) → window-level `pointermove` tracking. `5d16d56`
- `THREE.Clock` deprecation → manual delta accumulation. Same commit.

## Outstanding / deferred

- Cursor pagination untested at scale (>24 projects needed to exercise load-more end-to-end; currently 1 published project).
- Refresh-cookie fix committed but not yet deployed — admin sessions >15 min will still break until the backend redeploys.
- Real Atlas auth/session persistence verified live; load/soak testing not performed.
- Cloudinary media upload pipeline not implemented; gallery uses external URLs.
- 18 dev-only dependency advisories — see `docs/SECURITY.md`.
- Password/secret rotation for Atlas user, JWT secrets, and admin account still pending (pre-production checklist).
- Atlas network access uses `0.0.0.0/0` for Render's dynamic IPs — tighten if the host changes.

## Sign-off

Audit complete. Application is deployed and verified end to end in production; remaining items are credential rotation, the pending backend redeploy for the cookie-path fix, and deferred Cloudinary uploads.
