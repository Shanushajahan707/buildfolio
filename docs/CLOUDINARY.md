# Cloudinary Media Uploads — Implementation

Status: **implemented** (Phase 11). Gallery sections in the admin project editor upload images directly to Cloudinary via signed uploads; the backend never proxies binary payloads and never exposes `CLOUDINARY_API_SECRET`.

## Architecture

```
Admin UI ──► POST /api/admin/uploads/signature  (admin auth + origin check + rate limit)
                │  returns { apiKey, cloudName, signature, timestamp, folder, publicId, allowedFormats }
                ▼
Browser ──► POST https://api.cloudinary.com/v1_1/<cloud>/image/upload  (direct signed upload, XHR progress)
                │  returns secure_url + public_id
                ▼
Admin UI ──► PATCH /api/admin/projects/:slug  (gallery item stores url + publicId + alt + caption)
                │
Backend ──► DELETE /api/admin/uploads  { publicId, projectSlug? }  (admin auth; destroys asset)
```

Direct-to-Cloudinary upload keeps binary data off Render (512 MB RAM free tier, request-size limits) and keeps bandwidth off the API.

## Backend

### `POST /api/admin/uploads/signature`

- Behind `requireAdmin` + `requireAllowedOrigin` (router-wide) and a dedicated rate limit (30/hour per admin).
- Body: `{ projectSlug?: string }` — optional, validated as a project slug.
- Folder: `pu/<projectSlug>` when a slug is supplied, otherwise `pu`. Public ID is a server-generated UUID — clients cannot choose IDs or folders.
- Signed parameters: `timestamp` (server-generated), `folder`, `public_id`, `allowed_formats` (`jpg,jpeg,png,webp,gif,avif`). Signature produced with the official SDK (`cloudinary.utils.api_sign_request`).
- Response: `{ upload: { apiKey, cloudName, signature, timestamp, folder, publicId, allowedFormats } }` — never the secret.
- Returns `503 MEDIA_NOT_CONFIGURED` when `CLOUDINARY_*` env vars are absent.

### `DELETE /api/admin/uploads`

- Body: `{ publicId: string, projectSlug?: string }`. The public ID travels in the validated request body rather than a route parameter because Cloudinary public IDs contain slashes.
- `publicId` must match `^pu/[A-Za-z0-9/_-]{1,190}$` — only the `pu/` namespace is deletable, so the endpoint cannot touch unrelated Cloudinary resources. `..` sequences are rejected.
- Reference check: `projects.listMediaReferences(publicId)` finds every project whose gallery references the asset. Deletion is blocked with `409 MEDIA_IN_USE` when the asset is referenced by a **published** project or by any project **other than** `projectSlug` (the project currently being edited). Passing `projectSlug` lets the editor delete an asset it is about to unreference on save.
- Destroy uses the authenticated Admin API (`uploader.destroy`, `resource_type: 'image'`, `invalidate: true`). `not found` results map to `404 MEDIA_NOT_FOUND`; provider failures map to `502 MEDIA_PROVIDER_ERROR` without leaking internals.
- Same rate limiter as signature (30/hour per admin).

### Validation

- Client and server both enforce: JPEG, PNG, WebP, GIF, AVIF; ≤ 5 MB.
- Server-side, `allowed_formats` is signed into every upload signature so Cloudinary itself rejects other formats; `resource_type` is fixed to `image` in the upload URL.
- Gallery schema accepts optional `publicId` (`pu/...` pattern) alongside `url`/`alt`/`caption`; plain external `https?` URLs remain valid for items without a `publicId`.

## Frontend

- `lib/media.ts` — file validation, optimized delivery URL builder (`f_auto,q_auto,w_1600` injected after `/upload/`), and the XHR uploader (progress events, abort/error handling).
- `components/admin/editor/media-gallery-editor.tsx` — reusable gallery editor with a **stage-then-upload** flow: picking/dropping files only creates local previews (object URLs, multi-file); each staged image has an explicit "Upload to Cloudinary" button (or "Upload all" for several), a discard button that never touches the network, per-file progress + cancel while uploading, and failed uploads stay staged for retry. Uploaded items show thumbnail, `publicId`, alt/caption inputs, reorder (up/down = array order is the ordering metadata), and delete with confirmation (calls the admin delete API for `publicId` items). "Add external image URL" covers non-Cloudinary images. The form submit is locked while anything is staged or in flight.
- `lib/admin/client.ts` — `getUploadSignature()` / `deleteMediaAsset()` through the existing `/api-proxy` admin client (cookie auth, 401 → refresh retry).
- `ProjectEditorForm` disables submit while an upload is in flight; `cleanSections` preserves `publicId`.

Stored gallery item shape:

```json
{ "url": "https://res.cloudinary.com/<cloud>/image/upload/f_auto,q_auto,w_1600/pu/<slug>/<uuid>.<ext>", "publicId": "pu/<slug>/<uuid>", "alt": "...", "caption": "..." }
```

Ordering is the array order within the section; no separate order field is stored.

## Security checklist

- [x] Signed uploads only — no unsigned upload preset exists or is referenced.
- [x] Timestamp + signature + `public_id` + `folder` server-generated.
- [x] MIME/format whitelist enforced client-side (UX) and via signed `allowed_formats` + `resource_type=image` at Cloudinary.
- [x] 5 MB cap enforced client-side; Cloudinary plan limits apply server-side (no byte-size upload param exists — documented limitation).
- [x] `CLOUDINARY_API_SECRET` only in Render env; signature endpoint returns `apiKey`/`cloudName` only (both are public-by-design values).
- [x] Public IDs namespaced `pu/`; delete endpoint validates the namespace and rejects traversal.
- [x] Reference checks before deletion (published projects and other projects block; the editing project may release its own references).
- [x] No secrets in `NEXT_PUBLIC_*`; nothing sensitive in logs (provider errors are mapped to generic codes).
- [x] Rate limits on both upload endpoints; admin auth + origin checks router-wide.

## Ops

- Cloudinary free tier (25 credits/mo) covers a portfolio's image volume.
- Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` on Render — see `docs/DEPLOYMENT.md` §4. Until set, upload endpoints return `503 MEDIA_NOT_CONFIGURED` and external-URL galleries keep working.
- Rotate `CLOUDINARY_API_SECRET` in the Cloudinary console → update Render env → redeploy. In-flight signed uploads issued before rotation fail signature validation (safe failure).
- Monitoring: watch Render logs for `MEDIA_PROVIDER_ERROR`/`MEDIA_NOT_CONFIGURED`; Cloudinary dashboard → Usage for storage/bandwidth.

## Testing status

- Backend: signature shape/secret exclusion, slug validation, unconfigured 503, namespace/traversal rejection, published/other-project `MEDIA_IN_USE`, editing-project allowance, `MEDIA_NOT_FOUND`, provider-error mapping, auth 401, origin 403, rate-limit 429 — covered in `src/admin-uploads.test.ts` (route tests use the real SDK signer locally; no live Cloudinary calls).
- Frontend: file validation, optimized URL builder, reorder, external-item delete, confirmed uploaded-asset delete, cancel path — covered in `__tests__/media.test.tsx`.
- **Not yet verified against a real Cloudinary account** — requires credentials in `.env`/Render and one manual upload before production sign-off.
