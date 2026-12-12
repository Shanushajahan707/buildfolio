# Project Universe Implementation Plan

## Status legend

- `[ ]` Not started
- `[~]` In progress
- `[x]` Completed and verified

## Phase 0 — Workspace audit and architecture foundation

Goal: verify repository boundaries, define architecture, and prepare documentation before application code.

Tasks:

- [x] Inspect `F:\Portfolio` and identify existing folders.
- [x] Confirm `F:\Portfolio` is not a Git repository.
- [x] Confirm `F:\Portfolio\portfolio` is an independent Angular portfolio repository.
- [x] Confirm `project-universe` did not already exist.
- [x] Create `F:\Portfolio\project-universe` as a sibling directory.
- [x] Initialize an independent Git repository inside `project-universe`.
- [x] Create feature branch `feature/project-universe-initial-development`.
- [x] Create initial README, implementation plan, architecture document, implementation log, and root `.gitignore`.
- [x] Commit Phase 0 documentation.

Acceptance criteria:

- Portfolio files and Git history remain unchanged.
- Project Universe is not nested inside the portfolio repository.
- Parent workspace has no `.git` directory.
- The new repository has its own feature branch.

## Phase 1 — Project foundation

Goal: create runnable frontend and backend foundations with strict TypeScript, environment validation, linting, formatting, and tests.

Tasks:

- [x] Initialize Next.js App Router frontend with TypeScript and Tailwind CSS.
- [x] Initialize Express TypeScript backend.
- [x] Configure strict TypeScript and shared lint/format conventions.
- [x] Establish backend Clean Architecture directories.
- [x] Add environment validation for backend and frontend.
- [x] Add test runners and baseline tests.
- [x] Verify local startup commands for both apps.
- [x] Update README and implementation log.
- [x] Commit foundation work incrementally.

Dependencies:

- Node.js and npm versions confirmed.
- No MongoDB connection required for initial compile/startup verification, but runtime configuration must be explicit.

Acceptance criteria:

- `frontend` and `backend` can be installed independently.
- Backend validates required environment variables before accepting traffic.
- Frontend has a minimal shell that does not depend on the backend.
- Baseline lint/typecheck/test commands are documented and run.

## Phase 2 — Public experience

Goal: implement the immersive public landing and discovery experience.

Tasks:

- [x] Define the visual direction and theme token system.
- [x] Implement public layout, navigation, footer, and connection indicator shell.
- [x] Implement landing composition and introductory typography.
- [x] Add restrained Three.js/React Three Fiber scene with reduced-motion and mobile fallbacks.
- [x] Implement project discovery sections using editorial/asymmetric layouts.
- [x] Add loading, empty, error, retry, and unavailable states.
- [x] Verify responsive behavior and accessibility basics.

Dependencies:

- Phase 1 frontend foundation.
- Public API contract may initially use clearly isolated fixtures only for layout development; production data must come from the public API.

Acceptance criteria:

- Public pages render without backend availability for static shell content.
- Heavy 3D code is lazy-loaded.
- Animations respect `prefers-reduced-motion`.
- No admin route or private information appears publicly.

## Phase 3 — Backend and data model

Goal: implement Clean Architecture project, theme, question, and publishing APIs.

Tasks:

- [x] Define entities, DTOs, repositories, providers, use cases, controllers, routes, validators, and middlewares.
- [x] Implement MongoDB native driver providers and indexes.
- [x] Implement project CRUD internals and public read APIs.
- [x] Implement publish/unpublish/private visibility rules.
- [x] Implement featured/latest/category/technology endpoints.
- [x] Implement active theme and public theme endpoints.
- [x] Implement custom question templates and project answers.
- [x] Add unit, integration, validation, and security tests. (unit/validation suites pass; live Atlas integration verified manually during Phase 4/6 smoke tests — see `IMPLEMENTATION_LOG.md`)

Dependencies:

- MongoDB Atlas connection string for real integration verification.
- Phase 1 backend foundation.

Acceptance criteria:

- Public endpoints return explicit DTOs only.
- Private/unpublished projects are never exposed publicly.
- Business logic remains independent of Express and Mongoose.
- Validation rejects malformed input before persistence.

## Phase 4 — Authentication and admin

Goal: create the private admin control room and secure authentication.

Tasks:

- [x] Implement secure initial administrator setup/seed flow.
- [x] Implement Argon2id or bcrypt password hashing. (bcrypt, cost 12)
- [x] Implement login, logout, session validation, and session invalidation.
- [x] Use secure HTTP-only cookies with appropriate SameSite and production Secure settings.
- [x] Implement login rate limiting and CSRF protections where applicable.
- [x] Implement admin authorization middleware for all protected routes.
- [x] Build private admin dashboard shell at a non-obvious route. (`/console`)
- [x] Implement dashboard metrics and diagnostics.

Dependencies:

- Phase 3 project APIs or coordinated API contracts.
- Secure environment secrets for JWT/session/password configuration.

Acceptance criteria:

- No public signup exists.
- Login errors do not reveal whether an account exists.
- Anonymous users cannot access admin APIs.
- Sessions use HTTP-only cookies, not browser storage.
- Destructive/admin actions are authorized server-side.

