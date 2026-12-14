# Performance, Reliability & Experience — Phase 28

Date: 2026-12-13 · Branch: `feature/phase-28-performance-optimization` · Base: `main` @ `c495fc6` (Phase 27 merged)

This document is the Phase 28 audit report, baseline record, budget definition,
and completion report. Laboratory (Lighthouse) and field (RUM) measurements are
distinguished throughout.

---

## 1. Initial audit findings

### Frontend (Next.js 16.4.6, React 19.3, Turbopack)

- `cacheComponents: true` + `partialPrefetching: true` already enabled
  (`next.config.ts`). Public data fetchers use `"use cache"` + `cacheLife`
  (`lib/public-api.ts`, `lib/ecosystem-api.ts`) with prod/dev profiles.
- Server/client boundaries are deliberate: pages are async Server Components
  behind per-section `<Suspense>` fallbacks; interactive explorers are client
  islands (`ExploreBrowser`, `EcosystemExplorer`, compare, search).
- Navigation already uses the native History API inside explorers (Phase 13
  fix) — no RSC refetch or Suspense flash on filter changes; back/forward
  preserved.
- Heavy client chunks are already code-split: `UniverseScene` (three.js +
  R3F) and `SmoothScroll` (gsap + lenis) load via `next/dynamic` `ssr:false`.
  **However both start downloading/executing immediately on page load** —
  this is the dominant TBT contributor (see baseline).
- `Reveal` dynamically imports `gsap`/`ScrollTrigger` inside `useEffect` on
  mount for every instance — gsap enters the critical path on any page with
  reveal animations, regardless of viewport position.
- Images: Cloudinary URLs already carry `f_auto,q_auto,w_1600` transforms
  (`lib/media.ts buildOptimizedMediaUrl`). All `<img>` usages (22 sites);
  `next/image` is not used anywhere. Most lazy images already set
  `loading="lazy"`; a few gallery figures lack `loading`/`decoding`.
- No `error.tsx` / `not-found.tsx` / `global-error.tsx` boundaries exist.
- Analytics pipeline exists (`lib/analytics`, batched, `sendBeacon`,
  consent-gated). No Web Vitals reporting.
- API client fetches already have 8s `AbortSignal.timeout` and `/api-proxy`
  rewrites to the backend.

### Backend (Express 5, MongoDB driver 7, Clean Architecture)

- Lazy repository providers (`providers/index.ts`) — DB connects on first use.
- Indexes are comprehensive (`ensureIndexes` in `database.provider.ts`),
  including TTL indexes for sessions/events/checks and compound public-listing
  indexes. Explore uses keyset pagination + projections.
- Rate limiting exists on mutating/expensive endpoints only (in-memory,
  per-IP). Public GETs are uncached at the route layer except
  `Cache-Control: public, max-age=30, stale-while-revalidate=120`.
- Only the ecosystem usecase has an in-memory TTL cache (60s/50 entries).
  `getRelatedProjects` re-fetches `listPublishedForScoring()` (all published
  projects) per request; `getDiscoveryFacets` re-runs aggregations per request;
  `getProjectComparison` fetches `listAllPublic()` for tours, playgrounds and
  learning paths on every request; `suggestPublished` regex-scans per request.
- `getPublicProjectBySlug` awaits answers/templates then theme lookups
  sequentially — the theme chain is independent of answers and can run in
  parallel.
- No response compression middleware (Render does not gzip; payloads are
  JSON).
- `/api/health` is liveness-only (no DB check). No readiness endpoint.
- No request IDs, no structured request logging, no `unhandledRejection` /
  `uncaughtException` handlers, no explicit server timeouts.
- Admin mutations do not invalidate the ecosystem cache — bounded by its 60s
  TTL (accepted staleness bound).

### Infrastructure

- Render: `render.yaml` web service, free plan, `NODE_OPTIONS
  --max-old-space-size=384`, transpile-only build (`scripts/build.mjs`,
  verified low-memory strategy — preserved), `healthCheckPath: /api/health`.
- Frontend: Vercel (no `vercel.json`; defaults). `/api-proxy` rewrite to
  `NEXT_PUBLIC_API_URL`.
- MongoDB Atlas, Cloudinary — configured via env; no changes required.
- Backend `.env.example` documents all variables; secrets never committed.

## 2. Baseline measurements

