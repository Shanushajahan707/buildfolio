# Project Universe Architecture

## System overview

Project Universe is a two-application platform:

```text
Visitor / Administrator
        │
        ├── Next.js frontend ──► Vercel
        │        │
        │        ├── Public pages consume public API
        │        └── Private admin consumes protected admin API
        │
        └── Express backend ──► Render
                 │
                 ├── MongoDB Atlas
                 └── Cloudinary media storage
```

The frontend and backend are independently deployable but live in the same Git repository. The existing portfolio remains a completely separate repository and will eventually consume Project Universe's public API.

## Repository boundaries

```text
F:\Portfolio\
├── portfolio\           # Existing Angular portfolio Git repository
└── project-universe\    # Independent Project Universe Git repository
    ├── frontend\
    ├── backend\
    └── docs\
```

`F:\Portfolio` is not a Git repository. `project-universe/.git` is the only Git boundary for this platform.

## Backend architecture

The backend uses Clean Architecture. Dependencies point inward: controllers and routes depend on use cases; use cases depend on entity interfaces and repository abstractions; MongoDB native driver implementations are providers that satisfy those abstractions.

```text
backend/src/
├── entities/          # Domain models and business rules
├── providers/         # External service adapters
├── repositories/      # Persistence abstractions
├── usecases/          # Application/business workflows
├── controllers/       # HTTP-facing orchestration
├── routes/            # Express route registration
├── middlewares/       # Auth, validation, errors, rate limits
├── validators/        # Request schemas and sanitization rules
├── config/            # Environment and service configuration
├── utils/             # Shared non-domain utilities
└── main.ts            # Application bootstrap
```

### Layer responsibilities

- `entities`: define project, theme, question, admin/session, and public DTO concepts without Express or MongoDB driver types.
- `repositories`: define persistence contracts such as find, save, publish, list, and visibility queries.
- `providers`: implement MongoDB native driver repositories and external providers such as Cloudinary or session/token services.
- `usecases`: implement workflows such as publish project, duplicate project, authenticate admin, resolve active theme, and list public projects.
- `controllers`: translate HTTP requests/responses and delegate to use cases.
- `routes`: map endpoints to controllers and middleware.
- `middlewares`: enforce authentication, authorization, rate limits, error handling, request IDs, and security headers.
- `validators`: validate and normalize request payloads before use cases run.

## Public API boundary

Public endpoints expose explicit response DTOs, never raw MongoDB documents.

Planned public endpoints:

```text
GET /api/public/projects
GET /api/public/projects/featured
GET /api/public/projects/:slug
GET /api/public/projects/categories
GET /api/public/projects/technologies
GET /api/public/themes/active
GET /api/public/themes/:slug
```

Public project queries must always apply published/public visibility rules. Private projects, drafts, and internal fields must never be returned.

## Admin API boundary

Admin endpoints require authenticated sessions and server-side authorization.

Planned admin groups:

```text
/api/admin/auth
/api/admin/projects
/api/admin/themes
/api/admin/questions
/api/admin/uploads      # signed Cloudinary upload signatures + media deletion
/api/admin/diagnostics
/api/admin/projects/:slug/playgrounds  # playground CRUD, order, publish/unpublish/archive, duplicate
```

The admin UI must not rely on frontend-only protection. Every protected endpoint independently verifies the session and role.

## Authentication architecture

Initial authentication supports one administrator account with no public registration.

- Passwords are hashed with Argon2id or bcrypt.
- Login returns or rotates secure HTTP-only cookies.
- Access sessions are short-lived.
- Refresh/session rotation is used where implemented.
- Cookies use appropriate `SameSite`, `Secure` in production, `HttpOnly`, and path/domain settings.
- Login attempts are rate-limited.
- Logout invalidates the session server-side.
- Authentication tokens are not stored in `localStorage`.
- Login errors do not reveal whether an email/account exists.

The design remains extensible for future administrators, contributors, and role-based permissions.

## Frontend architecture

The Next.js frontend is divided into public and private experiences.

```text
frontend/
├── app/
│   ├── (public)/       # Landing, project discovery, project storytelling pages
│   └── (admin)/        # Private dashboard and editor
├── components/
│   ├── public/
│   ├── projects/
│   ├── animations/
│   ├── themes/
│   └── shared/
├── features/
├── hooks/
├── lib/
├── services/
└── types/
```