## Phase 5 — Storytelling editor

Goal: implement flexible project content management and live preview.

Tasks:

- [x] Build organized project editor tabs/sections.
- [x] Implement common project fields and classification.
- [x] Implement optional reorderable story sections.
- [x] Implement supported structured section types safely.
- [x] Implement custom question management.
- [x] Implement media/gallery/link management.
- [x] Implement draft preview and unsaved-change warnings.
- [x] Implement publish/unpublish/archive/duplicate/reorder workflows.

Dependencies:

- Phase 4 admin authentication.
- Phase 3 project schema and APIs.

Acceptance criteria:

- New optional questions can be added without changing the core project schema.
- Arbitrary HTML/JavaScript from content cannot execute.
- Project pages render only enabled sections with published content.
- Admin actions provide clear validation and confirmation feedback.

## Phase 6 — Theme studio

Goal: implement dynamic theme management and project-specific appearance.

Tasks:

- [x] Implement theme schema, validation, and repositories.
- [x] Implement theme CRUD, duplication, draft/publish state, and default selection.
- [x] Build visual palette editor with color and hex controls.
- [x] Apply themes through CSS variables.
- [x] Support project-specific theme assignment and reset-to-default.
- [x] Implement live preview and cache-safe theme delivery.

Dependencies:

- Phase 3 theme APIs.
- Phase 4 admin authentication.
- Phase 2 public theme token integration.

Acceptance criteria:

- Normal theme changes do not require frontend redeployment.
- Public pages apply active and project-specific themes safely.
- Theme drafts do not affect public output until published/activated as designed.

## Phase 7 — Performance and resilience

Goal: optimize initial loading, caching, retries, and cold-start behavior.

Tasks:

- [x] Load initial featured projects efficiently.
- [x] Implement pagination/cursor loading for remaining projects.
- [x] Add backend cache headers and safe public response caching.
- [x] Implement request timeouts, retry limits, and connection states.
- [x] Add subtle public connection indicator based on real request results.
- [x] Provide cached/fallback public content where safe.
- [x] Add admin diagnostics for API/database status.

Dependencies:

- Phase 3 public APIs.
- Phase 2 public loading architecture.

Acceptance criteria:

- Initial public experience does not require the entire project collection.
- Private/unpublished data is never cached into public responses.
- Backend cold starts degrade gracefully.
- No continuous unnecessary polling is introduced.

## Phase 8 — Final quality and security audit

Goal: verify security, accessibility, responsiveness, performance, and documentation.

Tasks:

- [x] Run security review against authentication, authorization, cookies, CSRF, CORS, rate limits, injection, XSS, uploads, URL validation, and secret exposure.
- [x] Run frontend accessibility and responsive review.
- [x] Run performance review for initial load, lazy loading, animation, and caching.
- [x] Complete/verify test coverage and fix failures.
- [x] Update `AUDIT.md`, `SECURITY.md`, and operations documentation.

Dependencies:

- All prior phases.

Acceptance criteria:

- No known critical/high security issue remains unaddressed.
- Public and admin flows have executed tests, not just written tests.
- Documentation matches the implemented system.

## Phase 9 — Deployment & production readiness

Goal: deploy frontend, backend, database, and media services independently, then verify the production system end to end.

Tasks:

- [x] Configure Vercel frontend deployment. (Live at `https://shanubuildfolio.vercel.app`; env var + steps in `docs/DEPLOYMENT.md`.)
- [x] Configure Render backend deployment. (Live at `https://shanubuildfolio.onrender.com`; `backend/render.yaml` blueprint committed.)
- [x] Configure MongoDB Atlas network/database access. (Live cluster connected; dedicated-user/IP-hardening checklist in `docs/DEPLOYMENT.md` §1.)
- [ ] Configure Cloudinary media credentials. (Optional/deferred — no upload UI; gallery uses external URLs. Vars already supported.)
- [x] Configure production environment variables. (Set on Vercel/Render; fresh-secret rotation still recommended — see `docs/DEPLOYMENT.md` §0.)
- [x] Verify authentication, public APIs, caching, SEO, and error handling in production. (Executed 2026-12-03 — see `IMPLEMENTATION_LOG.md` Phase 9 entry; refresh-cookie path bug found and fixed.)
- [x] Document deployment and rollback procedures. (`docs/DEPLOYMENT.md`, `docs/OPERATIONS.md`)
- [x] Reconcile documentation with verified implementation. (Phase 4 status corrected; README/AUDIT/SECURITY updated.)

Dependencies:

- Completed and audited application.
- User-provided deployment accounts/secrets where required.

Acceptance criteria:

- Frontend and backend deploy independently.
- Public visitors can browse published projects.
- Admin can authenticate and manage content.
- Private routes/data remain protected.
- Operations documentation is verified against the real deployment.

## Phase 10 — Production release finalization & hardening

Goal: verify the deployed system end to end, close remaining security gaps, and prepare for long-term production use.

Tasks:

