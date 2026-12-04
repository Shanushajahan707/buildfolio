# Cloudinary Media Uploads — Implementation Plan

Status: **planned, not implemented** (Phase 10). Gallery sections currently accept external `https?` image URLs validated by Zod. This document is the technical plan for adding secure uploads; do not start implementation without a dedicated phase.

## Goals

- Admin uploads images from the console; they are stored in Cloudinary and referenced by stable public URLs.
- No Cloudinary credentials or signing secrets ever reach the browser.
- Strict size/type limits; only images; no arbitrary file upload.
- Uploaded media is deletable and manageable per project gallery.

## Architecture

```
Admin UI ──► POST /api/admin/uploads/signature  (admin auth + origin check)
                │  returns { signature, timestamp, apiKey, cloudName, folder, publicId? }
                ▼
Browser ──► POST https://api.cloudinary.com/v1_1/<cloud>/image/upload  (direct upload, signed)
                │  returns secure_url + public_id
                ▼
Admin UI ──► PATCH /api/admin/projects/:slug  (gallery section stores secure_url + public_id)
                │
Backend ──► DELETE /api/admin/uploads/:publicId  (admin auth; destroys Cloudinary resource)
```

Direct-to-Cloudinary upload avoids proxying binary payloads through Render's free tier (512 MB RAM, request size limits) and keeps bandwidth off the API.

## Backend work

1. **Signature endpoint** `POST /api/admin/uploads/signature`
   - Behind `requireAdmin` + `requireAllowedOrigin` (already router-wide).
   - Rate-limited (reuse `createRateLimit`, e.g. 20/hour per admin).
   - Generates `timestamp`, random `public_id` (`pu/<project-slug>/<uuid>`), SHA-1 signature over sorted params + `CLOUDINARY_API_SECRET`.
   - Returns only `apiKey`, `cloudName`, `signature`, `timestamp`, `publicId`, `folder` — never the secret.
   - Env: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (schema entries already exist in `backend/src/config/env.ts` and `render.yaml`; make them **required in production** once uploads ship).

2. **Delete endpoint** `DELETE /api/admin/uploads/:publicId`
   - Validate `publicId` against a strict regex (`^[a-zA-Z0-9/_-]+$`, max length, must start with `pu/`).
   - Call Cloudinary Admin API `destroy` with API key + SHA signature; return 404-tolerant result.
   - Optional: only allow deletion when no published project references the `public_id` (store `publicId` alongside `url` in gallery items).

3. **Validation hardening**
   - Extend gallery URL validation to accept only `https://res.cloudinary.com/<cloudName>/...` for uploaded assets (keep allowing external `https?` URLs if desired, or migrate fully).
   - Reject `http:`, protocol-relative, and non-Cloudinary hosts for `source: "upload"` items.

## Frontend work

1. **Upload widget** in `ProjectEditorForm` gallery editor:
   - File input → client-side checks (type `image/jpeg|png|webp|gif|avif`, ≤ 5 MB) → fetch signature → `XMLHttpRequest`/`fetch` FormData POST to Cloudinary → on success append `{ url: secure_url, publicId, alt, caption }` to the gallery section.
   - Show upload progress; disable submit while uploading.
2. **Transformations**: request Cloudinary delivery URLs with `f_auto,q_auto,w_1600` (or `c_limit`) so the site never serves oversized originals. Store the *transformation* URL, keep `public_id` for deletion.
3. **Delete flow**: remove gallery item → call delete endpoint → remove from form state; warn that published projects referencing the asset will show a broken image if deletion is forced (prefer the "in-use" check server-side).

## Security checklist

- [ ] Signed uploads only — no unsigned upload preset reachable from the browser.
- [ ] Timestamp + signature + `public_id` server-generated (clients cannot choose arbitrary public IDs or folders).
- [ ] MIME whitelist enforced twice: client pre-check and Cloudinary upload `allowed_formats`/resource-type restriction.
- [ ] Max file size enforced client-side (UX) and via Cloudinary plan limits / eager validation.
- [ ] `CLOUDINARY_API_SECRET` only in Render env; rotation procedure documented.
- [ ] Public IDs namespaced (`pu/...`) so destroy endpoint cannot touch foreign Cloudinary resources.
- [ ] No secrets in URLs, logs, or client bundles (`NEXT_PUBLIC_*` must never carry the API secret).
- [ ] Rate limit signature + delete endpoints.

## Ops

- Cloudinary free tier (25 credits/mo) covers a portfolio's image volume.
- Set `CLOUDINARY_*` vars on Render only when the feature ships; env schema already tolerates them being absent.
- Monitoring: watch for `signature` 4xx in Render logs; Cloudinary dashboard → Usage for storage/bandwidth.

## Estimated scope

~1 backend controller + 2 routes + validators, ~1 frontend upload component + gallery editor integration, tests for signature/delete validation. One focused phase.
