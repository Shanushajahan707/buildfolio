# Deployment Guide — Project Universe

Target architecture: **Vercel** (Next.js frontend) + **Render** (Express API) + **MongoDB Atlas** (database) + optional **Cloudinary** (media).

```
Browser ──► Vercel (frontend, NEXT_PUBLIC_API_URL) ──► Render API ──► Atlas
                │                                          │
                └── /console admin (cookie auth, credentials: include)
```

## 0. Pre-deploy checklist

- [ ] Rotate the Atlas DB user password (it was shared in dev chat).
- [ ] Change the admin password after first production login (no UI yet — update via Atlas or re-seed).
- [ ] Generate fresh production secrets (do NOT reuse dev values):
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # run twice
  ```
- [ ] Merge `feature/project-universe-initial-development` to your deploy branch.

## 1. MongoDB Atlas

1. Atlas → your cluster → **Network Access** → add `0.0.0.0/0` (Render uses dynamic outbound IPs; tighten later if you move to a fixed-IP host).
2. **Database Access** → confirm the app DB user exists; use a dedicated production user if you rotate credentials.
3. Connection string: `mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/projectuniverse?retryWrites=true&w=majority`

## 2. Backend on Render

1. Render Dashboard → **New → Blueprint** → connect the repo. The committed `backend/render.yaml` configures the service automatically (Node runtime, `npm ci && npm run build`, `node dist/main.js`, health check `/api/health`).
2. Fill in the `sync: false` env vars when prompted:

   | Variable | Value |
   | --- | --- |
   | `MONGODB_URI` | Atlas connection string (step 1) |
   | `FRONTEND_URL` | `https://<your-app>.vercel.app` (exact origin — drives CORS + cookie `SameSite`) |
   | `JWT_ACCESS_SECRET` | fresh random ≥32 chars |
   | `JWT_REFRESH_SECRET` | fresh random ≥32 chars (different value) |
   | `ADMIN_EMAIL` | admin login email |
   | `ADMIN_INITIAL_PASSWORD` | strong password ≥12 chars — seeds admin on first boot only |
   | `CLOUDINARY_*` | optional, see step 4 |

3. Deploy. Verify: `https://<api>.onrender.com/api/health` → `{"status":"ok",...}` and `/api/public/projects` returns JSON.

> Free Render tier sleeps after ~15 min idle (cold start ~30–60s). The frontend's 8s timeout + retry and `"use cache"` absorb this; use `plan: starter` for production.

## 3. Frontend on Vercel

1. Vercel → **Add New → Project** → import repo. Framework auto-detected (Next.js). **Root directory: `frontend`**.
2. Environment variables (Production):

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `https://<api>.onrender.com` (no trailing slash) |

3. Deploy. Verify:
   - `/` and `/projects` render real project data
   - `/projects/<slug>` detail pages render sections + Q&A
   - `/console/login` signs in (cookies are cross-site: `SameSite=None; Secure` in prod — requires HTTPS on both ends, which Vercel/Render provide)

> If login fails with cookie errors, confirm `FRONTEND_URL` on Render exactly matches the Vercel origin (scheme + host, no trailing slash).

## 4. Cloudinary (optional — media uploads)

Media upload UI is not yet implemented; gallery sections accept external URLs today. When uploads ship:

1. cloudinary.com → create product environment → copy `CLOUD_NAME`, `API_KEY`, `API_SECRET`.
2. Set the three `CLOUDINARY_*` vars on Render.
3. Restrict the upload preset to images only.

## 5. Production verification

- [ ] `GET /api/health` → ok; diagnostics (`/console` → dashboard) shows `database: connected`, `environment: production`
- [ ] Public pages load project data; `Cache-Control` headers present (`max-age=30, stale-while-revalidate=120` on public GETs, `no-store` on admin)
- [ ] Security headers present (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`)
- [ ] Admin login → publish/unpublish a project → public site reflects within ~1 min (cache window)
- [ ] Theme studio: activate a theme → public palette updates within ~1 min
- [ ] Lighthouse sanity: no console errors, hero lazy-loads, images have alt text
- [ ] `robots`/metadata correct; admin pages send `noindex` where intended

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