- [x] Inspect git state; confirm Phase 9 merged; branch `feature/phase-10-production-hardening`.
- [x] Verify deployed backend contains the refresh-cookie fix — confirmed live (`pu_rt` `Path=/api-proxy/admin/auth`).
- [x] Auth stress test in production: login, bad login (401 + 429 rate limit), refresh rotation, refresh-token reuse (401), logout revocation, forged token (401), evil-origin mutations (403), 16.5-min access-token expiry survival via proxied refresh.
- [x] Verify frontend deployment: sitemap/robots, `/console/security`, API indicator, security headers, prerendered pages.
- [x] Public performance spot-check: warm API timings 0.36–1.6s; frontend `/` ~0.46s; caching headers verified.
- [x] Security hardening: `SameSite=Lax` in production (was `None` — unnecessary since all admin traffic is same-origin via `/api-proxy`), `trust proxy` for correct client IPs, 500 error logging, faster Mongo server-selection timeout.
- [x] Test-suite fix: rate-limit test timeout raised for bcrypt cost.
- [x] Documentation reconciliation: log, audit, security, deployment, operations, README, Cloudinary plan.
- [x] Backend redeploy to activate `SameSite=Lax` — Render auto-deployed the PR #4 merge; verified live 2026-12-04 (`SameSite=Lax` on `pu_at`/`pu_rt`, admin CRUD functional).
- [x] Cursor pagination verification at >24 published projects — 26 temporary published fixtures, 28 total across 3 pages, no dupes/missing, filters verified, all fixtures deleted (2026-12-04).
- [ ] Atlas hardening + secret rotation (manual, requires user action — checklists in `docs/DEPLOYMENT.md`).
- [ ] Cloudinary upload implementation (planned in `docs/CLOUDINARY.md`, not started).
- [x] Lighthouse pass on production — run 2026-12-04: Perf 52 / A11y 96 / BP 100 / SEO 100; LCP 4.2s, TBT 4.27s flagged for a future optimization pass (see `IMPLEMENTATION_LOG.md`).

Dependencies:

- Phase 9 deployed and verified.

Acceptance criteria:

- Authenticated admin session survives access-token expiry through the proxied refresh endpoint — **verified live 2026-12-04**.
- Refresh tokens rotate and reuse is rejected — **verified live**.
- No secrets committed; env validation enforced — **verified**.
- Remaining work is explicitly documented as manual/deferred, not assumed.

## Phase 11 — Cloudinary media studio

Goal: replace external-URL-only galleries with secure Cloudinary uploads managed from the admin console, without exposing secrets or proxying binaries through Render.

Reference: `docs/CLOUDINARY.md` (implementation details), branch `feature/phase-11-cloudinary-media`.

Tasks:

- [x] Backend: `POST /api/admin/uploads/signature` (admin auth, origin check, 30/hr rate limit, server timestamp/public ID/`pu/` folder, SDK SHA-1 signature, secret never returned).
- [x] Backend: `DELETE /api/admin/uploads` (body-validated public ID, `pu/` namespace + traversal rejection, published/other-project reference check → 409, authenticated destroy, 404/502 mapping).
- [x] Backend: gallery `publicId` field through entity → Zod → mapper → repository; `listMediaReferences` query; `cloudinary` SDK provider with `MEDIA_NOT_CONFIGURED` 503.
- [x] Frontend: `lib/media.ts` (validation, `f_auto,q_auto,w_1600` delivery URLs, XHR upload with progress) + `MediaGalleryEditor` (drag/drop, preview, progress, alt/caption, reorder, confirmed delete, external-URL support) wired into gallery sections; submit blocked during upload.
- [x] Tests: backend signature/delete/route coverage; frontend validation + editor coverage.
- [x] Documentation reconciliation: CLOUDINARY, ARCHITECTURE, SECURITY, DEPLOYMENT, README, env examples.
- [ ] Live Cloudinary verification — requires real `CLOUDINARY_*` credentials and one manual upload (cannot be claimed until executed).
- [ ] Production env vars set on Render + Cloudinary account setup — manual, see `docs/DEPLOYMENT.md` §4.

Acceptance criteria:

- Signed uploads only; no unsigned preset; no secret in browser or `NEXT_PUBLIC_*`.
- Formats JPEG/PNG/WebP/GIF/AVIF, ≤5 MB enforced client + Cloudinary-side.
- Existing external-URL gallery items keep working; `publicId` preserved through save.
- Deletion blocked for assets referenced by published/other projects.

## Architectural risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Render cold starts make public pages feel broken | Poor first impression | Lightweight initial load, caching, retry/timeout handling, subtle status indicator, graceful fallback |
| Flexible storytelling schema becomes unmanageable | Admin complexity and rendering bugs | Typed section registry, discriminated unions, validation per section type, safe renderers |
| Theme changes leak into cached public responses | Stale or incorrect themes | Cache keys include theme version/slug; explicit revalidation strategy |
| Admin route is discoverable | Increased attack surface | Non-obvious route plus mandatory authentication/authorization; no public links or indexing |
| Content rendering introduces XSS | Security vulnerability | No arbitrary HTML execution; sanitize/validate structured content; safe React rendering |
| Portfolio accidentally receives Project Universe files | Repository contamination | Sibling directory, independent `.git`, verify `git rev-parse` before every commit |
| Scope grows before foundations are stable | Delays and rework | Phase gates, incremental commits, documentation updates after each phase |

