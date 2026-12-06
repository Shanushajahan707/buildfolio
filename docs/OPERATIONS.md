# Operations — Project Universe

Production: frontend `https://shanubuildfolio.vercel.app` (Vercel) · backend `https://shanubuildfolio.onrender.com` (Render) · data on MongoDB Atlas.

## Health & diagnostics

- **Liveness:** `GET https://shanubuildfolio.onrender.com/api/health` → `{"status":"ok",...}`. Used by Render's health check (`render.yaml` → `healthCheckPath: /api/health`). Does not touch the database by design.
- **Admin diagnostics:** `GET /api/admin/diagnostics` (admin session required) returns `status`, `environment`, `uptimeSeconds`, `database: connected|unavailable`, and content metrics (projects/themes/templates/admin counts). Available in the admin dashboard.
- **Public connection indicator:** the site footer pings `/api-proxy/health` on load and on `online` events. While disconnected it retries every 10 seconds; failures stay in a quiet reconnecting state for up to 2 minutes, then show an unavailable message with a manual retry button.

## Logging

- Backend logs to stdout (`console.log`/`console.error`) — view in Render dashboard → service → **Logs**. Key patterns:
  - `MongoServerSelectionError` / `DATABASE_UNAVAILABLE` → Atlas connectivity or IP allowlist issue.
  - `ECONNREFUSED` / timeouts → expected during free-tier sleep; resolves after cold start (~30–60s).
  - `Failed to start` → env validation failure; check `Invalid environment configuration` message (names vars, never values).
  - `Unhandled request error:` → unexpected 500 (non-`AppError`); Phase 10 added logging for these — investigate stack + route.
  - `trust proxy` is enabled (`app.set('trust proxy', 1)`) so `req.ip` reflects the real client behind Render's proxy — rate-limit buckets key correctly. Do not raise the hop count.
- Frontend: Vercel dashboard → deployment → runtime logs. Server fetch failures degrade to empty/error states by design (fixture fallback removed 2026-12-06 — public pages never serve fake project data).

## Cold starts (Render free tier)

- Service sleeps after ~15 min idle; first request takes ~30–60s.
- Mitigations in place: frontend `apiGet` 8s timeout + one retry, `"use cache"` + `cacheLife` serve last-good content, public `Cache-Control: max-age=30, stale-while-revalidate=120`.
- Upgrade path: Render dashboard → service → change plan to `starter` (no redeploy needed).

## Cache behavior

| Surface | Policy |
| --- | --- |
| Public API GETs | `public, max-age=30, stale-while-revalidate=120` |
| Admin API | `no-store` (set before auth guards — even errors are uncacheable) |
| Frontend public pages | `"use cache"` + `cacheLife` (prod: stale 300s / revalidate 60s / expire 1h) |
| `sitemap.xml` | 5 min revalidate |

Content changes (publish/unpublish/theme activate) propagate publicly within ~1 minute. There is no on-demand `revalidateTag` invalidation yet — acceptable at current scale.

## Secret rotation

| Secret | Where | Effect of rotation |
| --- | --- | --- |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Render env | All sessions invalidated; admin re-logs in |
| `MONGODB_URI` | Render env | Requires Atlas user/password rotation first |
| `ADMIN_INITIAL_PASSWORD` | Render env | Only used at first seed; change stored hash via Atlas or re-seed |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_SITE_URL` | Vercel env | Requires frontend redeploy (baked at build time) |

After rotating JWT secrets, verify: login → dashboard loads → publish/unpublish a project.

## Performance baseline (measured 2026-12-04, production)

Warm API timings: `/api/public/projects?limit=24` ~0.96s · `/featured` ~0.36s · project detail ~1.6s · facets ~1.2s. Frontend `/` ~0.46–0.95s (prerendered). Cursor pagination verified at 28 projects / 3 pages — no dupes or gaps.

Lighthouse (lab, throttled, headless Chrome): Performance 52 · Accessibility 96 · Best Practices 100 · SEO 100. FCP 1.3s · LCP 4.2s · TBT 4,270ms · CLS 0. Dominant cost is JS main-thread work (Three.js hero + GSAP, ~5.9s bootup, ~134KiB unused JS). If real-user CWV regress, candidates in order: defer/slim the Three.js hero chunk, split GSAP from critical path, fix the single color-contrast finding. Do not optimize without fresh measurements.

## Rollback

- **Frontend:** Vercel → Deployments → previous deployment → **Promote to Production**.
- **Backend:** Render → deploy history → rollback to previous deploy.
- **Database:** no schema migrations exist; collections/indexes are created lazily at boot. For data issues, restore an Atlas snapshot, then redeploy the matching backend commit.
- Frontend and backend are decoupled — rollback order rarely matters.

## Deployment checklist (manual items)

See `docs/DEPLOYMENT.md` §0 for the full list. Short version:

1. Rotate Atlas DB password + create/confirm dedicated DB user.
2. Rotate JWT secrets on Render; redeploy backend.
3. Change admin password after next login.
4. Confirm `AUTH_REFRESH_COOKIE_PATH=/api-proxy/admin/auth` is set on Render (in `render.yaml`).
5. Run the post-deploy verification in `docs/DEPLOYMENT.md` §5.