Public pages consume only public APIs. Admin pages call protected admin APIs through secure cookies. The admin route is intentionally non-obvious but security still depends on authentication and authorization, not route secrecy.

## Project content model

Projects use a hybrid model:

1. Fixed common fields for identity, classification, status, technologies, development details, impact, links, visibility, and timestamps.
2. Optional, reorderable storytelling sections.
3. Flexible structured content blocks for supported section types.
4. Optional custom questions with reusable templates.

Story sections are typed and validated. The renderer uses a registry of safe section components rather than executing arbitrary HTML or JavaScript.

## Theme architecture

Themes are stored as data and applied through CSS variables. Public theme resolution follows this priority:

1. Project-specific theme, when assigned and published.
2. Active global public theme.
3. Safe default theme.

Theme payloads include palette, typography, surface/background/border preferences, accent colors, and animation preferences. The frontend converts validated theme data into CSS custom properties. Public caches must account for theme version or activation state. Editable theme content bumps `version`; lifecycle changes such as publish, activate, and set-default do not.

## Publishing flow

```text
Draft project
    │
    ├── preview as draft
    ├── validate required publish fields
    └── publish
          │
          ├── public list/detail APIs include project
          ├── sitemap/metadata can include project
          └── private/internal fields remain excluded
```

Publication state is separate from development status. A project can be live in development terms but unpublished publicly, or published while still marked as maintained.

## Performance and caching strategy

- Initial public load fetches a small set of featured projects.
- Remaining projects load through pagination/cursor endpoints.
- Backend public responses use explicit cache headers and safe cache keys.
- Frontend uses Next.js caching/revalidation where appropriate.
- Media uses Cloudinary: the admin console requests a signed-upload signature from `/api/admin/uploads/signature`, uploads the binary directly from the browser to Cloudinary, and stores `secure_url` + `public_id` on gallery items. Deletion goes through `DELETE /api/admin/uploads`, which enforces the `pu/` namespace and reference checks. Delivery URLs use `f_auto,q_auto,w_1600` transformations.
- Three.js scenes are lazy-loaded and disabled or simplified for reduced-motion/mobile conditions.
- API calls have timeouts, limited retries, and visible-but-subtle connection state only when needed.
- Private/admin responses are never publicly cached.

## Analytics architecture

Phase 14 introduced a privacy-safe analytics pipeline; Phase 20 added eight tour events; Phase 21 added tour engagement intelligence on top of the same infrastructure. No new collections were introduced for tour analytics.

### Pipeline

```text
Browser tracker (5s batching, consent-gated)
    │  POST /api/public/analytics/events (public, rate-limited)
    ▼
analytics-ingest.usecase ── zod whitelist + metadata sanitization
    │                       (ANALYTICS_METADATA_KEYS allowlist)
    ├──► analytics_events    raw events, TTL via expiresAt
    ├──► analytics_sessions  session rollups (touchSessions upsert)
    └──► analytics_daily     pre-aggregated daily metrics (maintenance job)
```

- Events carry `eventType`, `projectSlug`, `pagePath`, `sessionId`, sanitized `metadata`, device/browser category, and `expiresAt`. No IPs, names, emails, or fingerprints are stored; `sessionId` is a random per-tab identifier held in `sessionStorage`/memory.
- Admin reporting reads raw events through bounded MongoDB aggregations (`AnalyticsRepository`) plus `analytics_daily` where applicable — never visitor-level exports of raw sessions to the UI.
- All analytics admin endpoints live under `/api/admin/analytics/*` behind `requireAdmin`; responses are aggregate DTOs only.

### Tour analytics (Phase 21)

Tour metrics reuse the Phase 20 event types plus metadata keys (`tour`, `stepId`, `stepIndex`, `stepType`, `targetType`, `stepCount`, `completedSteps`, `completionPercentage`, `resourceType`, `count`). Key derivations:

- **Discovery**: `page_view` events with `pagePath = /projects/:slug/tours/:tourSlug` (no dedicated event).
- **Engagement**: a session is "engaged" when it emits any tour-scoped event; "started" requires `tour_started`; "completed" requires `tour_completed`.
- **Steps**: keyed by stable `stepId` metadata, so reordering never corrupts history; steps deleted from the tour still appear with `existsInTour: false`. Sessions passing a step position without a `tour_step_viewed` for it count as "skipped"; started sessions stalling at a step count as "drop-off".
- **Funnel**: discovered → started → first step → 25/50/75% max-position progress → completed, all counted as unique sessions.
- **Resources**: `tour_resource_opened` grouped by `resourceType` metadata and tour.

Endpoints: `GET /api/admin/analytics/tours/{overview,timeline,performance,compare,resources}` and `GET /api/admin/analytics/projects/:slug/tours/:tourSlug`. Admin UI: `/console/analytics/tours` and `/console/projects/[slug]/tours/[tourSlug]/analytics`.

### Retention and limitations

Raw events and sessions expire via `expiresAt` (default `ANALYTICS_RETENTION_DAYS`); daily aggregates persist longer. "All time" tour analytics are therefore bounded by raw-event retention — there is intentionally no permanent per-session store.

## Playground architecture (Phase 22)

Interactive demos live in a dedicated `project_playgrounds` collection — playground configuration is independent of project metadata, and a project may have zero or many playgrounds. Each playground embeds ordered modules whose `config` is a zod discriminated union keyed by module type (`interactive-ui`, `api-playground`, `simulated-app`, `data-visualization`, `guided-demo`, `external-sandbox`); `module.type` must equal `config.type`.

- **Admin boundary**: playground writes are draft-tolerant, but publish re-validates every enabled module config (unique ids/orders, URL schemes, sandbox provider host allowlists, dataset/chart referential integrity, size/count caps in `PLAYGROUND_LIMITS`). Visibility follows the documentation model: `public` lists, `unlisted` resolves by direct link only, `private` never leaves the admin API.
- **Public boundary**: list endpoints return published+public summaries; detail returns published non-private playgrounds with disabled modules stripped. Public DTOs contain only display/sample configuration — never credentials or internal fields.
- **API playground execution is not a proxy**: `/api/public/projects/:slug/playgrounds/:playgroundSlug/execute` resolves a registered mock endpoint inside a published playground, validates visitor params against the declared schema (undeclared names rejected, typed coercion, required/defaults), enforces body-size limits, and returns the admin-authored canned response after bounded simulated latency. No outbound requests and no visitor code execution.
- **Frontend**: public routes `/projects/[slug]/playgrounds[/:playgroundSlug]`; module components are client-side and lazy-rendered per active module. Demo state is versioned localStorage namespaced per project/playground/module with size caps and corrupt-payload recovery; resets are scoped to a single playground.
- **Security**: no eval/Function, no arbitrary URLs (sandbox embeds restricted to provider host suffixes over https), no real payments/email/production mutations, no secrets in public config. External sandboxes render in sandboxed iframes.

## Deployment boundaries

- Frontend deploys to Vercel.
- Backend deploys to Render.
- MongoDB Atlas stores persistent data.
- Cloudinary stores media.
- Environment variables are validated at startup.
- `.env` files are never committed; `.env.example` files document required variables.

## Security boundaries

- Public API: published projects and public-safe fields only.
- Admin API: authenticated, authorized, validated, rate-limited.
- Frontend: no secrets beyond explicitly public configuration.
- Media: validated uploads, MIME checks, size limits, and safe URLs.
- Content: structured safe rendering, no arbitrary executable HTML.
- Errors: centralized safe responses without leaking internals.

## Learning path architecture (Phase 23)

Curated learning journeys live in a dedicated `learning_paths` collection — platform-scoped (not project-scoped) so one path can span many projects. Each path embeds ordered sections, each containing ordered items whose `resource` is a zod discriminated union over ten types (`project`, `project-story`, `documentation`, `architecture`, `guided-tour`, `playground`, `external-link`, `custom-content`, `knowledge-check`, `practical-exercise`); `item.type` must equal `resource.type`.