## Current decisions

- Project Universe is a sibling of `portfolio`, not a subdirectory.
- Parent `F:\Portfolio` remains non-Git.
- Project Universe uses its own Git repository and feature branch.
- Frontend and backend are separate deployable applications within the same repository.
- MongoDB Atlas, Vercel, Render, and Cloudinary are the intended production services.

## Phase 12 — Advanced project storytelling engine

Goal: turn a project record into a structured, customizable technical case study — timeline, architecture notes, development journey, typed content blocks, metrics, and version history — all optional and admin-managed.

Reference: branch `feature/phase-12-storytelling`.

Tasks:

- [x] Backend: `story` field on project documents — fixed collections (timeline milestones, architecture areas, journey Q&A, metrics, versions) + typed `blocks[]` + `sectionOrder`/`hiddenSections`.
- [x] Backend: Zod discriminated-union validation per block type; entity → mapper → repository → DTO plumbing; story exposed on public detail only.
- [x] Backend: `mediaRefs[]` flattened public-ID index on save so Cloudinary deletion guard covers story media (legacy `sections.images.publicId` path still checked).
- [x] Frontend: `ProjectStoryView` public renderer (ordered/hidden-aware sections, anchor nav) on project detail + admin preview.
- [x] Frontend: `ProjectStoryEditor` admin panel (own PATCH save) with per-type block editing and Cloudinary media reuse.
- [x] Tests: story schema validation, mapper round-trip, use-case persistence, public exposure rules.

Acceptance criteria:

- All storytelling content optional; legacy projects render unchanged (`story: null`).
- Invalid block content rejected with `VALIDATION_ERROR`; admin-only writes via existing auth.
- Public visitors only see story content on published + public projects.
- Blocks reorderable; section order/visibility honored; media references guarded.

## Phase 13 — Project discovery & exploration engine

Goal: help visitors find projects via server-side search, faceted filters, sorting, technology exploration, related-project recommendations, and side-by-side comparison — all URL-shareable and backward compatible.

Reference: branch `feature/phase-13-project-discovery`.

Tasks:

- [x] 13.1 Discovery architecture: reuse existing schema; add optional `approach`/`complexity` fields; year derived from `publishedAt`/`createdAt`; new discovery indexes.
- [x] 13.2 Backend: `GET /api/public/projects/explore` (q + technology ANY/ALL + category/status/featured/approach/complexity/year + 6 sorts + page pagination), `GET /filters` facets, `GET /technology/:name` overview, `GET /:slug/related` scored recommendations, `GET /compare?slugs=` (2–3).
- [x] 13.3 Explore frontend: `/explore` page — debounced search, filter panel/drawer, chips, sort, skeleton/empty/error states, URL-synced state.
- [x] 13.4 Technology exploration: `/explore/technology/[name]` pages with counts, co-technologies, categories.
- [x] 13.5 Related projects on `/projects/[slug]`.
- [x] 13.6 `/compare` page + shareable URLs + add-to-compare.
- [x] 13.7 SEO: metadata/canonical, sitemap entries for explore + technology pages.
- [x] 13.8 Tests and final verification.

Acceptance criteria:

- All filtering/pagination server-side; no draft/unlisted leakage; invalid params → `VALIDATION_ERROR`.
- Filter state fully represented in URL query params; defaults omitted.
- Related projects exclude self, dedupe, explainable scoring, recency fallback.
- Comparison limited to 2–3 public projects; missing data shown as unavailable.
- Existing project detail, Phase 12 storytelling, and admin flows keep working.

## Phase 14 — Portfolio analytics & visitor insights engine

Goal: privacy-conscious first-party analytics measuring traffic, project performance, discovery behavior, and engagement — surfaced in a dedicated `/console/analytics` admin dashboard.

Reference: branch `feature/phase-14-portfolio-analytics`.

Tasks:

- [x] 14.1 Analytics architecture: `AnalyticsEvent`/`AnalyticsSession`/`AnalyticsDailyAggregate` collections, repository interface + Mongo provider, Zod validators, index design, env retention config.
- [x] 14.2 Event ingestion: `POST /api/public/analytics/events` — batched (≤20), strict event-type allowlist, project-slug resolution server-side, UA bot filtering, metadata allowlist sanitization, rate limiting.
- [x] 14.3 Frontend tracking engine: `lib/analytics/` (typed client, batching, sendBeacon/fetch flush, 30-min pseudonymous session, localStorage opt-out), `AnalyticsTracker` page-view classifier, `TrackProjectClick`, `TrackedExternalLink`, `AnalyticsSectionView`, discovery diff tracking.
- [x] 14.4 Aggregation engine: daily aggregate upserts per (date, eventType, projectSlug, pagePath) with unique-session counts; hourly scheduled maintenance in `main.ts`; gap backfill up to 30 days; manual `POST /api/admin/analytics/maintenance`.
- [x] 14.5 Analytics APIs: `GET /api/admin/analytics/{overview,traffic,projects,discovery,engagement,events,daily}` + `GET /export` CSV — all `requireAdmin`, range presets (today/7d/30d/90d/all/custom) with UTC boundaries, project/eventType filters, pagination.
- [x] 14.6 Admin dashboard `/console/analytics`: overview stat cards with period deltas, daily traffic SVG chart, sources/devices/browsers/landing pages, session quality, project performance table, discovery insights, engagement breakdown, raw events browser, nav entry in AdminShell.
- [x] 14.7 Export & retention: CSV export of raw events (≤50k rows), TTL indexes on `expiresAt` (raw events + sessions, `ANALYTICS_EVENT_RETENTION_DAYS`, default 90), aggregates retained indefinitely, footer opt-out toggle.
- [x] 14.8 Tests + verification: backend suite + frontend suite green, lint/typecheck/builds.

