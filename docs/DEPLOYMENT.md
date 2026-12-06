# Deployment Guide — Project Universe

Target architecture: **Vercel** (Next.js frontend) + **Render** (Express API) + **MongoDB Atlas** (database) + optional **Cloudinary** (media).

**Current state (2026-12-03): deployed and verified.** Frontend: `https://shanubuildfolio.vercel.app` · Backend: `https://shanubuildfolio.onrender.com` · Database: MongoDB Atlas. End-to-end verification results are recorded in `docs/IMPLEMENTATION_LOG.md` (Phase 9 entry).

```
Browser ──► Vercel (frontend, NEXT_PUBLIC_API_URL) ──► Render API ──► Atlas
                │   (/api-proxy/* rewrite → first-party cookies)   │
                └── /console admin (cookie auth, credentials: include)
```

> The admin UI never calls the API cross-origin: `frontend/next.config.ts` rewrites `/api-proxy/:path*` → `${NEXT_PUBLIC_API_URL}/api/:path*`, so auth cookies are first-party on the Vercel domain. Because of this, `AUTH_REFRESH_COOKIE_PATH` on the backend must be `/api-proxy/admin/auth` (already set in `render.yaml`).

## 0. Pre-deploy / pre-hardening checklist

- [ ] Rotate the Atlas DB user password (it was shared in dev chat).
- [ ] Rotate `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` on Render (invalidates all sessions — users re-login).
- [ ] Change the admin password after login (no UI yet — update the hash in Atlas or re-seed).
- [ ] Generate fresh production secrets if any dev value was reused (do NOT reuse dev values):
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # run twice
  ```
- [x] Merge deployment branch (`main`) — Vercel/Render auto-deploy from it.
- [x] Redeploy backend to pick up the Phase 9 cookie-path fix — **verified live 2026-12-04**: `pu_rt` is issued with `Path=/api-proxy/admin/auth`, sessions survive the 15-min access-token expiry via proxied refresh, and refresh-token reuse is rejected.
- [x] Redeploy backend to pick up the Phase 10 hardening (`SameSite=Lax` cookies + `trust proxy` + 500 error logging) — Render auto-deployed the PR #4 merge; **verified live 2026-12-04**: both auth cookies now `SameSite=Lax` and admin CRUD works post-deploy.

## 1. MongoDB Atlas

1. Atlas → your cluster → **Network Access** → `0.0.0.0/0` is currently required because Render uses dynamic outbound IPs. Tighten later (e.g., fixed-IP proxy) if exposure becomes a concern.
2. **Database Access** → confirm the app DB user exists; recommended: create a dedicated production user with read/write on the app database only (no `atlasAdmin`). Rotate its password (see §0).
3. Connection string: `mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/projectuniverse?retryWrites=true&w=majority` — set as `MONGODB_URI` on Render. Never commit it.
4. Indexes are created automatically at backend boot (`ensureIndexes`); no manual index setup needed. The session TTL index (`auth_sessions.expiresAt`) is included.

## 2. Backend on Render

1. Render Dashboard → **New → Blueprint** → connect the repo. The committed `backend/render.yaml` configures the service automatically (Node runtime, `npm ci && npm run build`, `node dist/main.js`, health check `/api/health`).
2. Fill in the `sync: false` env vars when prompted:

   | Variable | Value |
   | --- | --- |
   | `MONGODB_URI` | Atlas connection string (step 1) |
   | `FRONTEND_URL` | `https://<your-app>.vercel.app` (exact origin — drives CORS + cookie `SameSite`) |
   | `AUTH_REFRESH_COOKIE_PATH` | `/api-proxy/admin/auth` (set automatically by `render.yaml`; required because the frontend proxies the API) |
   | `ALLOWED_ORIGINS` | optional, comma-separated extra origins (e.g. `http://localhost:3000`) merged with `FRONTEND_URL` for CORS + admin origin checks — needed only if a locally-run frontend should talk to this deployed API |
   | `JWT_ACCESS_SECRET` | fresh random ≥32 chars (required in production — env validation enforces) |
   | `JWT_REFRESH_SECRET` | fresh random ≥32 chars (different value) |
   | `ADMIN_EMAIL` | admin login email |
   | `ADMIN_INITIAL_PASSWORD` | strong password ≥12 chars — seeds admin on first boot only; remove after first login |
   | `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | required for media uploads — see step 4 |
   | `NODE_VERSION` | `22` (set by `render.yaml`) |

3. Deploy. Verify: `https://<api>.onrender.com/api/health` → `{"status":"ok",...}` and `/api/public/projects` returns JSON.

> `render.yaml` uses `plan: free` — the service sleeps after ~15 min idle (cold start ~30–60s observed). The frontend's 8s timeout + retry and `"use cache"` absorb this; upgrade to `starter` in the Render dashboard for production traffic.
>
> **Build memory (2026-12-06):** the free tier caps Node's default heap at ~256MB, which `tsc` exceeded after Phase 14–15 (~330MB peak). `buildCommand` now runs with `NODE_OPTIONS=--max-old-space-size=384`, and `npm run build` uses `backend/tsconfig.build.json` (`"types": ["node"]` only — drops ~230 unused ambient type packages, cutting peak to ~300MB). If the build is ever OOM-killed by the container rather than V8, upgrade the plan or disable `sourceMap` in `tsconfig.build.json`. `npm run typecheck`/tests still use the full `tsconfig.json`.

## 3. Frontend on Vercel

1. Vercel → **Add New → Project** → import repo. Framework auto-detected (Next.js). **Root directory: `frontend`**.
2. Environment variables (Production):

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `https://<api>.onrender.com` (no trailing slash) |
   | `NEXT_PUBLIC_SITE_URL` | `https://<your-app>.vercel.app` (used by `sitemap.xml`/`robots.txt`) |