### Laboratory — production Lighthouse (2026-12-04, mobile throttling,
`https://shanubuildfolio.vercel.app/`, Lighthouse 12.8.2)

Source: `../lighthouse-home.json` (saved report, pre-Phase-28).

| Metric | Value | Budget target |
| --- | --- | --- |
| Performance score | 0.52 | — |
| LCP | 4.2 s | ≤ 2.5 s |
| FCP | 1.3 s | — |
| TBT | 4,270 ms | ≤ 200 ms |
| CLS | 0 | ≤ 0.1 |
| Speed Index | 5.2 s | — |
| TTFB (document) | 220 ms | — |
| Accessibility | 0.96 | — |
| Best Practices | 1.0 | — |
| SEO | 1.0 | — |

INP is not measurable in Lighthouse navigation mode; it will be captured via
field RUM once `web_vital` reporting ships.

### Backend timings (Phase 10 live pass, 2026-12-04)

Public API warm timings were 0.36–1.6 s end-to-end through Vercel → Render →
Atlas (includes two network hops and cold-ish free-tier latency). No per-query
`explain` data was captured; indexes were verified by design review and the
Phase 10 pagination test at 28 projects.

### Baseline summary

- **Dominant bottleneck: TBT 4.27 s** — three.js/R3F (`UniverseScene`) and
  gsap/lenis (`SmoothScroll`) chunks execute during initial load on the
  homepage (and gsap via `Reveal` on every animated page), all under
  mobile-class CPU throttling.
- LCP 4.2 s is downstream of the same main-thread contention plus the
  full-viewport hero canvas.
- Backend payloads are uncompressed; several public GET endpoints repeat
  identical aggregations/scans per request.

## 3. Budgets (targets, not claims)

| Metric | Target | Measurement |
| --- | --- | --- |
| LCP | ≤ 2.5 s | Lighthouse mobile (lab) |
| INP | ≤ 200 ms | Field RUM (`web_vital` events) |
| CLS | ≤ 0.1 | Lighthouse + RUM |
| TBT | ≤ 200 ms | Lighthouse mobile (lab) |
| Initial JS (public routes) | document + ≤ ~250 KB gz critical path; heavy visuals deferred past first interaction window | `next build` output |
| Public API p95 | ≤ 800 ms warm for list/explore endpoints; ≤ 300 ms for cached facet/related endpoints | server timing logs |

Lab numbers are directional only; field data decides real-user experience.

## 4. Changes implemented

### Frontend

- **Deferred heavy effect chunks** — new `components/animations/DeferredMount.tsx`
  mounts children only after `window.load` + `requestIdleCallback` (2s
  `setTimeout` fallback). `HeroBackground` now mounts the 904 KB three.js/R3F
  `UniverseScene` chunk through it; `PublicEffects` does the same for the
  gsap+lenis `SmoothScroll` chunk on every public page. Verified in the
  production build: the three.js chunk is absent from the `/` client
  manifest and only loads post-idle.
- **Effect skip rules** — `shouldSkipHeavyEffects()` skips the WebGL scene
  and smooth-scroll engine entirely for `prefers-reduced-motion`,
  `navigator.connection.saveData`, and `slow-2g`/`2g` clients; they keep the
  static CSS gradient/scroll fallback.
- **Reveal defers gsap** — `Reveal` now waits for an
  `IntersectionObserver` (300px root margin) before importing
  `gsap`/`ScrollTrigger`, instead of importing on mount for every instance.
- **Error boundaries** — added `app/(public)/error.tsx`,
  `app/(admin)/error.tsx` (Next 16 `retry` prop), `app/global-error.tsx`,
  and `app/not-found.tsx`.
- **Web Vitals RUM** — new `components/analytics/WebVitals.tsx` reports
  LCP/INP/CLS/FCP via the existing batched, consent-gated analytics pipeline
  as `web_vital` events (`metric`, `value`, `rating` metadata; event type +
  keys whitelisted on both ends).
- **Images** — added `decoding="async"` to all lazy `<img>` usages; added
  missing `loading="lazy"` to gallery/diagram/card/cover images; the
  playground cover image (above-the-fold LCP candidate) gets
  `loading="eager" fetchPriority="high"`. Cloudinary `f_auto,q_auto,w_1600`
  transforms unchanged; added `preconnect` to `res.cloudinary.com` in the
  root layout.

### Backend