Acceptance criteria:

- No IPs, tokens, passwords, raw UA strings, fingerprints, or PII stored; session IDs pseudonymous and never exposed in admin APIs.
- Tracking failures never break the site; opt-out honored client-side.
- Admin endpoints authorization-protected; project references resolved server-side; published-visibility enforced.
- Daily aggregates computed off the request path; raw-event TTL preserves history.
- Existing discovery, comparison, storytelling, and admin flows keep working.

## Phase 15 — SEO intelligence & search visibility engine

Goal: centralized, optional SEO metadata with automatic fallbacks, structured data, sitemap/robots management, a deterministic audit engine, internal-link intelligence, and an admin SEO dashboard at `/console/seo`.

Reference: branch `feature/phase-15-seo-intelligence`.

Tasks:

- [x] 15.1 SEO architecture: `ProjectSeo` entity (all fields optional), `seoSchema` Zod validation (length caps, http(s)/site-path URLs, keyword limits), `config/site.ts` origin helpers, canonical restricted to approved site origins.
- [x] 15.2 Metadata engine: `seo-metadata.usecase.ts` resolves title/description/canonical/OG/Twitter/robots/keywords/image-alt with content fallbacks; public detail DTO exposes resolved SEO only; `lib/seo.ts` builds Next.js Metadata for project, technology, explore (filter-aware noindex), projects, and compare (noindex) pages.
- [x] 15.3 Structured data: `projectJsonLd` emits WebPage + BreadcrumbList + CreativeWork (no invented ratings/reviews/pricing); site-wide WebSite + Person in public layout; `JsonLd` component escapes `<` as `\u003c`.
- [x] 15.4 Sitemap + robots: `sitemap.ts` uses `updatedAt` lastmod, dedupes URLs, sitemap-index chunking at 5000 URLs, only published+public projects and valid technology pages; `robots.ts` allows public content, disallows `/console` and `/api-proxy`.
- [x] 15.5 SEO audit engine: `seo-audit.usecase.ts` — 25 deterministic rules across metadata/content/technical/structured-data/social/internal-linking; weighted category scores → overall score; duplicate title/description detection; storytelling checks integrated with Phase 12 without penalizing optional omissions.
- [x] 15.6 Admin SEO dashboard: `/console/seo` with overview stats, filterable/sortable project table, per-project detail (resolved metadata preview, audit issues, internal links), audit-run trigger, first-party insights tab; SEO section added to `ProjectEditorForm` with live `MetadataPreview`.
- [x] 15.7 Internal linking: `seo-links.usecase.ts` deterministic related-project scoring (shared technologies/categories/approach/complexity) with explainable reasons; incoming-link counts; `/api/admin/seo/internal-links` report.
- [x] 15.8 Analytics integration: `/api/admin/seo/insights` surfaces top projects and technology pages from Phase 14 first-party analytics with an explicit disclaimer — no Search Console claims. Search Console integration not implemented (optional per spec).
- [x] 15.9 Tests + verification: backend `seo.test.ts` (27 cases), frontend `seo.test.tsx` (13 cases), full suites, lint, typecheck, production build.

Acceptance criteria:

- All SEO fields optional with sensible fallbacks; backward compatible.
- Canonical URLs restricted to site-relative paths or approved origins; unsafe URLs rejected at validation and audit layers.
- Public DTOs expose only resolved SEO — no admin-only config leakage.
- Sitemap contains only eligible public pages; compare and filtered explore URLs are noindex.
- JSON-LD generated from validated server data, injection-safe, no fabricated ratings/reviews/pricing.
- Audit issues are explainable with severity, recommendation, and autofix flag; score methodology transparent.
- Admin SEO endpoints require `requireAdmin`; all existing phases keep working.

## Phase 16 — Developer community & project feedback engine

Goal: lightweight, moderated project feedback, technical discussions, appreciation, suggestion voting, and content reports — for guests and admins — integrated into project detail pages and the admin console.

Reference: branch `feature/phase-16-developer-community`.

Tasks:

- [x] 16.1 Community architecture: `community.entity.ts` (feedback, discussions, replies, appreciations, votes, reports, audit), repository interfaces + Mongo provider + mappers, public/admin DTOs with `viewerIsAuthor`/`viewerVoted`/`canVote` flags.
- [x] 16.2 Feedback backend: guest + admin submission, published-project enforcement, Zod validation, duplicate-title protection per identity, deterministic spam heuristics, moderation lifecycle (pending → approved/rejected/hidden) + workflow status, owner edit/delete with re-moderation, public approved-only listing with category/status filters and pagination.
- [x] 16.3 Feedback frontend: `FeedbackPanel` — category filter, collapsible accessible form (client + server validation, loading/success/error states), cards with status badges, admin responses, owner edit/delete, report button, load-more.
- [x] 16.4 Discussions: one-level reply threads, pinned/locked flags, owner edit/delete, admin replies marked as maintainer, public detail endpoint, `DiscussionsPanel` UI.
- [x] 16.5 Appreciation & voting: pseudonymous server-side identity (hashed IP+UA, no raw IPs stored), unique indexes prevent duplicates, toggle appreciate per project, vote toggle on votable feedback categories, server-side counts only.
- [x] 16.6 Admin dashboard `/console/community`: overview stats + recent moderation activity, feedback/discussion/report tabs with search + moderation filters, inline status/workflow updates, admin responses, pin/lock/delete, reply management, report review workflow; audit trail in `community_audit`.
- [x] 16.7 Analytics & notifications: six new event types (`feedback_submitted`, `discussion_started`, `discussion_reply_submitted`, `project_appreciated`, `suggestion_voted`, `content_reported`) added to backend + frontend allowlists and project-scoped types; no PII in metadata. Email/in-app notifications deferred — no provider infrastructure exists.
- [x] 16.8 SEO & security: community renders client-side inside the project page — no new indexable routes, pending content never public, `/console` already disallowed in robots/sitemap; rate limits on submissions/votes/appreciation/reports, input length caps, plain-text rendering (no HTML injection), private emails never in public DTOs.
- [x] 16.9 Tests + verification: backend `community.test.ts` (15 cases), frontend `community.test.tsx` (7 cases), full suites, lint, typecheck, production builds, live browser verification.

Acceptance criteria:

- Guests can submit feedback/discussions without accounts; emails optional, private, never exposed.
- Only approved content is publicly visible; pending/rejected/hidden never leak.
- One appreciation and one vote per identity per target enforced by unique indexes.
- All moderation actions admin-only (`requireAdmin`); audit trail recorded.
- Existing discovery, storytelling, analytics, and SEO functionality keep working.

## Phase 17 — Interactive project documentation & API playground

Goal: let project owners publish structured technical documentation per project and let visitors explore supported API endpoints through a safe, browser-direct interactive playground — integrated with project detail pages, analytics, SEO, and the admin console.

Reference: branch `feature/phase-17-project-documentation`.

Tasks:

- [x] 17.1 Architecture inspection & docs schema: `documentation.entity.ts` — config, ordered groups/pages (draft|published × public|unlisted|private), 12 typed content blocks, API config (environments, headers, typed endpoints with JSON examples + `executable` flag); optional `Project.documentation`.
- [x] 17.2 Backend docs APIs & validation: zod schemas (block discriminated union, slug/id uniqueness, endpoint-reference integrity, http(s)-only URLs, 50KB JSON bound), public index/page/search usecases (published + non-private only), admin GET/PATCH behind `requireAdmin` + ownership, mappers + public DTOs.
- [x] 17.3 Public docs renderer & navigation: `/projects/[slug]/docs` + `/docs/[pageSlug]`, DocsShell (nav, search, TOC, progress, prev/next, mobile drawer), DocBlocks renderers, safe URL handling, no arbitrary HTML.
- [x] 17.4 Admin docs editor: `/console/projects/[slug]/docs` — enable toggle, meta, group/page/block CRUD + reorder, visibility/status per page, dirty tracking, two-step deletes, JSON fields validated before commit.
- [x] 17.5 API playground data model: environments, global headers, parameters (path/query/header), request/response JSON examples, per-endpoint `executable`.
- [x] 17.6 Interactive API explorer: browser-direct fetch (`credentials: "omit"`), env picker, param editing, JSON body, 15s timeout, 512KB cap, cURL copy, CORS-aware errors, execution gated on `executable`.
- [x] 17.7 Documentation search: public search API + DocsShell search UI covering titles/descriptions/headings/paragraphs/code, visibility-respecting.
- [x] 17.8 Analytics & SEO: 8 privacy-safe event types through existing ingest allowlist; docs metadata/canonical/OG/robots/JSON-LD; sitemap includes only public docs pages.
- [x] 17.9 Accessibility, security & tests: semantic headings/anchors, keyboard-accessible controls, admin authz on all mutations, no secrets in DTOs/analytics; backend 17 + frontend 12 new tests.
- [x] 17.10 Live verification & git review: seeded docs on `orbit-saas` verified end-to-end (public/private/search/sitemap/explorer config/CORS), then reverted; full suites + builds green.

Acceptance criteria:

- Visitors can browse, search, and read project documentation; private/draft/disabled content never leaks publicly.
- Only explicitly `executable` endpoints run, directly from the visitor's browser — no server-side proxy, no credential forwarding, no secrets stored.
- Admins manage docs + API config with validation, ordering, and unsaved-change protection.
- Analytics carry no request/response content; only public docs pages are indexable/in-sitemap.
- Phases 1–16 functionality preserved; all checks green.