3. Deploy. Verify:
   - `/` and `/projects` render real project data
   - `/projects/<slug>` detail pages render sections + Q&A
   - `/sitemap.xml` and `/robots.txt` return valid output
   - `/console/login` signs in (cookies are first-party via `/api-proxy`; `SameSite=Lax; Secure` set in prod — admin traffic is same-origin through the proxy, so `Lax` suffices and adds CSRF defense-in-depth)

> If login fails with cookie errors, confirm `FRONTEND_URL` on Render exactly matches the Vercel origin (scheme + host, no trailing slash).

### Running the frontend locally

- Default: `frontend/.env` → `NEXT_PUBLIC_API_URL=http://localhost:4000` and run the backend locally (`backend/`, needs `MONGODB_URI` etc.). Restart `next dev` after changing the value — rewrites and fetchers read it at startup.
- Against the deployed API: set `NEXT_PUBLIC_API_URL=https://shanubuildfolio.onrender.com` **and** add `ALLOWED_ORIGINS=http://localhost:3000` on Render (env change triggers a redeploy), otherwise the browser gets CORS/403 `FORBIDDEN_ORIGIN` errors because the proxy forwards the `localhost` Origin header.

## 4. Cloudinary (media uploads — Phase 11)

The admin project editor uploads gallery images directly from the browser to Cloudinary using signed parameters issued by `POST /api/admin/uploads/signature`. The API secret never leaves the backend; binaries never pass through Render. Full details: `docs/CLOUDINARY.md`.

Setup (one-time, manual):

1. cloudinary.com → sign up → create a product environment (free tier is sufficient).
2. Dashboard → **Settings → API Keys** (or the environment's "Access keys" card): copy `CLOUD_NAME`, `API_KEY`, `API_SECRET`.
3. On Render → service `project-universe-api` → **Environment**: set
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   (`render.yaml` already declares all three as `sync: false`.) Redeploy/restart to pick them up.
4. Optional hardening in the Cloudinary dashboard: Settings → Upload → restrict allowed formats to `jpg jpeg png webp gif avif` (defense-in-depth; the signed `allowed_formats` param already enforces this per-upload).
5. Verify: admin → project editor → gallery section → upload an image → confirm it appears in the Cloudinary Media Library under `pu/` and renders on the public page after save+publish.

Until the vars are set, upload endpoints return `503 MEDIA_NOT_CONFIGURED`; external-URL galleries continue to work. Do **not** create or use an unsigned upload preset — uploads are signature-only by design.

## 5. Production verification

Executed 2026-12-03 against the live deployment — see `docs/IMPLEMENTATION_LOG.md` Phase 9 entry for full results.

- [x] `GET /api/health` → ok; `/console` diagnostics shows `database: connected`, `environment: production`
- [x] Public pages load project data; `Cache-Control` headers present (`max-age=30, stale-while-revalidate=120` on public GETs, `no-store` on admin)
- [x] Security headers present (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`)
- [x] Admin login → create/edit/publish/unpublish/delete project verified; public site reflects within the ~1 min cache window
- [x] Visibility `private` hides a published project publicly (404); restoring `public` re-exposes it
- [x] Theme studio: create → publish → activate → `/api/public/themes/active` switches; restore + delete verified
- [x] Question template + project answer create/read/delete verified
- [x] Logout revokes the refresh session server-side (verified 401 after logout)
- [x] `robots.txt`/`sitemap.xml` generated; admin pages send `noindex`
- [x] Post-redeploy check: admin session survives past 15 min — **verified 2026-12-04** (expired access token → proxied refresh → session restored)
- [x] Refresh-token rotation + reuse rejection, logout revocation, login rate limit (429), and foreign-origin rejection (403) — all verified live 2026-12-04
- [x] Re-verify login/session after the Phase 10 backend redeploy — **verified 2026-12-04**: `SameSite=Lax` confirmed on `pu_at`/`pu_rt`; admin login + project CRUD exercised successfully post-deploy.
- [x] Cursor pagination at scale — **verified 2026-12-04** with 26 temporary published fixtures (28 total, 3 pages, no dupes/missing; fixtures deleted after).
- [x] Lighthouse sanity pass on production — run 2026-12-04 (lab): Performance 52 / A11y 96 / BP 100 / SEO 100; LCP 4.2s and TBT 4.27s recorded as optimization candidates in `IMPLEMENTATION_LOG.md`.

## 6. Rollback procedures

**Frontend (Vercel):** Deployments tab → previous deployment → **Promote to Production**. Instant.

**Backend (Render):** Deploys tab → previous deploy → **Rollback** (or redeploy an older commit). Render keeps the prior build; rollback is near-instant.

**Database:** Atlas → Backup (continuous snapshots on M10+; on free/shared tiers take manual `mongodump` before risky migrations). No schema migrations exist yet — collections are created lazily with indexes at boot.

**Bad deploy recipe:** promote/rollback frontend + backend independently — they are decoupled; the API is backward-compatible within a release, so rollback order rarely matters. If a deploy corrupts data, restore the Atlas snapshot, then redeploy the matching backend commit.

## 7. Ongoing ops

- Rotate `JWT_*` secrets → all sessions invalidate (users re-login). Do it rarely.
- Rotate `ADMIN_INITIAL_PASSWORD` is only used at seed time; change the stored hash via a new seed or manual update.
- Monitor Render logs for `MongoServerSelectionError` (Atlas IP/NAT issues) and `ECONNREFUSED` (sleep/wake on free tier).
- Cost note: Render free tier + Vercel hobby + Atlas M0 = $0 to start.