- **Reference integrity**: draft writes tolerate incomplete references; `publish` runs `collectLearningPathIssues` which resolves every project-scoped resource against live project/tour/playground/docs/architecture data and rejects with structured per-item issues. Public DTOs degrade deleted resources to `available: false` + `unavailableReason` rather than failing the path.
- **Answer secrecy**: knowledge-check `correctOptionIds`/`acceptedAnswers` never appear in public DTOs; `POST /api/public/learning-paths/:slug/assessments/:itemId/submit` scores server-side and returns per-question feedback including correct options only after submission.
- **Visibility**: `public` appears in listings/sitemap; `unlisted` resolves by direct link with `noindex`; `private` never leaves the admin API.
- **Progress**: browser-local versioned localStorage (`pu-learning-path-progress:{slug}`), stable item ids survive reordering, corrupt payloads recover, reset is per-path. No accounts or PII.
- **Analytics**: ten `learning_path_*`/`learning_item_*`/`learning_assessment_*` events reuse the Phase 14 pipeline with whitelisted metadata (`learningPath`, `sectionId`, `itemId`, `itemType`, `itemPosition`, `itemRequired`, `completionPercentage`, `score`, `outcome`); aggregations derive discovery views, per-session funnels, item drop-off, section performance, and assessment pass rates for `/console/analytics/learning-paths`.
- **Frontend**: `/learning-paths` (URL-driven discovery), `/learning-paths/[slug]` (detail), `/learning-paths/[slug]/learn` (player reusing `TourStepContentBlocks` for custom content); admin at `/console/learning-paths` with live-data resource pickers.

## Discovery & recommendation architecture (Phase 24)

Personalized discovery is computed **dynamically** at request time — there is no recommendation collection and no vector/embedding service. Candidates are bounded sets loaded through existing repositories (`listPublishedForScoring`, `listAllPublic`, `listPublicForProject`), so only published + public resources can ever be recommended.

- **Preference model**: `VisitorDiscoveryPreferences` (versioned, `entities/recommendation.entity.ts`) holds interests (technologies, categories, development approaches, difficulty levels, topics), preferred content types, excluded project ids, and `updatedAt`. Browser storage uses key `pu-discovery-preferences` with runtime validation, dedupe, selection caps, corrupt-payload recovery, and explicit clear. No fingerprinting, no accounts, no PII.
- **Scoring**: deterministic weighted sum normalized to ~0–100. Default weights: technology 30, category 20, topic 15, approach 10, difficulty 10, content type 10, featured 5, editor-selected 8, related-context boost 12. Missing metadata contributes nothing; featured never outweighs relevance; ties break deterministically (score → pinned priority → featured → recency → display order → slug). Every recommendation carries human-readable `RecommendationReason`s (`technology_match`, `category_match`, `topic_match`, `approach_match`, `difficulty_match`, `content_type_match`, `related_resource`, `featured`, `editor_selected`) — raw scores are never exposed.
- **General mode**: visitors without preferences get featured/pinned ordering plus bounded fallback fill, so `/discover` always works.
- **Admin controls**: `discovery_overrides` (per project/learning-path: `excluded`, `pinned`, `priority`) and a singleton `discovery_config` (weights + section limits, validated server-side) back `/console/discovery`.
- **Related resources**: project detail resolves related projects (shared tech/category scoring), project-scoped public tours/playgrounds, public docs/architecture links, and learning paths that reference the project. Learning-path detail resolves sibling paths and referenced projects. Tour/playground detail pages use `continue-exploring` with the owning project slug.
- **Session context**: recent project slugs live in `sessionStorage` (`pu-recent-projects`, max 5, 1h TTL) — tab-scoped, no persistent identity. `continue-exploring` derives temporary preferences from the focused resource (project tech/category or path tags/difficulty) and merges recent slugs as a related boost only.
- **Analytics**: six new event types on the existing sanitized pipeline (`discovery_preferences_saved/cleared`, `discovery_section_viewed`, `recommendation_impression/clicked/dismissed`, `related_resource_clicked`) with whitelisted metadata only (resource type/slug, position, reason code, section, source resource). Impressions fire once per resource per page view via IntersectionObserver (40% visibility), never per render. Aggregations at `/api/admin/analytics/discovery/overview|breakdown` power `/console/analytics/discovery`.
- **Caching**: public metadata and project/path discovery payloads use `"use cache"` with bounded `cacheLife`; personalized POST responses are `Cache-Control: no-store`. Admin writes invalidate nothing explicitly — overrides/config are read per request.