## Phase 18 — Interactive project architecture & system visualization

Goal: let project owners publish structured architecture profiles (diagrams, nodes, edges, guided flows) per project and let visitors explore them through a custom interactive SVG viewer — integrated with docs, analytics, SEO, and the admin console.

Reference: branch `feature/phase-18-architecture-visualization` (+ Phase 18.1 production-enablement addendum).

Tasks:

- [x] 18.1 Domain model: top-level `project.architecture` module — overview, typed diagrams (system-context/container/component/sequence/data-flow/deployment/database-relationship/custom), nodes, edges (9 relationship types), legend, annotations, guided flows; parallel to `project.documentation`, migration-free.
- [x] 18.2 Backend: zod validators with cross-reference integrity (dangling edges/flows/doc/endpoint refs rejected), public index/diagram endpoints with published+non-private filtering, admin GET/PATCH behind `requireAdmin`, bidirectional docs↔architecture reference checks, `architecture-diagram` doc block type.
- [x] 18.3 Public frontend: `/projects/[slug]/architecture` index + diagram pages; dependency-free SVG `DiagramViewer` (pan/zoom/fit/fullscreen, node detail panel, edge highlighting, search, legend, DB schema rows, keyboard-accessible); `DiagramExperience` guided-flow player.
- [x] 18.4 Admin editor: `/console/projects/[slug]/architecture` — overview + per-diagram structured editors, 8 starter templates, live preview, dirty tracking; docs editor embeds `architecture-diagram` blocks via slug select.
- [x] 18.5 Analytics, SEO & verification: 6 privacy-safe event types; canonical/OG/JSON-LD/sitemap rules (public only); backend 191 + frontend 90 tests green; live seed-verify-revert on `orbit-saas`.
- [x] 18.6 Production enablement (18.1): enabled flag documented as publish switch; DiagramViewer blank-canvas fix (container `h-[70vh]` + `ResizeObserver` refit); Save button shown only while dirty.

Acceptance criteria:

- Visitors can browse architecture diagrams interactively; private/draft/disabled content never leaks.
- Guided flows step through highlighted node/edge paths; node links to docs pages and API endpoints.
- Admins edit diagrams with validation and unsaved-change protection; templates are clearly labelled placeholders.
- Phases 1–17 functionality preserved; all checks green.

## Phase 19 — Project health, deployment monitoring & live status engine

Goal: per-project health monitoring of public resources (live demo, API health, website, docs, repo, external dependencies) with SSRF-hardened probing, incidents, uptime metrics, admin dashboards, and public status pages.

Reference: branch `feature/phase-19-project-monitoring`.

Tasks:

- [x] 19.1 Domain model: dedicated collections — `monitoring_configs`, `monitoring_resources`, `monitoring_checks` (TTL, no bodies/headers/tokens), `monitoring_incidents`, `monitoring_daily`, `monitoring_notifications` (internal audit only — no external provider).
- [x] 19.2 Probe hardening: HTTPS-only default, GET/HEAD, no redirects/credentials, port allowlist, DNS resolved via custom `lookup` rejecting loopback/private/link-local/metadata ranges at connect time.
- [x] 19.3 Engine: interval cycle in `main.ts` (overlap-guarded), due-check selection, bounded concurrency, in-flight dedupe, deterministic classification, consecutive-failure threshold, auto incident create/resolve, maintenance bypass, rate-limited manual checks.
- [x] 19.4 Metrics & admin: 24h/7d/30d availability from real check intervals (unmeasured excluded), daily rollups + retention purge; `/console/monitoring` dashboard + per-project config UI.
- [x] 19.5 Public status: `/status` + `/projects/[slug]/status` — health badges, last-checked, response time, measured uptime, 30-day chart with gaps for unmeasured days, incident history, JSON-LD, `noindex` rules, dynamic rendering.
- [x] 19.6 Analytics/SEO & cleanup: status-view events (privacy-safe); sitemap emits monitored public projects only; project deletion cleans all monitoring collections.

Acceptance criteria:

- Scheduled probes cannot reach internal/metadata addresses (SSRF-safe); failures classified distinctly.
- Public status pages show only measured data — missing checks never counted as success, nothing fabricated.
- Manual incidents are never auto-resolved; notification records are audit-only, no false delivery claims.
- Backend 221 tests (30 new) + frontend 101 tests (11 new) green.

## Phase 20 — Guided project tours & interactive walkthrough engine

Goal: admin-authored, step-by-step guided tours per project with structured content blocks, typed targets resolved against live project data, a public player with local progress, contextual previews, admin editor, analytics, and SEO.

Reference: branch `feature/phase-20-guided-project-tours`.

Tasks:

- [x] 20.1 Domain model: `entities/tour.entity.ts` — tour metadata (slug/title/cover/duration/difficulty/audience/visibility/status/featured/order) + ordered steps with `TourStepContent` blocks (text/image/video/code/callout/checklist/link, no raw HTML) and `TourTarget` union over 12 resource types.
- [x] 20.2 Backend: `project_tours` collection (mapper/provider/indexes), zod validators, admin usecase (CRUD/publish/unpublish/archive/reorder), public usecase (published+public list; unlisted via direct link; per-step `available`/`unavailableReason`/`preview`), publish-time re-validation of every target via `tour-targets.usecase.ts`; admin + public routes; project deletion cleanup.
- [x] 20.3 Public discovery & player: Guided Tours section on project page; `/projects/[slug]/tours/[tourSlug]` player — 3-pane desktop / collapsible mobile, start/next/prev/jump/complete/skip-optional/restart/exit/reset, progress bar + ETA, keyboard nav, `aria-live`, `role="progressbar"`, unavailable-step notice.
- [x] 20.4 Contextual previews: lightweight per-target cards (docs excerpt, architecture node, API method+path never executed, monitoring public status only, external links `noopener noreferrer`); heavy viewers not mounted.
- [x] 20.5 Progress: namespaced versioned localStorage (`pu-tour-progress:{project}:{tour}`), corrupt-JSON recovery, completion by step id survives reorder, reset per tour; no accounts/PII.
- [x] 20.6 Admin editor: `/console/projects/[slug]/tours` — list with status/visibility badges, reorder, duplicate, delete-confirm; editor with metadata form, dirty tracking + `beforeunload`, collapsible step cards, 7 content-block types, target pickers populated from real project resources (never free-text IDs), publish surfaces per-step reference issues.
- [x] 20.7 Analytics & SEO: 8 privacy-safe events both ends (deduped step views, abandon once per mount on exit/pagehide, metadata = slugs/indexes/types/percentages); `tourMetadata`/`tourJsonLd`; sitemap only public published tours with ≥1 step; unlisted → `noindex` + direct-link badge.
- [x] 20.8 Tests & verification: backend 22 + frontend 13 new tests; full suites/builds green; live smoke (`GET /api/public/projects/orbit-saas/tours` → `[]`, unknown tour/project → 404); tour suites re-verified green 2026-12-11.

Acceptance criteria:

- Visitors can discover and complete guided tours; progress persists locally without accounts.
- Publish is blocked while any step target fails validation against live project data; drafts tolerate incomplete references.
- Unlisted tours work via direct link with `noindex`; private tours never appear publicly.
- API endpoints and monitoring internals are never exposed or executed through tours.
- Phases 1–19 functionality preserved; all checks green.

## Phase 23 — Curated learning paths & project journeys

Goal: admin-curated, cross-project learning journeys that sequence project introductions, stories, docs, architecture, tours, playgrounds, external links, custom content, knowledge checks, and practical exercises — with browser-local progress, secure server-side assessment scoring, analytics, and SEO.

Reference: branch `feature/phase-23-learning-paths`.

Tasks:

- [x] 23.1 Domain model: `entities/learning-path.entity.ts` — platform-level `learning_paths` collection; ordered sections/items; resource discriminated union over 10 types; `LEARNING_PATH_LIMITS` bounds.
- [x] 23.2 Backend: mapper/provider/repository + lazy DI; admin usecase (CRUD/publish/unpublish/archive/reorder/duplicate); publish-time reference validation against live project data with structured issues; public usecase with safe DTOs (`available`/`unavailableReason`, resolved hrefs); answer keys stripped from public payloads.
- [x] 23.3 Knowledge checks & exercises: 4 question kinds, hints/explanations/points/pass threshold; server-side scoring endpoint revealing answers only post-submit; exercise criteria + reflection with explicit completion.
- [x] 23.4 Public UI: `/learning-paths` discovery (URL-driven search/filter/sort/pagination) and `/learning-paths/[slug]` detail; `/learning-paths/[slug]/learn` player — 3-pane desktop / collapsible mobile, keyboard nav, resume/reset, all resource renderers.
- [x] 23.5 Progress: versioned localStorage namespaced per path; corrupt recovery; removed-item pruning; reorder-safe stable ids; per-path isolation; required-gated completion.
- [x] 23.6 Admin UI: `/console/learning-paths` list + `/console/learning-paths/[id]` editor with live-data resource pickers, knowledge-check and exercise editors, content-block editor, publish issue surfacing.
- [x] 23.7 Analytics & SEO: 10 privacy-safe events on the existing pipeline; repo aggregations for discovery/sessions; `/console/analytics/learning-paths` dashboard (overview, funnel, per-path performance, item/section/assessment detail); `learningPathMetadata`/`learningPathJsonLd`; sitemap emits public paths only; unlisted → `noindex`; `/learn` → `noindex,nofollow`.
- [x] 23.8 Tests & verification: backend 31 + frontend 11 new tests; full suites/builds green.

Acceptance criteria:

- Publishing is blocked while any resource reference fails validation; drafts tolerate broken refs surfaced as issues.
- Assessment answers are never exposed before submission; scoring is server-side.
- Unlisted paths work via direct link with `noindex`; private paths never appear publicly.
- Progress persists locally without accounts; resume and per-path reset work.
- Phases 1–22 functionality preserved; all checks green.