- **Compression** — `compression` middleware mounted in `app.ts`; verified
  live (`Content-Encoding: gzip` on the ecosystem graph payload).
- **Health split** — `/api/health` remains the liveness probe (Render
  `healthCheckPath` unchanged); new `/api/health/ready` pings MongoDB
  (`db.command({ping:1})`) and returns 503 when the DB is unreachable.
- **Request observability** — `request-log.middleware.ts` assigns or
  propagates a sanitized `X-Request-Id`, emits one structured JSON
  `http_request` log line per request (method, path without query, status,
  duration), and the error handler now logs structured errors with the
  request ID. No bodies, headers, or secrets are logged.
- **Process resilience** — `unhandledRejection` logged (non-fatal),
  `uncaughtException` logged then exit; graceful shutdown now force-exits
  after 10s, calls `server.closeIdleConnections()`, and logs structured
  shutdown events.
- **Public read caches** — new bounded TTL cache util
  (`utils/ttl-cache.ts`, lazy expiry + oldest-key eviction). Applied to:
  discovery facets (60s), related projects per slug+limit (60s/200),
  project-detail resource lists inside comparison (60s), search suggestions
  per normalized query (30s/200). The ecosystem cache is unchanged. All
  staleness is TTL-bounded and consistent with the existing 30s public
  `Cache-Control` window; admin mutations propagate within ≤60s.
- **Project detail parallelized** — answers/templates and the theme
  fallback chain now resolve concurrently (was 3 sequential round trips).

### Infrastructure

- No deployment config changes. `render.yaml` low-memory transpile build
  preserved; health check path still `/api/health` (liveness).
- New runtime deps: backend `compression@1.8.2` (+types), frontend
  `web-vitals@6.2.3` — both mature releases, no other additions.

## 5. Before / after comparison

| Metric | Before (2026-12-04 prod lab) | After (local lab, `next start`) | Notes |
| --- | --- | --- | --- |
| TBT | 4,270 ms | 1,940 ms | −54%; three.js/gsap/lenis deferred past idle |
| LCP | 4.2 s | 5.1–5.2 s | Inconclusive locally — see below |
| FCP | 1.3 s | 0.8–1.0 s | improved |
| CLS | 0 | 0 | unchanged |
| Speed Index | 5.2 s | 2.8 s (warm run) | first run polluted by cold server |
| TTFB | 220 ms | 10 ms warm / 5.5 s cold | localhost, not comparable to edge |
| Initial JS | three.js chunk in initial load | 904 KB three.js chunk fully deferred (verified absent from `/` client manifest) | structural win |

**LCP caveat:** local lab numbers are polluted by the dev machine (shared
CPU, localhost, no CDN). The deferred-scene change removes main-thread work
from the critical path, but the hero `<Reveal>` still gates the H1 on the
(gsap) animation chunk — same as before. A production Lighthouse + field
RUM pass after deploy is required before claiming budget compliance; the
`web_vital` events added here are the instrumentation for that.

**Backend (local, warm):** `/projects/filters` ~5 ms (cache), `/ecosystem/graph`
~3 ms (cache), `/projects/suggest` ~45 ms, `/projects/compare` ~170 ms,
`/projects/explore` ~800 ms (uncached by design — query space too large;
Next.js `use cache` covers repeated identical queries server-side).

## 6. Remaining bottlenecks & recommendations

- Relevance search remains regex-weight based; a MongoDB text index or
  dedicated search would be the next step if the corpus grows.
- `/projects/explore` is uncached at the API layer (high-cardinality query
  space); it relies on indexed queries + Next.js server caching. If explore
  latency becomes a problem, a small LRU keyed on normalized query+sort is
  the next step.
- In-memory caches are per-instance; multi-instance deployments would need a
  shared cache (Redis) — not justified at current scale.
- `next/image` is unused; images rely on Cloudinary `f_auto,q_auto`
  transforms plus a `preconnect`. Migrating to `next/image` with Cloudinary
  remote patterns is a future option if art direction requires
  per-breakpoint sizes.
- No client-side error *reporting* service — `error.tsx` boundaries log to
  console only; wire into the analytics pipeline or an external service if
  needed later.
- Server-level `requestTimeout`/`headersTimeout` left at Node defaults
  (300s/60s) — API handlers are short DB operations; revisit if long-running
  endpoints are added.
