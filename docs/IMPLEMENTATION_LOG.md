# Project Universe Implementation Log

## Phase 0 — Workspace audit and architecture foundation

### Date

2026-12-01

### Audit findings

- Workspace root: `F:\Portfolio`
- Parent workspace is not a Git repository (`git rev-parse` returned "not a git repository").
- Existing repository: `F:\Portfolio\portfolio`
- Portfolio repository root: `F:/Portfolio/portfolio`
- Portfolio remote: `https://github.com/Shanushajahan707/Portfolio.git`
- Portfolio current branch: `feature/polish-seo-theme-analytics`
- Portfolio working tree was clean when inspected.
- Portfolio stack: Angular 19, TypeScript, Tailwind CSS 4, AOS, Karma/Jasmine.
- `F:\Portfolio\project-universe` did not exist before Phase 0.
- No Color Hunt screenshot files were found in the workspace root; only portfolio image assets were present.
- Node.js `v24.10.0`, npm `10.2.3`, and Git `2.50.1.windows.1` are installed.

### Actions performed

- Created `F:\Portfolio\project-universe` as a sibling of `portfolio`.
- Initialized an independent Git repository inside `project-universe`.
- Created branch `feature/project-universe-initial-development`.
- Added root `.gitignore`.
- Added `README.md`.
- Added `docs/IMPLEMENTATION_PLAN.md`.
- Added `docs/ARCHITECTURE.md`.
- Added `docs/IMPLEMENTATION_LOG.md`.

### Architectural decisions

- Keep `F:\Portfolio` non-Git.
- Keep `portfolio` and `project-universe` as independent sibling repositories.
- Use separate `frontend` and `backend` applications inside the Project Universe repository.
- Use Clean Architecture in the backend with dependency inversion and repository abstractions.
- Use explicit public DTOs so database documents are never exposed directly.
- Use structured storytelling sections and custom question templates instead of arbitrary executable content.
- Apply themes through CSS variables and database-managed theme records.
- Treat admin route obscurity as convenience only; authentication and authorization are the security boundary.

### Tests performed

- Verified parent `F:\Portfolio` is not a Git repository.
- Verified `F:\Portfolio\portfolio` Git root is `F:/Portfolio/portfolio`.
- Verified `project-universe` did not exist before creation.
- Verified `project-universe` has its own `.git` repository.
- Verified current branch is `feature/project-universe-initial-development`.
- Inspected portfolio `git status`; no modifications were made by this phase.

### Issues discovered

- No uploaded Color Hunt screenshots were found in the workspace. Palette direction will need to be inferred from the described families or supplied later.
- MongoDB Atlas, Cloudinary, and deployment credentials are not yet configured.

### Pending work

- Commit Phase 0 documentation.
- Phase 1: initialize frontend and backend foundations.
- Phase 2 onward: public experience, APIs, admin, editor, themes, performance, audit, deployment.

### Relevant commits

- `bde6a3a` — `docs: initialize project universe architecture`
- `dc86e93` — `docs: record phase 0 completion`

## Phase 1 — Project foundation

### Date

2026-12-01

### Actions performed

- Scaffolded `frontend/` with Next.js `16.4.6`, React `19.3.0`, TypeScript, Tailwind CSS `4.3.3`, App Router, and ESLint.
- Replaced the generated homepage/metadata with a minimal Project Universe foundation page.
- Added frontend Jest + React Testing Library setup and a baseline page test.
- Added frontend `typecheck` script and pinned Turbopack's root to `frontend/` to avoid parent-directory lockfile warnings.
- Initialized `backend/` as an Express `5.3.0` TypeScript API.
- Established Clean Architecture directories: `entities`, `providers`, `repositories`, `usecases`, `controllers`, `routes`, `middlewares`, `validators`, `config`, and `utils`.
- Added Zod-backed environment validation with `dotenv` for local `.env` loading.
- Added `/api/health`, centralized JSON 404 handling, and safe error responses.
- Added backend Jest + Supertest baseline tests for environment validation, health endpoint, and 404 handling.
- Added backend ESLint and Prettier configuration.
- Converted the backend to ESM: `"type": "module"`, `NodeNext` TypeScript module resolution, `.js` import specifiers, and the `ts-jest` ESM preset.
- Updated `README.md` and `docs/IMPLEMENTATION_PLAN.md` with setup commands, structure, and Phase 1 status.

### Architectural decisions

- Use npm independently inside `frontend/` and `backend/`; no root workspace was introduced.
- Keep frontend and backend as separately installable/deployable applications inside the same Git repository.
- Keep Zod environment validation because it gives typed, validated configuration before the server accepts traffic.
- Keep `.env` loading local-only through `dotenv`; production must use real environment variables.
- Use ESM for the backend to align with modern Node.js module behavior.
- Keep MongoDB connectivity out of Phase 1; `MONGODB_URI` is validated but not yet connected.
- Commit the generated `frontend/AGENTS.md` because Next.js regenerates it and the file documents version-specific rules.

### Tests performed

- Frontend `npm run lint` — passed.
- Frontend `npm run typecheck` — passed.
- Frontend `npm test` — 1 suite passed, 1 test passed.
- Frontend `npm run build` — passed; `/` and `/_not-found` prerendered as static content.
- Backend `npm test` after ESM conversion — 2 suites passed, 6 tests passed.
- Backend `npm run typecheck` — passed.
- Backend `npm run lint` — passed.
- Backend `npm run build` — passed.
- Backend `npm start` — started successfully on port `4000`.
- `curl http://localhost:4000/api/health` — returned `200` with `status: "ok"`.
- `git check-ignore` verified `.env` files are ignored and `.env.example` files are tracked.

### Issues discovered

- Backend `npm audit --omit=dev` reports `0` production vulnerabilities.
- Backend/frontend `npm audit` report `18` moderate vulnerabilities in dev/test tooling, primarily Jest/`glob`/`minimatch`; production dependencies are clean. This should be reviewed during the security audit phase.
- MongoDB Atlas credentials are still not configured; the backend does not yet connect to MongoDB.

### Pending work

- Phase 2: public experience, visual direction, navigation, discovery layouts, and resilient loading states.
- Phase 3: MongoDB providers, project/theme/question schemas, repositories, use cases, and public APIs.

### Relevant commits

- `bde6a3a` — `docs: initialize project universe architecture`
- `dc86e93` — `docs: record phase 0 completion`
- `cc75e63` — `feat(frontend): initialize Next.js foundation`
- `47ac118` — `feat(backend): initialize Express API foundation`
- `49f83ac` — `refactor(backend): adopt ESM modules`
- This documentation commit records Phase 1 setup commands and completion status.

## Phase 2 — Public experience

### Date

2026-12-01

### Status

Complete.

### Actions performed

- Approved direction: charcoal/deep teal/mint palette family, full animation stack, isolated temporary fixtures until the public API exists.
- Installed frontend motion/visual dependencies: `three`, `@react-three/fiber`, `gsap`, `lenis`, `lucide-react`, and `@types/three`.
- Restructured routing into `app/(public)` so a future `(admin)` route group can have a separate layout.
- Added charcoal/teal/mint CSS theme tokens and Tailwind v4 theme mappings.
- Updated root fonts/metadata for the public product.
- Added public layout shell with header, footer, mobile navigation, and subtle API connection indicator.
- Added client effect boundary with lazy-loaded Lenis smooth scrolling, GSAP ScrollTrigger reveals, and a lazy Three.js hero scene.
- Preserved reduced-motion behavior by skipping smooth scroll, scroll reveals, and scene animation when requested.
- Added typed public project model in `frontend/types/project.ts`, temporary fixtures in `frontend/lib/project-fixtures.ts`, service helpers in `frontend/lib/projects.ts`, and display label helpers in `frontend/lib/project-display.ts`.
- Implemented the landing composition: hero, featured project grid, full discovery explorer, and closing section.
- Implemented `/projects` archive with client-side search, category/status filters, featured toggle, result count, and empty/reset states.
- Implemented `/projects/[slug]` detail pages with `generateStaticParams`, per-project metadata, overview/technology/state sections, external links, and `notFound()` handling.
- Added `ProjectListItem`, `ProjectExplorer`, `Hero`, and `SectionHeading` components; internal navigation uses `next/link`.
- Added Jest coverage for explorer filtering and empty-state reset; updated the page test for the new landing composition.

### Verification

- `npx next typegen` — passed after route changes.
- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm test` — 2 suites passed, 3 tests passed.
- `npm run build` — passed; `/` and `/projects` prerendered static, `/projects/[slug]` partially prerendered with 6 static project paths.

### Issues discovered

- `next/font/google` failed to fetch `Instrument Serif` during build in this environment, so the display font now uses a local serif stack instead of an external font request.
- Moving `app/page.tsx` into `app/(public)/page.tsx` required regenerating `.next/types` with `npx next typegen`.
- `export const dynamicParams` is incompatible with `nextConfig.cacheComponents` in Next.js 16; the export was removed and unknown slugs rely on `notFound()` at request time.
- Internal `<a>` navigation triggered `@next/next/no-html-link-for-pages`; project card and header links were switched to `next/link`.
- The page test initially failed because a fixture title appears in both the featured grid and explorer; the assertion was updated to tolerate multiple matches.

### Pending work

- Phase 3: MongoDB providers, project/theme/question schemas, repositories, use cases, and public APIs.
- Replace temporary fixtures with real public API data once Phase 3 endpoints exist.
- Phase 7 will add pagination/cursor loading and caching on top of the current discovery UI.

### Relevant commits

- `2f42e20` — `feat(public): establish theme shell and motion foundation`
- `3ebf5dd` — `feat(public): add project discovery and detail experience`
- This documentation commit records Phase 2 completion.

## Phase 3 — Backend and data model

### Date

2026-12-02

### Status

Complete for public read APIs and project management internals. Real-MongoDB integration verification is pending reachable Atlas credentials.

### Actions performed

- Approved native MongoDB driver; removed the unused `mongoose` dependency and installed `mongodb`.
- Defined domain entities with no Express/MongoDB types: project (lifecycle status, category, visibility, publication state, technologies, links, story sections), theme (color/typography/motion tokens, draft/published/archived status, active/default flags), question template, and project answer.
- Defined explicit public DTOs so internal fields such as `internalNotes` and unpublished content never leave the API.
- Defined repository contracts for projects, themes, and questions, covering public read queries plus project save/publish/visibility/delete internals.
- Implemented the MongoDB provider: lazy shared connection, `DATABASE_UNAVAILABLE` mapping, and indexes for slug uniqueness, public listing/featured/latest ordering, theme resolution, question templates, and project answers.
- Implemented document-to-entity mappers and native-driver repositories: cursor pagination, category/technology aggregation, and publication/visibility updates.
- Implemented public use cases: project list/detail/featured/latest, category and technology facets, active-theme resolution with default and safe fallback, published question templates, and project answers joined to template labels.
- Implemented project management use cases: save, publish with required-field validation (`422 PROJECT_NOT_PUBLISHABLE`), unpublish, archive, set visibility, and delete.
- Implemented Zod validators and `parseOrThrow` producing `VALIDATION_ERROR` responses with issue details; slug format validation on params.
- Implemented controllers and `/api/public` routes; `createApp` accepts injectable repositories with lazy MongoDB wiring by default so tests never connect.
- Updated `main.ts` to ensure indexes at boot (non-fatal) and close the Mongo client on shutdown.
- Added Supertest coverage for all public endpoints and Jest coverage for publish/visibility/delete use cases.
- Updated `ARCHITECTURE.md`, `README.md`, and `IMPLEMENTATION_PLAN.md` to reference the native MongoDB driver.

### Verification

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm test` — 4 suites passed, 23 tests passed.
- `npm run build` — passed.

### Issues discovered

- `mongoose` was declared but never used; removed in favor of the approved native `mongodb` driver.
- Live MongoDB Atlas verification completed on 2026-12-02 during Phase 4 (admin auth, project create/publish/delete, public reads, refresh rotation — all against the real cluster).

### Pending work

- Phase 4: authentication, sessions, admin authorization, and protected admin routes that consume the project management use cases.
- Phase 5: storytelling editor for sections, media, and custom questions.
- Live MongoDB integration tests once `MONGODB_URI` points to a reachable cluster.

### Relevant commits

- `74a4e2c` — `feat(backend): define domain entities and repository contracts`
- `dd14ee6` — `feat(backend): implement public API data layer`
- This documentation commit records Phase 3 completion.

## Phase 4 — Authentication and admin

### Date

2026-12-02

### Status

Complete — verified against a real MongoDB Atlas cluster on 2026-12-02 (see Phase 4 verification notes).

### Approved decisions

- Password hashing: bcrypt.
- Session strategy: JWT access token (15 min) + rotating refresh token (7 days) stored as HTTP-only cookies; refresh tokens persisted server-side as SHA-256 hashes in MongoDB for rotation and revocation.

### Actions performed

- Installed `bcrypt`, `jsonwebtoken`, `cookie-parser`, and `cors` (plus type packages); removed nothing from public API behavior.
- Added admin/auth domain entities: `AdminUser`, `AuthSession`, `AdminProfileDto`, `AuthTokenPair`, and the `TokenService` port.
- Added repository contracts for admin users and auth sessions, plus admin list/count methods on the project repository.
- Implemented MongoDB providers for admin users and auth sessions with indexes (unique email, unique token hash, TTL expiry).
- Implemented the JWT/bcrypt token provider: access-token signing/verification, refresh-token generation, SHA-256 token hashing.
- Added auth use cases: initial admin seeding from environment, login with constant-ish failure responses, refresh-token rotation, logout revocation, profile lookup, and revoke-all.
- Added project management additions: admin list/detail/update use cases.
- Added Zod validators for login, project write/patch payloads, visibility, and admin list queries.
- Added middleware: `requireAdmin` (cookie or bearer), same-host origin check for mutations, in-memory login rate limiting.
- Added admin controllers and `/api/admin` routes: auth (login/refresh/logout/me), diagnostics, and protected project CRUD/publish/visibility/delete.
- Wired cookie parsing and credentialed CORS into `createApp`; `createApp` now accepts injectable public and admin repositories.
- `main.ts` seeds the initial admin from `ADMIN_EMAIL`/`ADMIN_INITIAL_PASSWORD` when no admin exists.
- Added frontend admin types (`AdminProfile`, `AdminProject`, `AdminDiagnostics`), a credentialed API client with single-flight refresh and 401 retry, and an `AdminSessionProvider` that restores sessions via `me` → `refresh`.
- Added the private `/console` area under an `(admin)` route group: standalone login page, guarded dashboard shell, diagnostics cards, metrics, and a project list with publish/unpublish/archive/visibility actions and client-side filtering.
- Admin routes are `noindex` and the dashboard guard redirects unauthenticated visitors to `/console/login`.

### Verification so far

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm test` — 5 suites passed, 32 tests passed (includes auth flow, rotation, logout, origin rejection, rate limiting, diagnostics).
- `npm run build` — passed.
- Frontend `npx next typegen`, `npm run typecheck`, `npm run lint`, `npm test` (3 tests), `npm run build` — passed; `/console` and `/console/login` prerender as static shells with client-side auth.
- Real Atlas smoke test (2026-12-02): backend booted with `MONGODB_URI` pointing at the user's Atlas cluster; admin seeded from env, login set httpOnly cookies, `/auth/me`, `/diagnostics` (database: connected, adminUsers: 1), project create → publish → public detail/list, delete (204), and refresh-token rotation (200) all verified against live MongoDB. Temporary smoke-test project removed afterwards.

### Issues discovered

- `exactOptionalPropertyTypes` required entity optional fields and a dedicated `ProjectPatch` type to accept Zod-parsed input safely.
- Diagnostics must not depend on full env validation; it reads `NODE_ENV` directly so tests without `MONGODB_URI` still work.

### Pending work

- Storytelling editor consuming the admin project write APIs (Phase 5).
- Admin password rotation tooling if a second admin is ever needed.

### Environment notes

- Local `.env` now uses the Atlas `MONGODB_URI`; JWT secrets were regenerated as 64-char hex values and the initial admin password was replaced with a generated value (the email-as-password placeholder was too weak). `.env` remains gitignored; `.env.example` keeps commented placeholders.
- Post-phase fix `f22d4d8`: hero mouse-follow used `state.pointer`, which never updates because the canvas wrapper is `pointer-events-none` — pointer is now tracked on `window`. Scroll-triggered reveals caused React hydration mismatches because GSAP mutated DOM before streamed boundaries hydrated; init is deferred to `window.load` + `requestAnimationFrame`. `THREE.Clock` deprecation silenced by accumulating delta time manually.
- `e597f29` — `fix(admin)`: `LoginForm` called `router.replace` during render (React "Cannot update Router while rendering" error / dev-overlay badge); redirect moved into `useEffect`.
- Hero visual redesign: replaced the spinning wireframe primitives with a seeded particle dust field (900 additive-blended points, teal/mint/slate palette) and three thin orbital rings with independent slow spins; pointer parallax is damped for subtlety. Particle positions use a deterministic PRNG (mulberry32) to satisfy the React purity lint rule.

### Relevant commits

- `7860fb2` — `feat(backend): add admin auth data layer`
- `8f54d10` — `feat(backend): expose authenticated admin API`
- `92789bf` — `feat(admin): add private console shell with auth and diagnostics`

## Phase 5 — Storytelling editor

### Date

2026-12-02 (continued 2026-12-03)

### Status

Complete.

### Actions performed

- Extended admin types with `AdminProjectWrite`/`AdminProjectPatch`, option constants, and section/gallery types.
- Extended the admin API client with `getAdminProject`, `createProject`, `updateProject`, and `deleteProject`.
- Added reusable editor primitives (`Field`, inputs, `IconButton`) and list editors for technologies, links, gallery images, and story sections (rich-text/gallery/links/quote/custom) with add/remove/reorder controls.
- Added `ProjectEditorForm` covering all project fields, payload cleaning (empty rows stripped, dates converted), Zod issue surfacing, dirty-state `beforeunload` warnings, and create/edit modes.
- Added `/console/projects/new` and `/console/projects/[slug]` routes; the edit page includes publish/unpublish/archive/visibility/delete lifecycle actions with delete confirmation.
- Dashboard gained a "New project" button and per-project "Edit" links.
- Wrapped `AdminShell` in `<Suspense>` to satisfy the Cache Components rule for `usePathname`.
- Backend: extended `QuestionRepository` contract + Mongo implementation with template CRUD (`listAll`, `findByKey`, `insert`, `update`, `remove`, `countAll`) and project answers (`listForProject`, `upsert`, `remove`); added admin validators (`questionKeySchema`, template write/patch/query schemas — base object split from `.refine()` because Zod v4 forbids `.omit()` on refined schemas), `admin-questions.usecase.ts`, `admin-questions.controller.ts`, and routes under `/api/admin/questions/templates` + `/api/admin/projects/:slug/answers`.
- Added `admin-questions.test.ts` — 36 tests across 6 suites covering template CRUD, validation, status filtering, and project answers; all fakes updated for the extended repository contract.
- Admin frontend: question-template management page (`/console/questions`) with status filter, create/edit form, and confirm-delete; `ProjectAnswersEditor` on the project edit page for published-template answers; "Questions" nav link; duplicate workflow via `/console/projects/new?from=slug` + `NewProjectLoader` prefill.
- Added `/console/projects/[slug]/preview` — saved-state draft preview reusing the public `ProjectSections`/`ProjectAnswers` renderers, with status/visibility banner and links back to editor and public page.
- Public frontend now consumes the real API: `lib/public-api.ts` server fetchers (`"use cache"` + `cacheLife("minutes")`, `NEXT_PUBLIC_API_URL` base, graceful null-on-failure); `lib/projects.ts` re-exports; landing, archive, and detail pages are async and render `sections`/`answers` via new `ProjectSections.tsx` (rich-text, gallery, links, quote, custom — empty types skipped; all content is React-escaped text, no HTML injection).
- Next.js 16 Cache Components adjustments: removed `generateStaticParams` (build fails when API unreachable) and `dynamicParams`; `/` and `/projects` prerender with 1m revalidate; `/projects/[slug]` wraps `params`+fetch in `<Suspense>` (PPR) since `params` is runtime data; `publishedAt` normalized to `""` and rendered defensively.

### Verification

- Backend `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` — 36 question tests + all prior suites pass.
- Live Atlas smoke test (2026-12-03): created `orbit-saas` via admin API with 3 story sections, published it, created `biggest-challenge` question template + project answer; public API returns sections and the answer with resolved label; `http://localhost:3000/projects/orbit-saas` renders title, sections, and Q&A end-to-end.
- Frontend `npx next typegen`, `npm run typecheck`, `npm run lint`, `npm test` (3 tests — page test mocks `@/lib/projects` and awaits the async server component), `npm run build` — passed; `/` and `/projects` static with 1m revalidate, `/projects/[slug]` partially prerendered.

### Pending work

- Theme studio (Phase 6); public theme token application on project pages.
- Seed/default question templates for fresh environments.
- On-demand cache invalidation (`revalidateTag`) when admin publishes/edits content.

### Relevant commits

- `79a7436` — `feat(backend): extend question repository with admin operations`
- `a5e724b` — `feat(backend): expose admin question template and answer APIs`
- `f50b41a` — `feat(admin): add storytelling project editor`

## Phase 6 — Theme studio

### Date

2026-12-03

### Status

Complete.

### Actions performed

- Extended `ThemeRepository` contract with admin operations (`listAll`, `findBySlug`, `insert`, `update`, `deleteBySlug`) plus `ThemeWrite`/`ThemePatch` types; Mongo implementation enforces singleton `isDefault`/`isActive` flags and bumps `version` on every update.
- Aligned `ThemeTokens` optional props and `ThemePatch` fields with `| undefined` for `exactOptionalPropertyTypes`.
- Added theme validators (`themeWriteSchema`, `themePatchSchema`, `themeSlugParamsSchema`) with hex-color validation (#rgb/#rrggbb/#rrggbbaa) for all eight color tokens.
- Added `admin-themes.usecase.ts` — CRUD, publish/unpublish/archive lifecycle (archive/unpublish clear active+default flags), published-only guards for activate/default, slug-suffixed duplication (`-copy`, `-copy-2`, …) as draft.
- Added `admin-themes.controller.ts` and `/api/admin/themes` routes (list, create, detail, patch, delete, publish, unpublish, archive, default, activate, duplicate) behind auth + origin guards.
- Added `admin-themes.test.ts` (9 tests) covering auth, validation, CRUD, lifecycle transitions, singleton flags, unpublished guards, duplication, and deletion; updated theme fakes in all existing test files.
- Admin frontend: `/console/themes` list (status/active/default badges, palette swatches, lifecycle actions), `/console/themes/new`, `/console/themes/[slug]` editor — `ThemeEditorForm` with per-token color picker + hex input, optional typography fields, smooth-scroll toggle, and a live swatch preview that updates as tokens change.
- Project editor `themeSlug` field replaced with a published-themes dropdown (empty = active/default theme).
- Public theme delivery: `getActiveTheme()` cached fetcher; `ThemeStyle` component emits sanitized `:root` CSS-variable overrides (colors → existing Tailwind vars, derived `--glow`, typography via `.font-display`/`body`/`--font-geist-mono` rules, `scroll-behavior` for smoothScroll). Applied site-wide in `(public)/layout.tsx` and per-project in the detail route (project's resolved theme wins by DOM order).
- Added a discreet `console` link in the public footer pointing at `/console/login` (low-contrast, `tabIndex={-1}`).

### Verification

- Backend `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` — 7 suites, 45 tests passed.
- Live Atlas verification (2026-12-03): created `midnight` theme via admin API → publish → activate; `/api/public/themes/active` returns it; `localhost:3000/` HTML contains `data-theme="midnight"` with overridden `--background`/`--primary` after the 1-minute cache window.
- Frontend `npx next typegen`, `npm run typecheck`, `npm run lint`, `npm test` (3 tests), `npm run build` — passed; theme routes added (`/console/themes` static, `[slug]` PPR).

### Pending work

- Theme drafts do not leak to public output (enforced by published-only public queries); on-demand `revalidateTag` invalidation when themes change.
- Phase 7 performance/resilience and Phase 8 audit remain.

### Relevant commits

- `2655a6e` — `feat(backend): add admin theme management API`
- `2afb4c1` — `feat(themes): add theme studio UI and public theme application`

## Phase 7 — Performance and resilience

### Date

2026-12-03

### Status

Complete.

### Actions performed

- Public list endpoints now paginated: `getPublicProjectsPage(cursor?)` fetches 24 items per page via `/api/public/projects`; landing featured section uses the dedicated `/projects/featured?limit=` endpoint instead of downloading the whole collection.
- `ProjectExplorer` accepts `nextCursor` and appends pages on demand via `lib/public-api-client.ts` (`fetchPublicProjectsPage`, 8s timeout, direct browser fetch — CORS already allows the frontend origin); filters apply to all loaded items, counts show "loaded" totals, and load failures surface an inline retry hint.
- `apiGet` gained an 8s `AbortSignal.timeout` and one retry (300ms backoff) for network errors/5xx; 4xx returns null immediately without retrying.
- Admin client `adminRequest` gained a 15s timeout.
- Backend cache headers: public GETs send `Cache-Control: public, max-age=30, stale-while-revalidate=120`; all `/api/admin` responses send `Cache-Control: no-store` (applied before auth guards so even errors are marked uncacheable).
- `ApiConnectionIndicator` health-checks on mount, on `online`/`offline` events, and via polling: 10s retry while disconnected, 30s heartbeat while connected so a backend outage is detected even though the browser stays online.
- Empty/error states on public pages remain the safe fallback when the API is unreachable; `"use cache"` + 1m `cacheLife` keeps last-good content across requests.

### Verification

- Backend `npm run typecheck`, `npm run lint`, `npm test` — 45 tests passed.
- Live checks: `Cache-Control` headers confirmed on public (public/max-age=30/swr) and admin (no-store) responses; `/projects` renders API data; theme override still active.
- Frontend `npx next typegen`, `npm run typecheck`, `npm run lint`, `npm test` (3 tests), `npm run build` — passed; `/` and `/projects` remain static with 1m revalidate.

### Pending work

- Cursor pagination is exercised only when >24 published projects exist (currently 1); logic covered by contract, not yet by a large live dataset.
- Phase 8 final audit and Phase 9 deployment remain.

### Relevant commits

- `4e98b2c` — `feat: add pagination, caching, and resilience for public APIs`

## Phase 8 — Final quality and security audit

### Date

2026-12-03

### Status

Complete.

### Actions performed

- Full security review across auth, cookies, CSRF/origin checks, CORS, rate limits, injection, XSS, URL validation, and secret exposure — documented in `docs/SECURITY.md`.
- `npm audit`: production dependencies clean (0 vulnerabilities) on both apps; 18 moderate dev-only advisories in the Jest/glob/minimatch chain accepted and documented (no non-breaking fix).
- Added baseline security headers middleware to the API (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`); verified `x-powered-by` already disabled.
- Accessibility/responsive review: skip link, landmarks, labels, alt-text plumbing confirmed; gallery alt noted as editor-supplied.
- Performance review confirmed: static prerender + 1m revalidate on listing pages, PPR detail, lazy hero, cursor pagination, timeouts/retry, no polling.
- All tests executed and passing: backend 45 tests / 7 suites; frontend lint/typecheck/3 tests/build.
- Audit findings and deferred items recorded in `docs/AUDIT.md`.

### Verification

- Backend `npm run typecheck`, `npm run lint`, `npm test` — 45 tests passed after header middleware.
- Live header verification on running dev server.

### Pending work

- Phase 9 deployment: Vercel frontend, Render backend, Atlas network config, Cloudinary, production env vars, deploy/rollback docs.
- Rotate Atlas DB password and admin password before production.

### Relevant commits

- `1bfebbb` — `docs+sec: complete phase 8 quality and security audit`

## Phase 9 — Deployment (preparation)

### Date

2026-12-03

### Status

In progress — all repository-side artifacts complete; live deployment pending user accounts/secrets.

### Actions performed

- `backend/render.yaml` — Render blueprint: Node runtime, `npm ci && npm run build`, `node dist/main.js`, health check `/api/health`, `NODE_ENV=production`, all secrets as `sync: false` dashboard prompts.
- `docs/DEPLOYMENT.md` — full runbook: pre-deploy checklist (credential rotation, secret generation), Atlas network access, Render env vars table, Vercel env vars, Cloudinary notes, production verification checklist, per-service rollback procedures, ops notes.
- Verified readiness: `PORT` env-driven (Render-compatible), `/api/health` endpoint exists, backend `.env.example` covers all env-schema vars, frontend `NEXT_PUBLIC_API_URL` is the only required frontend var.

### Pending work (requires user accounts)

- Atlas: add `0.0.0.0/0` to Network Access for Render's dynamic IPs.
- Render: create blueprint deploy, fill env vars.
- Vercel: import repo (root `frontend`), set `NEXT_PUBLIC_API_URL`.
- Rotate Atlas password + admin password before go-live.
- Post-deploy verification checklist in `docs/DEPLOYMENT.md` §5.

### Relevant commits

- `a80504a` — `chore(deploy): prepare phase 9 deployment artifacts`

## Phase 9 — Production readiness verification

### Date

2026-12-03

### Status

Complete for verification and repository-side fixes. Live deployment already existed and was verified end to end; remaining items require user account actions (secret rotation, Atlas hardening).

### Deployment state discovered

- Frontend live on Vercel: `https://shanubuildfolio.vercel.app` (root directory `frontend`, `NEXT_PUBLIC_API_URL` → Render).
- Backend live on Render: `https://shanubuildfolio.onrender.com` (`/api/health` → 200, CORS origin = Vercel domain, security/cache headers confirmed).
- MongoDB Atlas cluster live; diagnostics report `database: connected`, `environment: production`.
- Admin UI calls the API through the Next.js `/api-proxy/*` rewrite so auth cookies are first-party.

### Actions performed

- Reconciled all docs against the actual codebase: Phase 4 was fully implemented (plan checkboxes were stale), README still claimed "Phase 1" status.
- **Bug found and fixed:** the refresh cookie was scoped to `Path=/api/admin/auth`, but all browser admin traffic flows through `/api-proxy/admin/*`, so browsers never sent `pu_rt` — sessions silently expired after the 15-minute access token. `AUTH_REFRESH_COOKIE_PATH` env var added (default `/api/admin/auth`); `render.yaml` sets `/api-proxy/admin/auth`; local `backend/.env` updated for dev parity. Verified live: proxied refresh returned 401 before the fix.
- Extended `requireAllowedOrigin` to auth endpoints (login/refresh/logout) — previously only protected routes were origin-checked; cross-site POSTs could rotate sessions or attempt login CSRF.
- `loadEnv` now requires `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` (≥32 chars) when `NODE_ENV=production`; new env test added.
- `render.yaml`: `plan: free` (matches docs' $0 tier; comment corrected), `NODE_VERSION=22`, `AUTH_REFRESH_COOKIE_PATH` documented; backend `engines.node >=20`.
- Added `frontend/app/sitemap.ts` (static routes + published project slugs, 5m revalidate, graceful fallback) and `frontend/app/robots.ts` (disallow `/console`, reference sitemap); `NEXT_PUBLIC_SITE_URL` documented.
- `docs/OPERATIONS.md` created (diagnostics, monitoring, cold start, rollback, secret rotation).

### Verification executed (live production)

Public:

- `GET /` , `/projects`, `/projects/phase9-verify` on Vercel → 200; project title and story-section body present in HTML.
- Public API: project list/detail/featured/themes-activate/categories/technologies → 200 with correct DTOs; security headers (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) and `Cache-Control: public, max-age=30, stale-while-revalidate=120` on GETs; `no-store` on `/api/admin`.
- Unauthenticated `/api/admin/diagnostics` → 401; bad login → 401 `INVALID_CREDENTIALS`.

Admin (via Vercel proxy, real session):

- Login → httpOnly `pu_at`/`pu_rt` cookies; `/auth/me` → 200; `/diagnostics` → ok/connected with metrics.
- Created draft project `phase9-verify` → public detail 404 (draft invisible).
- PATCH title → 200; created `phase9-check` question template + project answer.
- Publish → public API 200 with sections/answers/theme; Vercel page rendered title + section body.
- Visibility `private` while published → public 404; restored `public` → 200.
- Unpublish → public 404.
- Theme lifecycle: created `phase9-theme` → publish → activate (`/api/public/themes/active` switched) → re-activated `foundry` → deleted test theme (204).
- Logout → refresh token revoked server-side (direct-backend refresh → 401).
- Cleanup: test project, answer, and question template all deleted; active theme restored to `foundry`. No test residue remains.

### Tests executed

- Backend: `npm run typecheck`, `npm run lint`, `npm test` — 7 suites / 46 tests pass.
- Frontend: `npm run typecheck`, `npm run lint`, `npm test` — 2 suites / 4 tests pass; `npm run build` — all routes compile, `/robots.txt` and `/sitemap.xml` generated.

### Issues discovered

- Refresh-cookie path bug (above) — **fixed in code; requires backend redeploy + `AUTH_REFRESH_COOKIE_PATH` env to take effect in production.**
- Render free-tier cold starts observed (~25s login during verification); frontend timeouts/retries absorb this.
- Cursor pagination still unexercised at scale (>24 published projects needed).
- `plan: starter` in the original render.yaml contradicted the documented $0 free tier — corrected to `free`.

### Pending work (requires user action)

- Redeploy backend so the cookie-path fix and origin-check hardening go live; confirm `AUTH_REFRESH_COOKIE_PATH=/api-proxy/admin/auth` is set on Render.
- Rotate Atlas DB password, JWT secrets, and admin password (all were used during development).
- Atlas hardening: dedicated least-privilege DB user, review `0.0.0.0/0` network access.
- Optional: upgrade Render plan off free tier to avoid cold starts; implement Cloudinary uploads.

### Relevant commits

- `a217406` — `fix(deploy): correct refresh-cookie path for proxied admin API`
- `1e62fd2` — `feat(seo): add sitemap and robots routes for production`

### Phase 9 addendum — admin change-password (2026-12-03)

- Added `POST /api/admin/auth/change-password` (auth + origin-checked): verifies current password, bcrypt re-hash (cost 12), updates `admin_users.passwordHash`, revokes all sessions. Validator requires new password ≥12 chars.
- Admin repository gained `updatePasswordHash`; lazy provider + all test fakes updated; 3 new auth tests (success+revocation, wrong current password, unauthenticated) — 49 backend tests pass.
- Console dashboard gained a **Security** section (current/new/confirm password form); on success all sessions are revoked so the admin signs in again.
- Frontend typecheck/lint/4 tests/build pass.
- Note: `next build` prerender of `/projects/[slug]` can time out when the Render free-tier API is asleep (cold start); warm the API (`/api/health`) before building, or expect a retry.
- Commit: `8ea26e1`.

### Phase 9 addendum — admin toast notifications (2026-12-03)

- Added `frontend/components/admin/toast.tsx`: lightweight `ToastProvider` + `useToast` (success/error/info, auto-dismiss, fixed bottom-right stack), mounted in `(admin)/layout.tsx` so every console page is covered.
- Wired success/error toasts into all admin action handlers: dashboard (project publish/visibility/delete, password change), project edit page and `ProjectEditorForm` (save/publish/unpublish/preview flows), `questions-client` (create/update/delete), `themes-client` and `edit-theme-client` (publish/activate/default/unpublish/archive/delete/duplicate), `ThemeEditorForm` (create/update submit), `ProjectAnswersEditor` (save).
- Inline error text is retained alongside toasts — toasts are additive feedback, not a replacement.
- Frontend typecheck/lint/4 tests/production build all pass.
- Commit: `912e3b8`.

### Phase 9 addendum — delayed public API unavailable state (2026-12-04)

- Updated `ApiConnectionIndicator` so early health-check failures show a quiet `Reconnecting API` state instead of immediately exposing Retry.
- While disconnected, the footer retries `/api-proxy/health` every 10 seconds and keeps the amber reconnecting indicator; after 2 continuous minutes it switches to `API unavailable`, shows `Still unable to reach the API.`, and exposes the manual Retry button.
- Successful health checks reset the disconnected timer and return the footer to `API connected`.
- Added Jest coverage for the quiet retry window, the 2-minute unavailable threshold, and automatic recovery.
- Updated `docs/OPERATIONS.md` to document the footer health-check behavior.
- Frontend typecheck/lint/6 tests/production build all pass.

### Phase 9 addendum — security page + login toast (2026-12-04)

- Moved the change-password form out of the dashboard into a dedicated `/console/security` page (`security-client.tsx` + `page.tsx` under the `(dashboard)` group, so it keeps the admin auth guard). Added a **Security** link to the `AdminShell` nav.
- Login failures now also fire an error toast (`LoginForm.tsx`); successful login still redirects immediately.
- Public pages intentionally have no toasts — they are read-only (search/filter is client-side, load-more and the API indicator already show inline status).
- Frontend typecheck/lint/production build pass; `/console/security` route verified in build output.

### Phase 9 addendum — theme library expansion + version semantics (2026-12-04)

- Added five published themes to MongoDB: `noir`, `porcelain`, `blueprint`, `terminal`, and `graphite`. They are available through admin/public theme APIs but are not active or default; Foundry remains the active/default theme.
- Verified `/api/public/themes/{slug}` returns `200` for all five new themes and `/api/public/themes/active` still resolves to Foundry.
- Theme `version` now increments only when editable content changes (`name`, `description`, or `tokens`). Publish/unpublish/archive/activate/set-default update lifecycle flags without changing `v`.
- Added backend coverage asserting content edits bump the version while lifecycle actions keep it stable.
- Updated `docs/ARCHITECTURE.md` with the theme version semantics.
- Backend typecheck/lint/49 tests pass; frontend typecheck/lint/6 tests/production build pass.

## Phase 10 — Production release finalization & hardening

### Date

2026-12-04 · Branch: `feature/phase-10-production-hardening` · Base: `main` @ `2cef150` (Phase 9 merged via PR #3)

### Git / release inspection

- `main` fast-forwarded to `origin/main` (`2cef150`); all Phase 9 commits confirmed merged via PR #3.
- Working tree was clean; no uncommitted work; no `.env` files tracked (`git ls-files` verified).
- Separate `portfolio` repository untouched.

### Live production verification (executed 2026-12-04)

Backend `https://shanubuildfolio.onrender.com` · Frontend `https://shanubuildfolio.vercel.app`

| Check | Result |
| --- | --- |
| `GET /api/health` | 200 `{"status":"ok"}` (warm ~0.66s incl. TLS) |
| Refresh-cookie fix deployed | Confirmed — `pu_rt` `Set-Cookie` shows `Path=/api-proxy/admin/auth; HttpOnly; Secure` |
| Login via `/api-proxy` | 200; `pu_at` (`Path=/`, `Max-Age=900`) + `pu_rt` (`Max-Age=604800`) set |
| `/auth/me`, `/diagnostics` | 200 authenticated; diagnostics reports `environment: production`, `database: connected` |
| Refresh rotation | 200; new token pair issued; `pu_at`/`pu_rt` values rotated |
| Refresh-token reuse | Replayed pre-rotation `pu_rt` → 401 `AUTH_SESSION_EXPIRED`; current session unaffected |
| Access-token expiry survival | After 16.5 min idle: `/auth/me` → 401 (expired), `/auth/refresh` → 200, `/auth/me` → 200 — session persists through proxied refresh |
| Logout | 200; post-logout refresh and `/auth/me` → 401 (server-side revocation verified) |
| Login rate limit | 11th bad attempt in window → 429 (limit 10/15min per IP+email) |
| Origin enforcement | `Origin: https://evil.example.com` on login/refresh/logout → 403 `FORBIDDEN_ORIGIN` |
| Unauthorized admin access | Anonymous `/api-proxy/admin/auth/me` → 401; forged `pu_at` → 401 |
| Change-password guard | Wrong current password → 401 `INVALID_CREDENTIALS` (no mutation) |
| Public API headers | `Cache-Control: public, max-age=30, stale-while-revalidate=120`; CORS origin locked to Vercel; security headers present |
| `robots.txt` / `sitemap.xml` | 200; sitemap lists `/`, `/projects`, `/projects/orbit-saas`; robots disallows `/console` |
| `/console/security` | 200 (admin-guarded client route) |

### Code changes (this branch)

- `auth-cookies.ts`: production `SameSite` tightened `None` → `Lax`. All admin traffic is same-origin via the `/api-proxy` rewrite, so `Lax` suffices and adds CSRF defense-in-depth. **Requires backend redeploy to take effect.**
- `app.ts`: `app.set('trust proxy', 1)` — Render fronts the service with one proxy hop; without it `req.ip` is the load-balancer IP and IP-based rate limiting keys on the proxy, not the client.
- `error.middleware.ts`: unexpected (non-`AppError`) exceptions are now logged via `console.error` before the generic 500 response — previously silent, hurting incident response.
- `database.provider.ts`: `MongoClient` `serverSelectionTimeoutMS: 5000` so a hung Atlas connection fails fast instead of holding requests for the 30s driver default (frontend timeout is 8s).
- `admin-auth.test.ts`: rate-limit test given a 30s timeout — 11 sequential bcrypt(cost-12) comparisons exceed Jest's 5s default on slower machines.

### Performance measurements (live, warm)

| Endpoint | Time |
| --- | --- |
| `/api/public/projects?limit=24` | ~0.96s |
| `/api/public/projects/featured?limit=4` | ~0.36s |
| `/api/public/projects/orbit-saas` | ~1.60s |
| `/api/public/themes/active` | ~0.38s |
| `/api/public/questions/templates` | ~1.23s |
| `/api/public/categories` | ~1.24s |
| `/api/public/technologies` | ~1.20s |
| Frontend `/` (Vercel, prerendered) | ~0.46s |

Render free-tier + Atlas M0 latency; frontend `"use cache"` + `cacheLife` and public `stale-while-revalidate` absorb it. Detail/aggregate endpoints are the slowest (~1.2–1.6s) — acceptable at current scale; revisit if p95 grows.

### Outstanding / deferred

- Cursor pagination still unexercised at scale (only 2 published projects live; need >24 to test load-more end-to-end).
- Atlas hardening is manual: dedicated least-privilege DB user, `0.0.0.0/0` network access review — checklist in `docs/DEPLOYMENT.md` §1.
- Secrets rotation (Atlas password, JWT secrets, admin password) still pending — all were used during development.
- Cloudinary uploads deferred; implementation plan in `docs/CLOUDINARY.md`.
- Lighthouse/Core-Web-Vitals pass on production not run (manual).
- Backend redeploy required for the `SameSite=Lax` hardening in this branch.

### Phase 10 continuation (2026-12-04, second session)

Git: `main` fast-forwarded to `27c08d7` (PR #4 merge); branch `feature/phase-10-production-hardening` recreated from `main` for remaining work. Working tree clean; `.env` files untracked.

#### Backend redeploy — verified live, no manual action needed

Render auto-deployed the PR #4 merge. Login probe against `https://shanubuildfolio.vercel.app/api-proxy/admin/auth/login` returned `SameSite=Lax` on both `pu_at` and `pu_rt`, `pu_rt` `Path=/api-proxy/admin/auth`, `HttpOnly; Secure`. Admin CRUD exercised successfully post-deploy, so sessions work under the new cookie policy. The "pending redeploy" item is closed.

#### Cursor pagination — verified at scale (live)

26 temporary published projects (`p10test-01`…`p10test-26`, `displayOrder` 90001–90026, `isFeatured: false`) were created via the admin API, the public list was paged with `limit=12` until `nextCursor` was null, then all fixtures were deleted.

| Check | Result |
| --- | --- |
| Total published+public during test | 28 (2 real + 26 fixtures) across 3 pages |
| Duplicate slugs across pages | none |
| Missing slugs | none |
| Ordering | fixtures sorted last, ascending `displayOrder` |
| `category=experimental` filter | 27 items (1 pre-existing + 26 fixtures) |
| `technology=PaginationProbe` filter | exactly 26 |
| `q="Phase10 Pagination Test"` search | exactly 26 |
| `featured?limit=4` | 1 item, no fixture leakage (featured query is `isFeatured`-scoped, not full-collection) |
| Cleanup | 26/26 deleted; public total back to 2; zero leftovers |

#### Local verification (this branch, `main` @ `27c08d7`)

- Backend: `typecheck` ✓, `lint` ✓, `npm test` — 7 suites / 49 tests ✓
- Frontend: `typecheck` ✓, `lint` ✓, `npm test` — 3 suites / 6 tests ✓, `npm run build` ✓ (all routes prerender/PPR as designed)

#### Live frontend spot-checks

`/`, `/projects`, `/projects/orbit-saas`, `/console`, `/console/security`, `/console/login`, `/robots.txt`, `/sitemap.xml` — all HTTP 200 (0.4–1.6s incl. TLS).

#### Lighthouse (production, lab run, headless Chrome)

| Category | Score |
| --- | --- |
| Performance | 52 |
| Accessibility | 96 |
| Best practices | 100 |
| SEO | 100 |

Field metrics (lab, throttled): FCP 1.3s · **LCP 4.2s** · **TBT 4,270ms** · CLS 0 · SI 5.2s.

Top diagnostics: main-thread work 12.6s / JS bootup 5.9s (Three.js + GSAP bundles), max potential FID 1,760ms, unused JS ~134KiB, one color-contrast a11y finding, missing source maps. CLS is perfect; the cost is JS execution on the hero/explorer. Recorded as a performance finding — optimization deferred (measure-first done; hero lazy-loading and bundle splitting are the candidate fixes, not blind tweaks).

#### Still outstanding (manual / deferred)

- Atlas least-privilege user + network-access review; secrets rotation — checklists in `docs/DEPLOYMENT.md` §0/§1 (requires user action).
- Cloudinary uploads deferred (`docs/CLOUDINARY.md`).
- Performance findings above (LCP/TBT/color-contrast) — candidates for a future optimization pass.
- Frontend deploy commit SHA not independently verifiable without Vercel access; auto-deploy from `main` inferred from route checks.

### Phase 11 — Cloudinary media studio (2026-12-04)

Git: `main` fast-forwarded to `9c6ddd6` (PR #5 merge — Phase 10 complete); branch `feature/phase-11-cloudinary-media` created from `main`. Working tree clean at start.

#### What was built

- **Backend** (`cloudinary@2.11.0` added):
  - `providers/cloudinary.provider.ts` — `MediaProvider` abstraction over the official SDK: `api_sign_request` for signatures, `uploader.destroy` (`resource_type: 'image'`, `invalidate`) for deletion; credentials read lazily from env; `MEDIA_NOT_CONFIGURED` when `CLOUDINARY_*` absent.
  - `POST /api/admin/uploads/signature` — admin auth + router-wide origin check + 30/hr per-admin rate limit; optional `projectSlug` → folder `pu/<slug>` (or `pu`); server timestamp + UUID public ID; signs `timestamp, folder, public_id, allowed_formats`; returns apiKey/cloudName/signature only.
  - `DELETE /api/admin/uploads` — public ID in validated JSON body (slashes make route params awkward); regex `^pu/[A-Za-z0-9/_-]{1,190}$` + `..` rejection; `listMediaReferences` Mongo query blocks deletion on `409 MEDIA_IN_USE` when a published project or any project other than `projectSlug` references the asset; missing assets → 404; provider failures → 502.
  - Gallery items gained optional `publicId` through entity → Zod → Mongo mapper → repository; external `https?` URLs still valid.
- **Frontend**:
  - `lib/media.ts` — MIME/ext whitelist (JPEG/PNG/WebP/GIF/AVIF), 5 MB cap, `f_auto,q_auto,w_1600` delivery-URL builder, XHR uploader with progress/abort.
  - `components/admin/editor/media-gallery-editor.tsx` — drag-and-drop + picker, previews, progress bar, alt/caption, reorder, confirmed delete (calls admin API for `publicId` items), external-URL add; empty states and toasts match existing admin design.
  - `ProjectEditorForm` — submit disabled during upload; `cleanSections` preserves `publicId`.
- **Docs**: CLOUDINARY.md rewritten as implementation reference; ARCHITECTURE/SECURITY/PLAN/DEPLOYMENT/README updated; `backend/.env.example` already documented the `CLOUDINARY_*` placeholders.

#### Verification (local)

- Backend: `typecheck` ✓, `lint` ✓, `npm test` — 8 suites / **66 tests** ✓ (17 new: signature shape + secret exclusion, slug/folder rules, unconfigured 503, namespace + traversal rejection, published/other-project 409, editing-project allowance, 404/502 mapping, route-level 401/403/429).
- Frontend: `typecheck` ✓, `lint` ✓, `npm test` — 4 suites / **17 tests** ✓ (11 new: file validation, URL transform, reorder, delete flows), `npm run build` ✓.
- Prettier `--check` flags all backend files repo-wide (pre-existing style drift; not enforced — left unchanged to keep the diff clean).

#### Live Cloudinary verification (local, 2026-12-04)

Real credentials configured in `backend/.env` (`CLOUDINARY_CLOUD_NAME=vgembalk`). Verified against the running local API + live Cloudinary account:

- Admin login → `POST /uploads/signature` returned a real SDK signature for folder `pu/demo-project`.
- Direct signed upload of a test PNG to `api.cloudinary.com` succeeded → `secure_url` + `public_id` `pu/demo-project/<uuid>`.
- `DELETE /api/admin/uploads` destroyed the asset (`{"deleted":true}`); repeat call → `404 MEDIA_NOT_FOUND` (idempotent).
- Tampered signature rejected by Cloudinary (`Invalid Signature`) — signing is enforced, not just accepted.
- Test asset fully removed from Cloudinary; nothing left behind.

Frontend addition same session: upload preview card (object-URL thumbnail + progress bar + cancel via `AbortController`/`UploadCancelledError`) in `MediaGalleryEditor`; lint/typecheck/tests green (17 frontend tests).

#### Still outstanding

- Render env vars `CLOUDINARY_CLOUD_NAME`/`API_KEY`/`API_SECRET` must be set manually for production (checklist in `docs/DEPLOYMENT.md` §4) — deployment not performed per phase restrictions; production upload path unverified until then.
- 5 MB cap is client-side only; Cloudinary has no per-upload byte parameter — plan-level limits are the server-side backstop (documented in CLOUDINARY.md).
- Deleting an uploaded asset that is still referenced by the *saved* version of the project being edited is allowed by design (the `projectSlug` exemption); the admin must save the project afterwards or the public page shows a broken image until then.

### Phase 11 addendum — change-password visibility toggle (2026-12-04)

- `security-client.tsx`: extracted a `PasswordField` component with a per-field show/hide toggle (`lucide-react` `Eye`/`EyeOff`, `aria-label`/`aria-pressed`, `type` switches `password`↔`text`). Applied to current/new/confirm password inputs on `/console/security`.
- Verification: frontend `typecheck` ✓, `lint` ✓.
- Commit: `be59e45` — `feat(admin): add show/hide toggle to change-password fields`.

### Phase 11 addendum — ALLOWED_ORIGINS for local frontend → deployed API (2026-12-04)

- Problem: browser → `localhost:3000/api-proxy/*` → Next rewrite forwards the `Origin: http://localhost:3000` header to the API; the backend only allowed `FRONTEND_URL`, so local frontend → Render backend failed CORS / `403 FORBIDDEN_ORIGIN`.
- Backend: new `ALLOWED_ORIGINS` env (comma-separated) merged with `FRONTEND_URL` via `config/allowed-origins.ts`; used by both `cors()` and `requireAllowedOrigin` (host comparison preserved). Default unchanged — no security regression.
- Frontend: `frontend/.env` `NEXT_PUBLIC_API_URL` switched to `http://localhost:4000` (local default); `.env.example` documents the Render toggle. Restart `next dev` after changing it.
- Render: to let a local frontend use the deployed API, set `ALLOWED_ORIGINS=http://localhost:3000` in the Render dashboard (triggers redeploy) — manual step, not performed.
- Tests: new case covers `ALLOWED_ORIGINS` acceptance; backend typecheck/lint/8 suites/67 tests green. Test suites relocated to `src/__tests__/` (import paths updated).

### Phase 11 addendum — staged uploads + live verification (2026-12-04)

- UX change: file pick/drop now only **stages** local previews (multi-file, object URLs); Cloudinary upload happens only on explicit "Upload to Cloudinary" per image or "Upload all". Discard never calls the API; failures stay staged for retry; form submit locked while staged/in-flight. Commit `e50e29e`.
- Live verification against real Cloudinary account (`vgembalk`) via local backend: signature → direct upload → `pu/demo-project/` asset visible in Media Library → authenticated delete → idempotent `404`; tampered signature rejected by Cloudinary. Test asset left in library for manual inspection, then deletable via admin/API.
- Builds: backend `tsc` ✓, frontend `next build` ✓ (18 routes).

### Phase 12 — Advanced project storytelling engine (2026-12-04)

Git: `main` fast-forwarded to `2692072` (Phase 11 merge); branch `feature/phase-12-storytelling` created from `main`. Working tree clean at start.

#### What was built

- **Schema (hybrid)**: new optional `story` field on project documents.
  - Fixed: `timeline[]` milestones (title/description/date/category/status/technologies/images/links), `architecture` (8 optional areas + diagrams), `journey` (8 optional Q&A fields), `metrics[]` (free-form label/value), `versions[]` (version/title/date/changelog lists/media).
  - Dynamic: `blocks[]` — 13 typed content blocks (text, heading, image, gallery, video, code, quote, callout, timeline, architecture, feature, comparison, link) as a discriminated union.
  - Config: `sectionOrder[]` + `hiddenSections[]` over 6 renderable sections.
- **Backend**: `entities/story.entity.ts`; `story` plumbed through entity → Zod (`storySchema`, per-type block validation, ISO date regex) → controller → usecase → Mongo mapper (lenient, drops empty collections) → public DTO. No new endpoints — rides existing project write/detail.
- **Media safety**: repository `save()` now flattens every `publicId` in the document into `mediaRefs[]`; `listMediaReferences` checks it plus the legacy `sections.images.publicId` path, so Cloudinary deletes stay guarded for story media.
- **Frontend public**: `components/projects/story/` — `ProjectStoryView` (ordered sections, hidden-section filtering, empty-section suppression, anchor nav) + `story-blocks.tsx` (all 13 block renderers: YouTube/Vimeo embeds, code blocks, callouts, mini-timelines, comparison tables). Wired into `/projects/[slug]` and the admin preview.
- **Frontend admin**: `components/admin/ProjectStoryEditor.tsx` — section order/visibility, journey fields, milestone cards (reuses Technologies/Links/MediaGallery editors), architecture fields + diagram uploads, 13-type block editor with reorder, metrics, versions; own "Save story" PATCH with client-side cleaning and zod issue surfacing.

#### Verification (local)

- Backend: `tsc --noEmit` ✓, `eslint` ✓, `npm test` — 9 suites / **81 tests** ✓ (14 new in `project-story.test.ts`: schema accept/reject, mapper round-trip + legacy null, use-case save/clear, public exposure incl. draft/unlisted rejection).
- Frontend: `tsc --noEmit` ✓, `eslint` ✓, `jest` — 4 suites / 20 tests ✓, `next build` ✓ (18 routes).
- Backward compatibility: `story` optional everywhere; old documents map to `story: null`; main project form PATCH preserves story (merge in `updateProject`).

#### Still outstanding

- Story editor lives on the project edit page only (create flow redirects there after save).
- Video blocks accept external URLs only (Cloudinary signature covers images); direct-file `<video>` and YouTube/Vimeo embeds supported.
- `mediaRefs[]` populates on next project save; pre-existing docs rely on the legacy query path until then.

### Phase 12 addendum — storytelling editor UX (2026-12-04)

- `ProjectStoryEditor`: milestone/metric/version/block items now render as collapsible cards with summary headers (e.g. "Milestone 2 · backend · completed · 2026-03-01", "Text — Hello world…"); new/empty items auto-expand, filled items collapse. Reorder/remove actions stay visible in the collapsed header.
- Unified save: `ProjectEditorForm` and `ProjectStoryEditor` are now `forwardRef` components exposing `submit()`/`save()`; the edit page header gained a "Save all" button that awaits the story PATCH first, then the form PATCH — sequential order required because project PATCHes replace the whole document and each re-reads existing state.
- Verification: frontend `tsc --noEmit` ✓, `eslint` ✓, jest 20/20 ✓, `next build` ✓.

### Phase 12 addendum — live browser verification (2026-12-04)

End-to-end verification against local dev servers (`localhost:3000`, Playwright browser preview + curl).

#### Setup

- Logged in as admin (`Shanu@projectworld.com`), PATCHed a demo story onto `orbit-saas` (journey answers, 5 timeline milestones, architecture text, 2 content blocks, metrics, versions), exercised `hiddenSections`, then restored it.

#### Results — all green

- **Public case-study page** (`/projects/orbit-saas`): all 6 sections render in admin-defined order with matching anchor nav (`#story-journey` → `#story-versions`); journey Q&A, 5-milestone timeline, architecture areas, blocks, metrics, and version history all display. Empty-section suppression confirmed on legacy projects without `story`.
- **Section visibility**: `hiddenSections: ["versions","metrics"]` removed both sections from nav and content on next fetch; restoring returned all 6. Next.js dev cache lag (~15–60s, `PUBLIC_CACHE_LIFE`) observed — expected, not a bug.
- **Admin editor**: collapsible cards show correct summaries and expand/collapse on click; "Save all" returned 200 for both story and project PATCHes; preview page (`/console/projects/orbit-saas/preview`) renders the saved story.
- **API**: `GET /api/public/projects/orbit-saas` returns full `story` subdocument; unauthenticated admin write → 401; invalid block type → 400.
- **Git**: branch `feature/phase-12-storytelling` pushed to origin (commits `5411dd6`, `1e9b97a`).

### Phase 13 — discovery backend API (2026-12-05)

Git: `main` fast-forwarded to `062e682` (Phase 12 merge); branch `feature/phase-13-project-discovery` created from `main`.

#### What was built (13.1–13.2)

- **Schema**: optional `approach` (`coded` | `ai-assisted` | `vibe-coded` | `hybrid`) and `complexity` (`simple` | `moderate` | `advanced`) on project documents; both nullable/absent for legacy docs. Year filter derives from `publishedAt` → `createdAt` fallback via `$expr`/`$year` (no migration needed). Categories double as project types; no separate tags field — technologies + story content cover keyword search.
- **Repository**: `explore()` (server-side filter/sort/page + `countDocuments` total), `listDiscoveryFacets()` (6 parallel aggregations), `getTechnologyOverview()` (count + categories + co-technologies + paged projects), `listPublishedForScoring()` (light projection, no N+1), `findPublishedBySlugs()`. Category/technology aggregations extracted into shared helpers.
- **Search**: case-insensitive escaped-regex `$or` across title/tagline/descriptions/technologies/category + Phase 12 story fields (journey, architecture, timeline, metrics, versions, blocks).
- **Technology matching**: multi-select with `any`/`all` modes via `$or`/`$and` of exact case-insensitive `technologies.name` matches.
- **Sorts**: latest, oldest, updated, title A–Z/Z–A (en collation strength 2), featured-first.
- **Endpoints** (all under `/api/public`, Zod-validated, public-visibility enforced):
  - `GET /projects/explore?q=&technology=&technologyMatch=&category=&status=&featured=&approach=&complexity=&year=&sort=&page=&limit=`
  - `GET /projects/filters`
  - `GET /projects/technology/:name?page=&limit=`
  - `GET /projects/:slug/related?limit=` (weighted scoring: shared tech ×4, category ×2, approach/complexity ×1; recency fallback to ≥3)
  - `GET /projects/compare?slugs=a,b,c` (2–3 unique public slugs)
- **Indexes** (`ensureIndexes`): `public_technologies`, `public_category`, `public_status`, `public_updated`, `public_approach`, `public_complexity`.
- **Admin**: `approach`/`complexity` accepted by `projectWriteSchema`/`projectPatchSchema` (nullish enums); entity flows through existing save/patch merge unchanged.

#### Verification (local)

- Backend `tsc --noEmit` ✓, `eslint` ✓, `npm test` — 9 suites / **92 tests** ✓ (11 new discovery cases: filter pass-through, defaults, invalid params, facets, technology 404, related ranking/exclusion, compare validation).
- Route ordering keeps `/projects/explore|filters|compare|technology/:name|:slug/related` ahead of `/projects/:slug`.

#### Still outstanding

- Explore/technology/compare frontend pages, related-projects UI, SEO/sitemap, admin form fields for approach/complexity.

### Fix — admin console mobile navigation (2026-12-05)

- `components/admin/AdminShell.tsx`: the admin nav links were wrapped in `hidden sm:flex`, so on small screens there was no way to reach `/console/questions`, `/console/themes`, or `/console/security` — users were stuck on the dashboard.
- Added a hamburger toggle (`sm:hidden`) that opens a dropdown panel under the header with all console links; the menu auto-closes on route change (state adjusted during render, per `react-hooks/set-state-in-effect`) and switches to an X icon when open. `aria-expanded`/`aria-controls` wired to the mobile nav.
- Refactored the four nav links into a shared `navLinks` array rendered by both the desktop nav and the mobile menu, keeping `aria-current` active-state logic identical.
- Verification: `eslint` ✓, `tsc --noEmit` ✓.

### Phase 13 — explore frontend, technology pages, related + compare (2026-12-05)

#### What was built (13.3–13.6, partial 13.7)

- **`/explore`**: server-rendered first page + `ExploreBrowser` client component. Debounced (350 ms) search synced to `?q=` via `router.replace`; filters/sort/page via `router.push` so back/forward works. URL state is the single source of truth (`useSearchParams`), serialized by shared `lib/explore-state.ts` — defaults omitted, invalid values dropped. Filter sidebar on desktop, toggle panel on mobile; ANY/ALL technology match toggle; active-filter chips with per-chip removal + clear-all; sort select (latest/oldest/updated/A–Z/Z–A/featured); numbered pagination; skeleton loaders, empty state, error state with retry; `<mark>` highlighting in result titles/taglines via new `highlightQuery` prop on `ProjectListItem`.
- **`/explore/technology/[name]`**: canonical technology pages — count, "often used with" co-technology chips, category chips, paginated projects (load-more), "open in explorer" deep link. `generateMetadata` + OG + canonical to the API-canonical technology name.
- **Related projects**: `RelatedProjects` section on `/projects/[slug]` — scored suggestions (shared technologies called out) with recency fallback; Phase 12 story untouched.
- **`/compare`**: `CompareExplorer` — picker with debounced project search (max 3, dedupe, no private data), side-by-side table (category/status/technologies/approach/complexity/dates/links/description; missing → "—"), add/remove/clear, copy-link sharing. Selection persists in `?projects=` URL + localStorage fallback; `AddToCompareButton` on project detail pages.
- **Admin**: `approach`/`complexity` selects in `ProjectEditorForm` basics (optional, discovery-filtered).
- **SEO**: `/explore` in header nav + sitemap; technology pages added to sitemap from live facets; `/compare` set `noindex`.
- **Tests**: `jest.setup.ts` gained a `matchMedia` stub (jsdom lacks it; gsap ScrollTrigger requires it). New suites: `explore-state.test.ts` (parse/serialize/round-trip/validation) and `explore-browser.test.tsx` (render, chips, clear-all, filter nav, debounce, empty + error/retry).

#### Verification (local)

- Frontend `tsc --noEmit` ✓, `eslint` ✓ (also fixed pre-existing `react-hooks/set-state-in-effect` violations by deriving state instead of sync setState in effects), `jest` — 6 suites / **36 tests** ✓, `next build` ✓ (21 routes; `/explore`, `/explore/technology/[name]`, `/compare` all prerender/PPR correctly under Cache Components).
- Backend `tsc`/`eslint`/`npm test` — 92 tests ✓ (previous commit).

#### Still outstanding

- Live browser verification against running backend/frontend.
- Manual related-project override in admin (optional per spec — not implemented; scoring is automatic).

### Phase 13 — live browser verification (2026-12-05)

Verified end-to-end against local backend (`:4000`, real MongoDB data: `orbit-saas`, `phase9-verify`) and frontend (`:3000`).

- `/explore`: renders 2 projects with filter sidebar, sort, pagination; filtered URL `?technology=Node.js` shows chip + correct results.
- `/explore/technology/node-js`: canonical tech page — "2 projects in the archive use Node.js", "often used with" co-technologies (Next.js, PostgreSQL), category chips, project cards.
- `/projects/orbit-saas`: Phase 12 story renders fully; "Related projects" section present (shared technologies called out); "Add to compare" button present.
- `/compare?projects=orbit-saas,phase9-verify`: side-by-side table renders both projects; missing `approach`/`complexity` shown as "—"; picker correctly shows no remaining projects (only 2 public projects exist); shareable URL selection works.
- API smoke: `/api/public/projects/facets`, `/explore`, `/technology/:name`, `/:slug/related`, `/compare` all 200 with real data.

Phase 13 complete. Remaining known limitation: manual related-project overrides in admin not implemented (spec marks optional; scoring is automatic).

### Phase 14 — portfolio analytics & visitor insights (2026-12-06)

#### What was built

- **Data model**: `analytics_events` (raw events, TTL via `expiresAt`), `analytics_sessions` (pseudonymous session rollup, TTL), `analytics_daily` (per-day/eventType/projectSlug/pagePath aggregates with unique-session counts — retained indefinitely). Indexes in `ensureIndexes`; hourly `runAnalyticsMaintenance` in `main.ts` backfills aggregate gaps (≤30 days/run) and purges expired raw events; manual trigger via admin API.
- **Ingestion**: `POST /api/public/analytics/events` accepts ≤20-event batches. Zod-validated, strict event-type allowlist (23 types), project slugs resolved against published projects only, metadata restricted to an allowlist of keys with control-char stripping and lowercased queries, bot UA filtering (missing/blocked UA dropped), dedicated rate limiter.
- **Frontend engine** (`lib/analytics/`): typed `trackEvent`/`trackPageView`, 5 s batched flush via `sendBeacon`→`fetch` fallback, flush on `pagehide`/`visibilitychange`, 30-minute inactivity session in localStorage, opt-out toggle in site footer (`pu-analytics-opt-out`).
- **Tracking integrations**: `AnalyticsTracker` in public layout classifies page views (page/project/explore/technology/compare) with path+query dedup; `TrackProjectClick` wrapper emits `project_card_clicked`/`related_project_clicked`/`search_result_selected` via event delegation; `TrackedExternalLink` maps link kinds to github/demo/external events; `AnalyticsSectionView` IntersectionObserver for details/story sections; ExploreBrowser diff-tracks filter/sort/pagination changes and debounced search submissions; ProjectExplorer, TechnologyProjectList, CompareExplorer, AddToCompareButton instrumented.
- **Admin APIs** (all `requireAdmin`): `/api/admin/analytics/overview|traffic|projects|discovery|engagement|events|daily`, `GET /export` CSV, `POST /maintenance`. Range presets today/7d/30d/90d/all/custom with UTC boundaries, `project`/`eventType` filters, paginated event list (session IDs never returned).
- **Dashboard** `/console/analytics`: period-delta stat cards, dependency-free SVG daily-traffic chart with table fallback, source/device/browser/landing distributions, session quality metrics, project performance table, search/technology/category/compare discovery insights, engagement breakdown, paginated raw-events browser, CSV export, maintenance runner. "Analytics" added to AdminShell nav.

#### Privacy decisions

- No IPs, raw user-agent strings, tokens, passwords, fingerprints, or PII collected. UA is parsed server-side into coarse device/browser categories only.
- Session ID is a random UUID stored in localStorage, rotated after 30 min inactivity; never exposed in API responses.
- Search queries lowercased, capped at 120 chars, control chars stripped; stored only as aggregate terms.
- Referrer reduced to hostname (www stripped); `source` derived as direct/referral.
- Raw events TTL-expire per `ANALYTICS_EVENT_RETENTION_DAYS` (default 90); daily aggregates are the long-term record.

#### Verification (local)

- Backend `tsc`/`eslint` ✓, `npm test` — 10 suites / **108 tests** ✓ (16 analytics cases: ingest validation, allowlist, bot drop, slug resolution, admin auth, overview/projects/discovery aggregation, date filters, retention purge, CSV export).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 7 suites / **47 tests** ✓ (11 new: consent opt-out, session rotation, batching/sendBeacon, discovery diff emission, pagination suppression, search metadata), `next build` ✓.

#### Known limitations

- Country/geo not collected (no privacy-safe source).
- Session duration approximated from session first/last-seen timestamps.
- `contact_link_clicked`/`cv_download_clicked` event types reserved — no such links exist on the site yet.
- Browser-level verification completed (see below).

#### Live API smoke (local backend :4000)

- `POST /api/public/analytics/events` valid batch → `202 {"accepted":2,"dropped":0}`.
- Invalid `eventType` → `400 VALIDATION_ERROR` with allowlist details.
- Bot user-agent (Googlebot) → `202 {"accepted":0,"dropped":1}`.
- `GET /api/admin/analytics/overview` unauthenticated → `401 AUTH_REQUIRED`.

#### Live browser verification (frontend :3000 + backend :4000)

- Homepage `/` → `page_view` events stored with session `cc329a7c…` (localStorage session confirmed in browser).
- `/explore` → `explore_visit` + `page_view`; `/projects/orbit-saas` → `project_view` (slug resolved server-side) + `page_view`; GitHub link click → `github_link_clicked` with `projectSlug=orbit-saas`; details-section IntersectionObserver → `project_details_opened`.
- `POST /api/admin/analytics/maintenance` → 7 daily aggregate docs upserted with correct per-type/project/unique-session counts; `aggregatesThrough` populated.
- `/console/analytics` renders live: stat cards (5 views, 2 sessions, 1 project view, 1 external click), daily chart, direct/desktop/chrome distributions, landing page `/`, session quality (avg 35s), Orbit project row, correct empty states.
- Footer "Analytics: on/off" toggle flips `pu-analytics-opt-out` in localStorage both directions.

### Phase 15 — SEO intelligence & search visibility engine (2026-12-07)

#### What was built

- **SEO schema**: optional `Project.seo` (`ProjectSeo`) — meta/OG/Twitter title+description, canonical URL, robots index/follow, og/twitter images, focus+secondary keywords, image alt text, structured-data toggle. `seoSchema` (Zod) enforces length caps (title 70, description 200), keyword limits (10/20), http(s)-or-site-path URL validation; empty strings clear fields on PATCH. `config/site.ts` centralizes site origin (`PUBLIC_SITE_URL` → `FRONTEND_URL` fallback) and allowed canonical origins (`SEO_ALLOWED_ORIGINS` for extras).
- **Metadata engine**: `seo-metadata.usecase.ts` resolves every public project field with content fallbacks (title → `"{title} — Project Universe"`, description → tagline/short/full truncated to ~160 chars, canonical → `/projects/{slug}`, OG image → first project image). Public detail DTO exposes only the resolved SEO object — raw admin config never leaves the API.
- **Frontend metadata**: `lib/seo.ts` builds Next.js `Metadata` for project detail, technology pages (name + project count), explore (filtered/sorted/paginated URLs get `noindex, follow` + canonical to `/explore`), projects archive, and compare (`noindex, nofollow`). Root layout sets `metadataBase` + site-wide OG/Twitter defaults.
- **Structured data**: `projectJsonLd` emits `WebPage` + `BreadcrumbList` + `CreativeWork` per project (respects `structuredDataEnabled`); site layout emits `WebSite` + `Person`. No ratings, reviews, pricing, or download claims. `JsonLd` escapes `<` → `\u003c`.
- **Sitemap/robots**: `sitemap.ts` now uses `updatedAt` lastmod, dedupes URLs, chunks via `generateSitemaps` (5000 URLs/sitemap → `/sitemap/0.xml` index), and only includes published+public projects + technology pages. `robots.ts` allows public content, disallows `/console` + `/api-proxy`.
- **Audit engine**: `seo-audit.usecase.ts` — 25 deterministic rules across six weighted categories (metadata .22, content .25, technical .20, structured-data .10, social .10, internal-linking .13). Checks cover title/description length + duplicates, thin content, missing technologies/headings/images/alt text, canonical validity, robots/JSON-LD toggles, OG image presence, incoming internal links, and Phase 12 storytelling depth (journey/architecture/timeline/blocks — optional sections only lightly weighted). Each issue carries id, severity, category, message, recommendation, autofix flag, and optional suggestion.
- **Internal linking**: `seo-links.usecase.ts` scores candidate links by shared technologies (4 pts each), category (2), approach/complexity (1) with human-readable reasons; incoming-link counts derived from the same scoring; capped at 5 suggestions.
- **Admin API** (all `requireAdmin`): `GET /api/admin/seo/overview`, `GET /api/admin/seo/projects` (q/severity/sort/eligibleOnly), `GET|PATCH /api/admin/seo/projects/:slug`, `POST /api/admin/seo/audit/run`, `GET /api/admin/seo/internal-links`, `GET /api/admin/seo/insights`.
- **Admin UI**: `/console/seo` dashboard — overview stat cards + category averages, project table (score, severity counts, canonical/structured-data status, resolved meta), severity filter + sort + search, per-project detail drawer/page with `MetadataPreview`, `SeoIssueList`, internal-link report; insights tab surfaces Phase 14 first-party analytics (top projects, top technology pages) with an explicit "not search-engine data" disclaimer. SEO section added to `ProjectEditorForm` with live SERP/social preview; "SEO" added to AdminShell nav.
- **Analytics integration**: insights endpoint reads Phase 14 `projectStats` + `pagePath` aggregates; explicitly labeled first-party only. Google Search Console integration investigated and deferred — it requires OAuth + secure token storage and is optional per spec; no simulated data.

#### Verification (local)

- Backend `tsc` ✓, `npm test` — 11 suites / **135 tests** ✓ (27 new SEO cases: schema validation, canonical safety, fallbacks, audit determinism/scoring/duplicates, link scoring, admin auth + CRUD + filtering).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 8 suites / **60 tests** ✓ (13 new: metadata builders, JSON-LD escaping/structure, MetadataPreview, SeoIssueList), `next build` ✓ (`/console/seo` + `/sitemap/[id]` routes generated).

#### Known limitations

- Search Console integration not implemented (optional; requires OAuth consent flow + encrypted token storage).
- "Broken internal link" audit rule not included — verifying link targets requires runtime fetches; canonical/metadata/structured-data checks cover the deterministic surface.
- Canonical URLs are restricted to the configured site origin(s); cross-domain canonicals are rejected by design.
- Audit score is an internal quality indicator, not a ranking prediction.

### Deployment fix — Render free-tier `tsc` OOM (2026-12-06)

- **Symptom**: after merging Phase 14–15, every Render deploy crash-looped: `npm run build` (`tsc`) died with `JavaScript heap out of memory` at ~256MB, before the API could start.
- **Cause**: Render free instances cap V8's old-space at ~256MB; the backend's type-check now peaks at ~330MB (596 files / ~119k lines incl. dependency `.d.ts`). The codebase was already near the limit — Phase 14/15 additions tipped it over.
- **Fix**: added `backend/tsconfig.build.json` extending `tsconfig.json` with `"types": ["node"]` (build-only; ~230 ambient `@types` packages no longer auto-included → 366 files, ~300MB peak). `package.json` `build` script points at it; `render.yaml` `buildCommand` sets `NODE_OPTIONS=--max-old-space-size=384`. Typecheck/tests/lint unchanged (full `tsconfig.json`).
- **Verification**: `tsc -p tsconfig.build.json` compiles clean locally (the only errors seen were in uncommitted community-feature files, unrelated). Render deploy pending push.

### Phase 16 — Developer community & project feedback engine (2026-12-06)

#### What was built

- **Domain model**: `entities/community.entity.ts` — `ProjectFeedback` (7 categories, 7 workflow statuses, moderation + pinned), `ProjectDiscussion` (categories, pinned/locked, one-level replies), `DiscussionReply` (admin replies flagged), `ProjectAppreciation`, `CommunityVote` (targetType/targetId), `ContentReport` (4 reasons, open/reviewed/resolved/dismissed), `CommunityAuditEntry`.
- **Data layer**: `repositories/community.repository.ts` interfaces + `providers/community.repository.ts` Mongo implementation + `community.mapper.ts`. Collections: `project_feedback`, `project_discussions`, `discussion_replies`, `project_appreciations`, `community_votes`, `content_reports`, `community_audit` — 18 indexes incl. unique `(projectId, identityKey)` appreciation and `(targetType, targetId, identityKey)` vote constraints.
- **Identity & anti-abuse**: `utils/identity.ts` derives a pseudonymous `identityKey` (hash of IP + UA + daily salt — no raw IPs stored); `utils/spam.ts` deterministic heuristics (link density, repeated chars, min length); per-IP rate limits (submissions 12/h per path, interactions 90/h, reports 10/h), duplicate-title detection per identity → 409.
- **Public API** (`/api/public`): feedback list/submit, owner PATCH/DELETE, vote toggle; discussions list/detail/submit, replies submit, owner PATCH/DELETE on discussions+replies; appreciation GET/POST toggle; `POST /community/reports`. Optional-admin middleware lets signed-in admins act as owners; all mutations re-check ownership server-side. Public DTOs expose `viewerIsAuthor`, `viewerVoted`, `canVote` — never emails or identity keys.
- **Admin API** (`/api/admin/community`, all `requireAdmin`): overview stats + recent activity, audit log, feedback/discussion/reply/report CRUD with moderation, status, pin, lock, admin response, reply-as-maintainer.
- **Frontend public**: `ProjectCommunity` section on project pages — Appreciate button with count, Feedback & suggestions tab (filter, form, cards, vote, edit/delete, report, load-more) and Discussions tab (list, expandable threads, reply form, start-discussion form). All UGC rendered as plain text.
- **Frontend admin**: `/console/community` dashboard — overview stat cards + moderation activity, three tabs with search/moderation filters, inline moderation selects, respond/pin/lock/delete/reply flows, report review; "Community" added to AdminShell nav.
- **Analytics**: six new event types wired through `trackEvent` → ingest allowlist → `PROJECT_SCOPED_TYPES`; metadata limited to category/context — no content, emails, or identity.

#### Verification (local)

- Backend `tsc` ✓, `eslint` ✓, `npm test` — 12 suites / **150 tests** ✓ (15 new community cases: guest/admin submission, visibility enforcement, invalid categories, moderation gating, duplicates, discussion/reply validation, appreciation + vote uniqueness, reports, admin authz, email privacy, rate limiting).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 9 suites / **67 tests** ✓ (7 new: render, empty state, validation, submit, appreciate toggle, discussion expand, voting), `next build` ✓ (`/console/community` route generated).
- **Live browser check** (frontend :3000 + backend :4000, project `orbit-saas`): Community section renders; feedback form submits → "received and will appear after review"; pending item hidden from public list; Appreciate toggles to "Appreciated · 1 appreciation"; Discussions tab empty state correct; `/console/community` shows overview (1 feedback, 1 pending), Feedback tab lists submission, moderation select → "Feedback updated." toast → item becomes publicly visible; Discussions tab lists pending thread → approved → publicly visible with `viewerIsAuthor` flag; analytics ingest confirmed `feedback_submitted` + `project_appreciated` events with `projectSlug=orbit-saas`.

#### Known limitations

- Email notifications not implemented — no mail provider infrastructure exists; deferred per spec.
- Visitor identity is IP+UA hashed per day — clears on IP change; no accounts for guests (by design).
- Discussions are not separately indexable (client-side expansion only) — avoids thin-content/UGC indexation per SEO rules.
- Vote counts denormalized on feedback docs; suggestion "duplicate" detection is title-similarity per project, not semantic.

### Post-Phase-16 fixes — scroll resync + fixture fallback removal (2026-12-06)

#### What changed

- **Smooth scroll resync** (`frontend/components/animations/SmoothScroll.tsx`): Lenis caches the scrollable limit at init; streamed/lazy content (Suspense sections, images, client islands) grows the page afterwards and can leave the limit stale, clamping downward scrolling. Added resync (`lenis.resize()` + `ScrollTrigger.refresh()`) triggered by a `ResizeObserver` on `documentElement`/`body`, window `resize`, window `load` (or immediately if already complete), and late timers at 400/1500/4000 ms to catch post-`load` streaming. All listeners/observers/timers cleaned up on unmount.
- **Fixture fallback removed** (`frontend/lib/public-api.ts`): `getPublicProjectsPage`, `getFeaturedProjects`, and `getProjectBySlug` no longer fall back to `temporaryProjects` when the public API is unreachable — they return empty results (`{ items: [], nextCursor: null }`, `[]`, `null`) so public pages show honest empty/error states instead of fake content. `lib/project-fixtures.ts` is retained for test fixtures only.

#### Verification (local)

- Live browser check on frontend :3000 + backend :4000 — pages render API data; scroll no longer clamps on content growth.

### Phase 17 — Interactive project documentation & API playground (2026-12-06)

#### What was built

- **Domain model**: `entities/documentation.entity.ts` — optional `Project.documentation` with config (enabled/title/description/introduction/version/lastUpdated/estimatedReadingTime/visibility), ordered groups → pages (slug, status draft|published, visibility public|unlisted|private) → 12 typed content blocks (heading, paragraph, code, image, gallery, callout, list, table, quote, link, divider, endpoint-reference), plus optional `api` config: environments, global headers, security notes, and typed endpoint definitions (method, path params, query/header params, JSON examples, response examples, `executable` flag). No secrets stored; JSON examples bounded to 50KB.
- **Backend** (Clean Architecture, existing conventions): `documentation.validator.ts` (zod discriminated-union block schema, slug uniqueness, endpoint-reference integrity, http(s)-only URLs), `public-documentation.usecase.ts` (index/page/search — published + non-private only), `documentation-admin.usecase.ts`, controllers, routes. Public: `GET /api/public/projects/:slug/docs`, `/docs/:pageSlug`, `/docs/search?q=`. Admin: `GET|PATCH /api/admin/projects/:slug/docs` behind `requireAdmin` + ownership. Mappers in `project.mapper.ts`; public DTOs never expose draft/private pages or admin config.
- **Public frontend**: `/projects/[slug]/docs` + `/docs/[pageSlug]` — DocsShell (sidebar nav, debounced search via `/api-proxy`, TOC column, reading progress, prev/next, mobile drawer), DocBlocks renderers (syntax-labelled CodeBlock with copy + heading anchors, tables, callouts, safe-link scheme filtering — no arbitrary HTML), ApiExplorer (endpoint groups, path/query/header params, JSON body editor, environment picker, 15s timeout, 512KB response cap, cURL copy, CORS-aware error messaging, `credentials: "omit"`, execution only when `executable`).
- **Admin frontend**: `/console/projects/[slug]/docs` — ProjectDocsEditor (enable toggle, meta fields, dirty tracking + beforeunload guard, group/page/block reorder, two-step delete confirmations), DocBlockEditor (all 12 block types), ApiDocsEditor (environments, headers, full endpoint form with JSON fields that only commit valid JSON). "Docs" link added to project edit header.
- **Analytics**: 8 new event types (`docs_opened`, `docs_page_viewed`, `docs_search_used`, `docs_search_result_clicked`, `api_endpoint_viewed`, `api_playground_executed`, `api_playground_error`, `docs_code_copied`) added to entity + ingest allowlist; metadata limited to method/status/environment/duration — never request/response bodies, headers, or keys.
- **SEO**: `docsIndexMetadata`/`docsPageMetadata`/`docsJsonLd` (canonical, OG, robots noindex for non-public, WebPage + BreadcrumbList JSON-LD); sitemap emits docs URLs only for public-visibility pages on published projects.

#### Verification (local)

- Backend `tsc` ✓, `eslint` ✓, `tsc -p tsconfig.build.json` ✓, `npm test` — 13 suites / **167 tests** ✓ (17 new docs cases).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 10 suites / **79 tests** ✓ (12 new: block rendering, unsafe-URL filtering, code copy, TOC extraction, explorer param validation/execution/disabled/error states, block factory), `next build` ✓ (docs + admin docs routes generated).
- **Live check** (frontend :3000 + backend :4000, project `orbit-saas`, seeded then reverted): admin PATCH persisted groups/pages/blocks/api; public index excluded the private page; `/docs/quickstart` rendered blocks + explorer; `/docs/internal-notes` → not-found; search returned only public pages; sitemap contained docs index + 2 public pages only; project page showed the Documentation link; CORS `Access-Control-Allow-Origin: http://localhost:3000` confirmed for direct browser execution; docs disabled afterwards → public API 404.

#### Known limitations

- Unlisted docs pages are reachable by direct link and appear in nav but are `noindex` and excluded from the sitemap (by design).
- Playground execution is browser-direct only — APIs without permissive CORS show an explanatory error rather than a proxy (per security requirements).
- Docs pages share the app's PPR streaming, so missing docs render the not-found UI with a 200 status (same convention as project detail pages).
- No syntax-highlighting library added — code blocks use labelled `<pre>` styling consistent with existing blocks.

### Deploy fix — Render `tsc` OOM recurred (2026-12-06)

- **Symptom**: post-Phase-17 merge deploy crash-looped again in `npm run build` (`tsc -p tsconfig.build.json`) at ~256MB heap.
- **Root cause**: the earlier fix put `NODE_OPTIONS=--max-old-space-size=384` in `backend/render.yaml`'s `buildCommand`, but Render Blueprint YAML only applies at blueprint creation or manual dashboard sync — edits in git never reach the live service, so the flag was never active.
- **Fix**: `backend/package.json` build script now invokes `node --max-old-space-size=384 node_modules/typescript/bin/tsc -p tsconfig.build.json` directly (cross-platform, independent of Render config); `NODE_OPTIONS` also added as a blueprint env var for future syncs.

### Phase 18 — Interactive project architecture & system visualization (2026-12-07)

#### What was built

- **Domain model**: new top-level `project.architecture` module (parallel to `project.documentation`; Phase 12 `story.architecture` narrative untouched — migration-free). `entities/architecture.entity.ts` — overview (title/summary/description/style/complexity/lastUpdated/visibility), typed diagrams (system-context, container, component, sequence, data-flow, deployment, database-relationship, custom), nodes (category, technology, icon, image, position, metadata, doc-page/API-endpoint links, schema `fields` for DB diagrams), edges (9 relationship types, direction, animated, cardinality), legend, annotations, and guided `flows` (node/edge-referenced steps).
- **Backend**: `architecture.validator.ts` (zod + superRefine — duplicate IDs, dangling edge/flow/doc/endpoint references, slug rules), `project.mapper.ts` `toArchitecture*` mappers, public usecase/controller/routes (`GET /api/public/projects/:slug/architecture`, `/architecture/:diagramSlug` — published+non-private filtering, prev/next nav), admin `GET|PATCH /api/admin/projects/:slug/architecture` behind `requireAdmin`. Cross-entity integrity both directions: node doc/endpoint references must exist in project docs; `architecture-diagram` doc blocks must reference existing diagram slugs (`assertArchitectureReferences` / `assertDocumentationDiagramReferences`). Doc block type `architecture-diagram` added to documentation entity/validator/usecases.
- **Analytics**: 6 new event types (`architecture_opened`, `architecture_diagram_viewed`, `architecture_node_selected`, `architecture_flow_started`, `architecture_flow_completed`, `architecture_documentation_clicked`) in entity + ingest allowlist + frontend types; metadata limited to diagram id / node category.
- **Public frontend**: `/projects/[slug]/architecture` index + `/architecture/[diagramSlug]` pages; custom SVG `DiagramViewer` (zero new deps — pan/zoom/fit/reset, HTML nodes over SVG edge layer with markers, node detail panel with connections + docs/API links, edge highlighting on selection, search dimming, legend toggle, fullscreen, DB schema rows, accessible `role="button"` nodes); `DiagramExperience` guided-flow player (step-through with highlight path, optional playback); `diagram-model.ts` normalization shared by admin/public payloads.
- **Admin frontend**: `/console/projects/[slug]/architecture` — `ProjectArchitectureEditor` (overview fields, dirty tracking + beforeunload, per-diagram editors for nodes/edges/legend/annotations/flows/schema fields, inline validation warnings, live `DiagramViewer` preview) + 8 starter templates (`architecture-templates.ts`) clearly labelled as placeholders, defaulting to `unlisted` visibility; "Architecture" link added to project edit header; docs editor can embed `architecture-diagram` blocks via diagram-slug select.
- **SEO**: `architectureIndexMetadata`/`architectureDiagramMetadata`/`architectureJsonLd`/`architectureIndexJsonLd` (canonical, OG, noindex for non-public, BreadcrumbList); sitemap emits architecture URLs only for public overview + public diagrams.

#### Verification (local)

- Backend `tsc` ✓, `eslint` ✓, `npm test` — 14 suites / **191 tests** ✓ (24 new architecture cases + docs regression fix: `updateProjectDocumentation` now returns the updated project).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 11 suites / **90 tests** ✓ (11 new: model normalization, adjacency, direction/DB sizing, viewer render/select/search/legend, template referential integrity, doc-block factory + card), `next build` ✓ (architecture + admin architecture routes generated).
- **Live check** (backend :4000, project `orbit-saas`, seeded then reverted): admin login + PATCH persisted profile; invalid `docPageSlug` → 422 `ARCHITECTURE_REFERENCE_ERROR`; public index → 200 with diagram summary; `/architecture/system-context` → 200 with nodes/edges/flow; `project.architecture` present in project payload; `architecture` unset afterwards → public API 404 + frontend renders not-found UI. Projects without architecture unaffected (project page 200, no Architecture link).

#### Known limitations

- Editor is structured (form-based) with live preview rather than drag-and-drop canvas — positions edited numerically; deliberate reliability trade-off per spec.
- Diagram positions are absolute coordinates authored manually or via templates; no auto-layout engine.
- `architecture-diagram` doc blocks render as link cards to the diagram page (not an embedded live viewer) to keep docs pages lightweight.
- Unlisted diagrams reachable by direct link, `noindex`, excluded from sitemap (same convention as docs).

### Phase 18.1 — Production enablement & editor save-button UX (2026-12-07)

#### What happened

- `orbit-saas` architecture was authored in the admin console but the public page 404'd. Root cause: the profile's `enabled` flag defaults to `false` in `emptyProfile()`/`ProjectArchitectureEditor`, and public routes return `ARCHITECTURE_NOT_FOUND` unless `enabled && visibility !== 'private'`. Content alone is not enough — the Overview "Enable architecture section" checkbox is the publish switch.
- A full architecture profile was then authored and saved via `PATCH /api/admin/projects/:slug/architecture` (same endpoint the editor's Save button calls): overview (event-driven style, moderate complexity) + 4 public diagrams — `system-context` (5 nodes/4 edges/1 guided flow), `data-flow` (7 nodes/6 edges/1 guided flow), `deployment` (6 nodes/5 edges), `data-model` (4 nodes/3 edges, database-relationship with schema fields). Verified live: `GET /api/public/projects/orbit-saas/architecture` → 200; `/projects/orbit-saas/architecture` renders the index.

#### Editor UX fix

- **Symptom**: admins reported "no save button" after making changes; re-toggling the enable checkbox brought it back.
- **Diagnosis**: the Save button was always rendered but `disabled` + `opacity-40` whenever `dirty` was false, so it read as absent. Dirty tracking itself (`JSON.stringify(profile) !== savedProfile`) was verified working on production for text, select, and checkbox edits — before and after save.
- **Fix**: `ProjectArchitectureEditor` now renders the Save button only while `dirty || saving`; the "Unsaved changes" / "All changes saved" status text remains as the persistent indicator. No functional change to save/dirty logic.

#### DiagramViewer blank-canvas fix

- **Symptom**: public diagram pages (e.g. `/architecture/deployment`) rendered an apparently empty canvas — nodes existed in the DOM but were scaled to ~5%.
- **Root cause**: the viewer container had no intrinsic height (all children are `position: absolute`), so `getBoundingClientRect().height ≈ 0`; `fitView()` then clamped zoom to its `0.05` minimum. jsdom tests couldn't catch it (no layout).
- **Fix**: container now has `h-[70vh] min-h-[480px]` (`100vh` while fullscreen), and a `ResizeObserver` re-runs `fitView()` on container resizes so late layout shifts no longer strand the view at the clamp.
- **Note**: node detail panel "API endpoint →" / "Related docs →" links only render when the project documentation defines API endpoints/pages to link — `orbit-saas` docs currently have none, so those links are absent by design.

#### orbit-saas docs + API explorer content (2026-12-07)

- Populated `project.documentation` for `orbit-saas` via admin PATCH: 3 groups / 6 published pages (overview, quickstart, core-concepts, reading-your-brief, webhooks, api-reference) including `architecture-diagram` embeds (`system-context`, `data-flow`) and `endpoint-reference` blocks.
- API explorer section enabled with 6 endpoints across Metrics/Subscriptions/Briefs/Webhooks groups; 5 executable GETs, webhook POST non-executable.
- Playground environments point at the real public API gateway (`/api/public` on Render prod, `localhost:4000` sandbox) because the viewer calls the API directly from the browser — fictional `*.example.com` bases produced CORS/failed-fetch errors. Orbit endpoint paths still 404 against the gateway, which correctly demonstrates request/response handling.
- Linked 5 architecture nodes to doc pages/endpoints (`docPageSlug`/`apiEndpointId`) so the viewer's "Related docs →" / "API endpoint →" links render (verified on `render-api` node).

### Phase 19 — Project health, deployment monitoring & live status engine (2026-12-08)

#### What was built

- **Domain model**: dedicated Mongo collections (not embedded in project docs) — `monitoring_configs` (per-project enabled/visibility/interval/alertThreshold/retentionDays/latencyThresholdMs), `monitoring_resources` (typed endpoints: live-demo, api-health, website, documentation, repository, external-dependency; runtime status/consecutiveFailures/lastCheckedAt/nextCheckAt on the resource doc), `monitoring_checks` (TTL via `expiresAt`; never stores bodies/headers/tokens), `monitoring_incidents` (investigating/identified/monitoring/resolved × minor/major/critical, public updates, `isAutomatic` flag so manual incidents are never auto-resolved), `monitoring_daily` (per-resource-day uptime/response aggregates), `monitoring_notifications` (internal audit records — no external provider exists; documented future integration).
- **SSRF-hardened probe** (`utils/url-security.ts` + `monitoring-probe.usecase.ts`): HTTPS only by default (`MONITORING_ALLOW_HTTP` opt-in for dev), GET/HEAD only, no redirects followed, no credentials in URLs, ports restricted to 80/443 (+ `MONITORING_ALLOWED_PORTS`), hostname string checks never trusted — DNS resolved via custom `lookup` that rejects loopback/private/link-local/reserved IPv4+IPv6 and cloud metadata ranges at connect time (rebinding-resistant). Timeouts, DNS failures, connection resets and unexpected status codes classified into distinct error categories.
- **Engine** (`monitoring-engine.usecase.ts`): `setInterval` cycle in `main.ts` (same pattern as analytics, overlap-guarded), due-check selection, bounded worker concurrency, in-flight dedupe per resource, deterministic classification (operational/degraded/down/unknown/maintenance), consecutive-failure threshold before "down", automatic incident create/resolve with recovery detection, maintenance mode bypass, manual-check endpoint with rate limiting. One failing resource never aborts the cycle.
- **Metrics** (`monitoring-metrics.usecase.ts` + `monitoring-maintenance.usecase.ts`): 24h/7d/30d availability computed from real check intervals — unmeasured periods excluded from the denominator, missing checks never counted as success; daily rollups + aggregate purge (`MONITORING_AGGREGATE_RETENTION_DAYS`, default 365).
- **Admin API/UI**: `/console/monitoring` dashboard (overview stats, resource search/filter, add/edit/delete, manual check, incident management with public updates, notification audit list) + per-project `/console/projects/[slug]/monitoring` (config form + resources) linked from project edit header and console nav. All mutations zod-validated server-side behind `requireAdmin`.
- **Public status**: `/status` index + `/projects/[slug]/status` — overall + per-resource health badges (text labels, not color-only), last-checked, response time, 24h/7d/30d measured uptime, 30-day uptime bar chart (unmeasured days shown as gaps, never fabricated), incident history, breadcrumb JSON-LD, canonical URLs, `noindex` for unmonitored/empty pages, dynamic rendering via `connection()` for fresh relative times. Public DTO exposes only `visibility: "public"` + enabled resources — no URLs, config, or internal identifiers beyond resource id/name/type.
- **Analytics/SEO**: `monitoring_status_viewed`, `monitoring_resource_viewed`, `monitoring_incident_viewed` events (privacy-safe metadata only; scheduled checks never emit analytics); sitemap emits `/status` + per-project status URLs only for monitored projects with public resources.
- **Project deletion** cleans up all monitoring collections for the project.

#### Verification (local)

- Backend `tsc` ✓, `eslint` ✓, `npm run build` ✓, `npm test` — 15 suites / **221 tests** ✓ (30 new monitoring cases: URL/IPv4/IPv6/loopback/metadata rejection, redirect refusal, classification, thresholds, incident lifecycle, manual-incident isolation, duplicate-check prevention, public DTO privacy, availability math, retention).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 12 suites / **101 tests** ✓ (11 new status-page/formatting/chart tests), `next build` ✓ (`/status` dynamic, project status PPR).
- Live verification against a running backend pending deploy (spec §14 checklist covered by unit/integration tests; manual smoke recommended post-deploy).

#### Known limitations

- No external notification delivery — `monitoring_notifications` are internal audit records only; email/webhook delivery is a documented future integration (never claims delivery).
- DNS-rebinding protection validates at connect time via custom `lookup`; a hostname that re-resolves to a public IP after validation is still constrained by the same lookup on every connection attempt.
- HTTP monitoring requires explicit `MONITORING_ALLOW_HTTP=true` (intended for dev/test only); production defaults to HTTPS-only.
- Daily aggregates power the 30-day chart; sub-day granularity is available via admin check history, not the public chart.

### Phase 20 — Guided project tours & interactive walkthrough engine (2026-12-09)

#### What was built

- **Domain model** (`entities/tour.entity.ts`): `ProjectTour` with slug/title/subtitle/description/cover/duration/difficulty/audience/visibility/status/featured/order/publishedAt plus ordered `TourStep`s. Steps carry structured `TourStepContent` blocks (text, image, video, code, callout, checklist, link — no raw HTML) and a strongly-typed `TourTarget` discriminated union covering all 12 resource types (project-overview, story-section/block, documentation-page/block, architecture-diagram/node/flow, api-endpoint, monitoring-status, external-link, custom-content).
- **Backend**: dedicated `project_tours` Mongo collection (mapper + provider + indexes + lazy DI), zod validators (tour write/patch, step schema, target union, reorder), admin usecase (CRUD, publish/unpublish/archive, reorder, duplicate-safe validation) and public usecase (list = published+public only; detail = published non-private so `unlisted` works via direct link; per-step `available`/`unavailableReason`/`preview` resolution against live project data — monitoring previews expose only public resource status). Project deletion cleans up tours. Admin routes under `/api/admin/projects/:slug/tours` incl. `/order`, `/publish`, `/unpublish`, `/archive`; public routes `/api/public/projects/:slug/tours[/:tourSlug]`.
- **Integrity**: strict validation on write (unique slugs/step ids/orders, target shapes, URL schemes, size/count/duration limits); drafts tolerate incomplete references while publish re-validates every target against the actual project (story sections/blocks, doc pages/blocks, architecture diagrams/nodes/flows, API endpoints, monitoring public config, external URLs).
- **Public discovery**: Guided Tours section on `/projects/[slug]` — featured tour card near the top plus a card grid (cover, difficulty, audience, duration, step count); section renders only when public tours exist. Cards link to `/projects/[slug]/tours/[tourSlug]`.
- **Tour player**: dedicated route with desktop 3-pane layout (step nav / step content / context preview) and mobile collapsible nav. Supports start/next/prev/jump/mark-complete/skip-optional/restart/exit/reset, progress bar + estimated remaining time, completed/skipped step states, keyboard arrows, `aria-live` step region, `role="progressbar"`, unavailable-step graceful notice.
- **Contextual previews** (`components/tours/StepPreview.tsx`): lightweight cards per target type — docs page excerpt, architecture node tech/connections, API method+path (never executed), monitoring public status only, external links open in new tab with `noopener noreferrer`. No heavy viewers mounted until the visitor opens the linked page.
- **Progress** (`lib/tours/progress.ts`): namespaced localStorage `pu-tour-progress:{project}:{tour}`, schema-versioned, safe recovery from corrupt JSON, removed step ids discarded, reordered steps keep completion by id, reset clears only that tour. No accounts, no PII.
- **Admin editor** (`/console/projects/[slug]/tours`): tour list with status/visibility badges, up/down reorder (PATCH `/order`), duplicate, delete with confirm; editor with metadata form, dirty tracking + `beforeunload` guard, collapsible step cards with up/down/delete, structured content-block editor (all 7 types), and target pickers populated from the project's real docs pages/blocks, architecture diagrams/nodes/flows, API endpoints, story sections/blocks — never free-text IDs. Publish validates server-side and surfaces per-step reference issues; unpublish/archive/preview actions included.
- **Analytics**: 8 privacy-safe events (`tour_list_viewed`, `tour_started`, `tour_step_viewed`, `tour_step_completed`, `tour_completed`, `tour_abandoned`, `tour_resource_opened`, `tour_restarted`) added to both frontend and backend whitelists; deduped step views, abandon fires once per mount on exit/pagehide only when incomplete, metadata limited to slugs/indexes/types/percentages.
- **SEO**: `tourMetadata` (canonical, OG, index only when public+non-empty) + `tourJsonLd` (WebPage + BreadcrumbList); sitemap emits only public published tours with ≥1 step; unlisted tours render with `noindex` + "shared by direct link" badge.

#### Verification

- Backend `tsc`/`eslint`/`jest` (22 tour tests) /`build` ✓ (pre-existing `seo.test.ts` Atlas timeout unrelated).
- Frontend `tsc --noEmit` ✓, `eslint` ✓ on all new/changed files, `jest` — 13 suites / **114 tests** ✓ (13 new: progress storage round-trip/corrupt-JSON/removed-step isolation/reset, cards, player nav/jump/complete/skip/resume/unavailable/reset), `next build` ✓ (tour player + admin editor routes registered).
- Live smoke against running backend: `GET /api/public/projects/orbit-saas/tours` → `{"tours":[]}`; unknown tour → 404 `TOUR_NOT_FOUND`; unknown project → 404.

#### Known limitations

- Cover image uses URL+alt inputs (no upload widget) — consistent with other admin forms that accept gallery URLs.
- Step content blocks are form-edited rather than drag-and-drop; step reorder uses up/down buttons per spec fallback.
- `tour_resource_opened` is emitted for preview link clicks; API endpoints are never executed during tours.
- Admin live verification (create→publish→public render) covered by API tests; manual smoke recommended post-deploy.

### Phase 21 — Advanced tour analytics & engagement intelligence (2026-12-10)

#### What was built

- **Event pipeline extension** (no new collections): `ANALYTICS_METADATA_KEYS` now whitelists tour metadata (`tour`, `stepId`, `stepIndex`, `stepType`, `targetType`, `stepCount`, `completedSteps`, `completionPercentage`, `count`, `resourceType`) so `sanitizeMetadata` stops dropping Phase 20 tour context. `TourPlayer` now emits `stepId` + `resourceType` on step/resource events and tracks `tour_resource_opened` for inline link blocks inside step content. Per-tour "discovered" is derived from `page_view` events whose `pagePath` matches `/projects/:slug/tours/:tourSlug` — no new event type was needed; "skipped" steps are inferred session-side (a session that reached a later step position without a `tour_step_viewed` for that step).
- **Repository layer**: four new `AnalyticsRepository` methods — `tourDiscovery` (tour-page views/sessions from `page_view` + slug extraction), `tourSessionEvents` (per-session tour event rollups via a single bounded aggregation, scoped by project/tour), `tourResourceEngagement` (resource opens grouped by tour × type), `tourTimeline` (daily starts/completions/abandons/step views/resource opens). All run DB-side with the existing `createdAt` index; no raw events are loaded into app memory beyond the per-session rollup rows.
- **Usecase** (`usecases/tour-analytics.usecase.ts`): session-level analysis producing overview totals + 7-stage funnel (discovered → started → first step → 25/50/75% progress → completed), per-tour performance rows (views/starts/engaged/completions/abandons/restarts/completion rate/avg duration/avg completion %/resource opens/trend vs previous equal-length period), step analytics keyed by stable `stepId` (reorder-safe; deleted steps remain visible with `existsInTour: false`), per-tour funnel, tour comparison (2–6 `project/tour` refs), and resource engagement by type/tour. Metric definitions: starts = sessions with `tour_started`; completions = sessions with `tour_completed`; completion rate = completions/engaged sessions; step reach = unique sessions viewing the step / engaged sessions; step drop-off = started sessions whose max reached position equals the step position without completing it or the tour; dwell = gap between consecutive step views capped at 30 min. Restarts do not inflate unique-session metrics (sessions are keyed by `sessionId`).
- **Admin API** (all behind `requireAdmin`, zod-validated, range-validated): `GET /api/admin/analytics/tours/overview`, `/timeline`, `/performance` (q/sort/dir/page/limit), `/compare`, `/resources`, and `GET /api/admin/analytics/projects/:slug/tours/:tourSlug` (summary + steps + funnel + resources; works for deleted tours — `tour: null`). Admin tour routes use tour `id`; analytics resolves tour **slug → doc** via `tours.findBySlug` for titles/status only — analytics never depends on the tour still existing.
- **Admin UI**: `/console/analytics/tours` dashboard — range selector (7d/30d/90d/all/custom), KPI cards, daily starts-vs-completions SVG chart with table fallback, aggregate funnel, sortable/searchable/paginated performance table with per-tour analytics links and up-to-4-tour comparison (sample sizes shown next to rates), resource engagement by type and by tour. `/console/projects/[slug]/tours/[tourSlug]/analytics` — per-tour summary, step table (views/completions/skips/drop-off/avg dwell/reach/completion rates, deleted-step rows flagged), funnel, resource breakdown. Linked from the main analytics dashboard and each row of the admin tours list. Hand-rolled SVG/widgets only — no new chart dependency.

#### Verification

- Backend `tsc --noEmit` ✓, `eslint` ✓, `npm run build` ✓, `npm test` — 17 suites / **257 tests** ✓ (14 new: auth on all endpoints, overview/funnel/top-tours math, timeline fill, performance sort/search/pagination/trend, step analytics incl. skip inference + drop-off restricted to started sessions, deleted-step and deleted-tour history, compare validation, resource aggregation, empty dataset, metadata whitelist sanitization).
- Frontend `tsc --noEmit` ✓, `eslint` ✓ (1 pre-existing warning in `monitoring-status.test.tsx`), `jest` — 14 suites / **121 tests** ✓ (7 new: funnel rendering/conversions/drop-off/empty state, API client query building + slug encoding + compare refs), `next build` ✓ (`/console/analytics/tours` + `/console/projects/[slug]/tours/[tourSlug]/analytics` routes registered). First build attempt failed transiently prerendering `/` (`use cache` timeout while the local backend was cold); retry passed.
- Live smoke against running backend pending deploy; metric math covered by integration tests with crafted session fixtures.

#### Known limitations

- Per-session rollups are computed at query time from TTL'd raw events — "all time" is bounded by `ANALYTICS_RETENTION_DAYS`; there is no permanent tour-analytics store (by design, consistent with Phase 14).
- Funnel progress milestones (25/50/75%) are derived from max step position reached, not dedicated events — valid because step positions are recorded, but milestones reflect *reach*, not explicit milestone events.
- Sessions that viewed steps without `tour_started` (e.g., direct step links) count as engaged for reach metrics but are excluded from drop-off calculations.
- `tour_page_views` counts `page_view` hits on tour URLs; SPA revisits within one session count each navigation.
- Comparison "found: false" rows render with zeroed metrics for deleted/unknown tours rather than being dropped, so admins can still see historical activity.

### Phase 22 — Interactive project playground & live demonstration environment (2026-12-11)

#### What was built

- **Domain model** (`entities/playground.entity.ts`): `ProjectPlayground` (slug/title/subtitle/description/cover/playgroundType/status/visibility/featured/order/duration/difficulty/audience/demoNotice/modules/publishedAt) stored in a dedicated `project_playgrounds` collection with indexes on `(projectId, order)` and `(projectSlug)`-style lookups. Modules are embedded with unique ids/orders; configuration is a discriminated union over six module types. `PLAYGROUND_LIMITS` caps playgrounds/modules/items/endpoints/params/rows/charts/steps, string lengths, response bodies (16 KB), request bodies (8 KB), and mock latency (2 s).
- **Module types** (zod discriminated union `playgroundModuleConfigSchema`, module `type` must equal `config.type`): `interactive-ui` (sample items + search/category/sort/pagination/cart options), `api-playground` (admin-registered mock endpoints with typed params, body templates, canned responses), `simulated-app` (ecommerce simulation: products, coupons percent/fixed with min-subtotal, tax, shipping tiers), `data-visualization` (typed columns + bounded rows + bar/line/area/pie charts with x/y/groupBy/aggregation validation), `guided-demo` (ordered steps with checklist), `external-sandbox` (provider allowlist — codepen/codesandbox/stackblitz host-suffix validation, https-only embed URLs).
- **Backend**: mapper/provider/repository + lazy DI mirroring tours; admin usecase (CRUD, publish/unpublish/archive, reorder, duplicate → `-copy` slug + private visibility + fresh module ids) with publish-time revalidation of every enabled module config; public usecase (list = published+public only; detail = published non-private so `unlisted` resolves by direct link; disabled modules never returned). Project deletion cleans up playgrounds.
- **API playground execution** (`usecases/playground-execute.usecase.ts`): NOT a proxy — resolves the published playground, finds the enabled `api-playground` module + registered endpoint, validates visitor params against the declared schema (undeclared names rejected, values coerced by declared type, required/default handling), enforces request-body size limit, applies bounded simulated latency, and returns the admin-authored canned response. No outbound requests, no visitor code execution, no secrets reachable.
- **Routes**: admin `/api/admin/projects/:slug/playgrounds` (+`/order`, `/:playgroundId`, `/publish`, `/unpublish`, `/archive`, `/duplicate`) behind `requireAdmin`; public `/api/public/projects/:slug/playgrounds[/:playgroundSlug]` and `/execute` behind a dedicated rate limiter.
- **Public frontend**: `/projects/[slug]/playgrounds` index and `/projects/[slug]/playgrounds/[playgroundSlug]` player; playground section on the project detail page renders only when public playgrounds exist. Player has module nav (mobile collapsible), instructions panel, progress indicator, per-module reset + full reset with confirmation, keyboard navigation, `aria-live` region, and a persistent "Simulated demo" badge.
- **Module components** (`components/playgrounds/modules/`): five interactive modules fully client-side (interactive catalog w/ cart, API explorer hitting the bounded `/execute` endpoint, ecommerce simulation with coupon/tax/shipping/checkout, hand-rolled SVG data-viz with filters, guided step checklist) plus a sandboxed iframe module for external providers. No heavy chart dependency added.
- **State** (`lib/playgrounds/`): versioned localStorage progress + per-module state namespaced `pu-playground-{progress,state}:{project}:{playground}:{module}`, 64 KB cap, corrupt/oversized payloads discarded, `clearPlaygroundState` resets only that playground, SSR-safe deferred hydration.
- **Admin UI** (`/console/projects/[slug]/playgrounds`): list with status/visibility/type badges, reorder, duplicate, delete-confirm; editor with metadata form, dirty tracking + `beforeunload`, per-type structured module editors (item/param/endpoint/coupon/column/chart/step repeaters + JSON fields for bodies/rows — no raw-JSON-only editing), enable/disable, module reorder, publish validation errors surfaced, preview/unpublish/archive actions. Linked from the project edit page.
- **Analytics**: playground events reuse the existing pipeline — `playground_list_viewed`, `playground_viewed`, `playground_started`, `playground_module_viewed`, `playground_module_completed`, `playground_interaction`, `playground_reset`, `playground_exited`, `playground_api_executed` with whitelisted metadata (slugs, module id/type, interaction category, duration, outcome). No PII, no request bodies.
- **SEO**: `playgroundMetadata` + `playgroundJsonLd` (WebPage + BreadcrumbList) via existing helpers; unlisted playgrounds render `noindex`; sitemap emits only published+public playgrounds with ≥1 enabled module.

#### Verification

- Backend `tsc --noEmit` ✓, `eslint` ✓, `npm run build` ✓, `jest` — 18 suites / **286 tests** ✓ (29 new playground tests; one unrelated `tour-analytics` test hit the 5 s timeout once under full-suite load and passed on isolated re-run).
- Frontend `tsc --noEmit` ✓, `eslint` ✓ (1 pre-existing warning in `monitoring-status.test.tsx`), `jest` — 15 suites / **130 tests** ✓ (9 new `playgrounds-state` tests: progress round-trip, playground isolation, stale-id pruning, corrupt recovery, module-state validation/size cap/clear), `next build` ✓ (`/projects/[slug]/playgrounds`, `/projects/[slug]/playgrounds/[playgroundSlug]`, `/console/projects/[slug]/playgrounds` routes registered).

#### Known limitations

- API playground is intentionally mock-only: no real outbound calls, so "live" demos require dedicated demo backends registered as endpoints is NOT supported — endpoints return stored canned responses by design.
- External sandbox embeds rely on provider iframes with restrictive sandbox attributes; `generic` provider accepts any https URL (admin-trusted config only).
- Module state persists in localStorage per browser; there is no cross-device sync (by design — no accounts/PII).
- Ecommerce simulation covers the catalog→cart→coupon→checkout flow; additional app kinds (booking, auth) are future module configs.

#### Follow-up — public playground UI polish (2026-12-12)

- **Player layout** (`PlaygroundPlayer.tsx`): side panels (module nav + instructions) now appear at `lg` (1024 px) instead of `xl`, matching the tour player — tablets and smaller laptops get the full 3-pane layout. Instructions were previously invisible below 1280 px; a compact instructions card now renders inside the module on smaller screens. Mobile module switcher truncates long titles; module header gained a subtle accent glow; loading skeleton updated to the `lg` grid.
- **Cover banner**: playground detail page renders `coverImage` (image + optional caption) when present — previously fetched but never displayed.
- **Module cards** (`modules/shared.tsx` `ItemVisual`): catalog/product cards without `imageUrl` now show a gradient placeholder with a package glyph instead of bare text; real images unchanged. Price rendered as an accent chip, category as a pill, hover border on cards, result counts in filter bars, carts become sticky side panels at `2xl`.
- **API explorer response panel** (`ApiPlaygroundModule.tsx`): request editor and response now stack full-width (was a congested `lg:grid-cols-2` split); added "Request"/"Response" section labels, status pill with reason text (`200 OK`), request recap line, response headers as chips, Copy JSON button, sending skeleton, and a syntax-highlighted JSON renderer (`JsonNode`/`JsonScalar`) replacing the raw `<pre>` dump.
- **Verification**: frontend `tsc --noEmit` ✓, `eslint` ✓ on changed files, `jest` playground tests ✓ (9/9), `next build` + backend `tsc` build ✓. Mobile audit: all module grids collapse to single column, charts are `viewBox`-scaled SVGs, no fixed widths.

### Fix — docs API explorer CORS failures on own-API environments (2026-12-12)

#### Problem

`ApiExplorer` (`components/docs/ApiExplorer.tsx`) fetched `environment.baseUrl + endpoint.path` directly from the browser. For environments pointing at this site's own API (production `https://shanubuildfolio.onrender.com`, sandbox `http://localhost:4000`), every request was cross-origin, so the browser blocked responses whenever the backend's allowed-origins list did not include the page origin — and loopback sandbox URLs can never work for remote visitors. Both the Production and Sandbox environment selections surfaced the CORS-aware error.

#### Fix

- Added `resolveFetchUrl()`: when the built request URL targets the configured public API host (`NEXT_PUBLIC_API_URL`) or a loopback host (`localhost`/`127.0.0.1`/`::1`) **and** its path is under `/api/`, the fetch is rewritten to the same-origin `/api-proxy` route (`/api-proxy/<path-minus-/api><query>`), which Next.js proxies server-side to the backend — no browser CORS involved. External API base URLs are still called directly and remain subject to the remote API's CORS policy.
- Updated the explorer's informational/error copy: own-API requests now go through the same-origin proxy; the "server-side proxy is intentionally not used" claim was removed.
- Loopback sandbox environments now resolve to the site's configured API via the proxy, so the Sandbox option returns real responses in production instead of a guaranteed failed fetch.

#### Verification

- Frontend `tsc --noEmit` ✓, `jest __tests__/documentation.test.tsx` — 13/13 ✓ (new regression test asserts a loopback `/api/public/...` request is fetched as `/api-proxy/public/...`).

### Phase 23 — Curated learning paths & project journeys (2026-12-13)

#### What was built

- **Domain model** (`entities/learning-path.entity.ts`): platform-level `LearningPath` (slug/title/subtitle/description/cover/category/difficulty/audience/duration/visibility/status/featured/order/tags/prerequisites/objectives/outcomes/sections/seo/publishedAt) in a dedicated `learning_paths` collection. Ordered `LearningPathSection`s contain ordered `LearningPathItem`s whose `resource` is a zod discriminated union over ten types: `project`, `project-story`, `documentation`, `architecture`, `guided-tour`, `playground`, `external-link`, `custom-content`, `knowledge-check`, `practical-exercise`. `LEARNING_PATH_LIMITS` bounds counts, string lengths, questions/options/criteria/content blocks, and durations. Item `type` must equal `resource.type`.
- **Knowledge checks**: questions support `single-choice`, `multiple-choice`, `true-false`, and `short-text` (accepted-answer list) with hints, explanations, and points. `correctOptionIds`/`acceptedAnswers` are answer keys stored server-side, stripped from every public DTO, and only revealed per-question by the submit endpoint after scoring. `passScorePercent` gates pass/fail.
- **Practical exercises**: admin-defined instructions + typed criteria (`manual`, `resource-opened`, `tour-completed`, `playground-completed`, `knowledge-check-passed`, `reflection-answered`) + optional reflection prompt. Completion is always an explicit learner action — page loads never auto-complete.
- **Backend**: mapper/provider/repository + lazy DI mirroring tours/playgrounds. Admin usecase covers CRUD, publish/unpublish/archive, reorder, duplicate (`-copy` slug, private visibility, fresh item ids). Publish validation (`learning-path-targets.usecase.ts`) resolves every project-scoped reference against live data — missing/unpublished/private projects, story sections, doc pages, architecture diagrams, tours, and playgrounds produce structured `LearningPathReferenceIssue`s that block publishing with a 422; drafts may hold broken refs and the admin detail endpoint returns issues for repair. Public usecase returns safe DTOs: resolved `href`/`external`/`projectTitle`/`resourceTitle`/`available`/`unavailableReason` per item; deleted resources degrade to `available: false` instead of failing the whole path. Visibility: `public` lists, `unlisted` resolves by direct link with `noindex`, `private` never leaves the admin API.
- **Routes**: admin `/api/admin/learning-paths` (+`/order`, `/slug/:slug`, `/:id`, `/publish`, `/unpublish`, `/archive`, `/duplicate`) behind `requireAdmin`; public `/api/public/learning-paths`, `/learning-paths/:slug`, `/learning-paths/:slug/items/:itemId`, `POST /learning-paths/:slug/assessments/:itemId/submit`.
- **Public frontend**: `/learning-paths` discovery (search/category/difficulty/sort/pagination, all state in the URL) and `/learning-paths/[slug]` detail (objectives, prerequisites, outcomes, full curriculum, start CTA). `/learning-paths/[slug]/learn` is the player: desktop 3-pane layout (section/item nav, content, context panel), mobile collapsible nav, keyboard arrows, resume/reset-with-confirm, per-item mark-complete/skip-optional, and resource rendering for all ten types — project links resolve to real project pages, custom content reuses `TourStepContentBlocks`, knowledge checks submit to the scoring endpoint, exercises show criteria checklists.
- **Progress** (`lib/learning-paths/progress.ts`): versioned localStorage namespaced `pu-learning-path-progress:{slug}` — schema validation, corrupt-payload recovery, removed-item pruning, stable-id completion surviving reorders, per-path isolation, reset scoped to one path, overall + required-gated completion percentages, resume at `currentItemId` or first incomplete required item. No accounts, no PII.
- **Admin UI**: `/console/learning-paths` list (status/visibility badges, reorder, duplicate, delete-confirm, publish validation errors) and `/console/learning-paths/[id]` editor — metadata form, section/item CRUD + reorder, `ResourcePicker` populated from live project tours/playgrounds/docs/architecture/story sections (never free-text ids), `KnowledgeCheckEditor`, `ExerciseEditor`, `ContentBlocksEditor`. Linked from `AdminShell`.
- **Analytics**: ten new event types on the existing pipeline (`learning_path_list_viewed`, `learning_path_viewed`, `learning_path_started`, `learning_item_viewed/completed/skipped`, `learning_path_completed/abandoned/restarted`, `learning_assessment_submitted`) with whitelisted metadata (`learningPath`, `sectionId`, `itemId`, `itemType`, `itemPosition`, `itemRequired`, `completionPercentage`, `score`, `outcome`, `count`). New repo aggregations (`learningPathDiscovery`, `learningPathSessionEvents`) derive per-session funnels, item reach/drop-off/completion, section performance, and assessment pass rates. Admin view at `/console/analytics/learning-paths` (overview stats, funnel, searchable/sortable/paginated per-path table, expandable section/item/assessment detail).
- **SEO**: `learningPathMetadata` (canonical, OG/Twitter, cover image, `noindex` for unlisted/empty) + `learningPathJsonLd` (WebPage + BreadcrumbList + Course for public paths); `/learn` routes are `noindex,nofollow`; sitemap emits `/learning-paths` plus every published+public path slug.

#### Verification

- Backend `tsc --noEmit` ✓, `eslint` ✓, `npm run build` ✓, `jest` — 19 suites / **317 tests** ✓ (31 new `learning-paths` tests: validator rules, reference resolution, publish gating, visibility, answer secrecy, assessment scoring).
- Frontend `tsc --noEmit` ✓, `eslint` ✓ (1 pre-existing warning in `monitoring-status.test.tsx`; fixed 2 pre-existing `react/no-unescaped-entities` errors in `ApiExplorer.tsx` from the Phase-22 proxy commit), `jest` — 16 suites / **142 tests** ✓ (11 new progress-store tests: round-trip, corrupt recovery, removed-item pruning, reorder-safe completion, per-path isolation, required-gated summary/resume), `next build` ✓ (`/learning-paths`, `/learning-paths/[slug]`, `/learning-paths/[slug]/learn`, `/console/learning-paths`, `/console/learning-paths/[id]`, `/console/analytics/learning-paths` registered).

#### Known limitations

- Progress is browser-local only; cross-device sync would require accounts (deliberately out of scope).
- `resource-opened`/`tour-completed`/`playground-completed` exercise criteria are learner-asserted checkboxes in v1 — the platform does not yet correlate them with tour/playground analytics sessions.
- Short-text answers use normalized exact-match against admin-provided accepted answers; no fuzzy matching.
- Learning paths are platform-scoped (not project-scoped); project deletion surfaces as `available: false` items rather than automatic path repair.
- Assessment retries are unlimited; per-attempt limits are a future option.

### Phase 24 — Personalized project discovery & recommendation engine (2026-12-14)

#### Audit findings (reused, not duplicated)

- Phase 13 discovery metadata (`category`, `status`, `approach`, `complexity`, `technologies`, `isFeatured`, `displayOrder`, `publishedAt`) already lives on `Project`; public visibility requires `publication: 'published'` + `visibility: 'public'` (`PUBLIC_PROJECT_FILTER`). No new project metadata was added.
- Existing related-project scoring in `discovery.usecase.ts` (`scoreCandidate`, `getRelatedProjects`) was extended rather than replaced: the new engine reuses the same signals plus preferences, overrides, and cross-resource candidates.
- Phase 20/22 resources are project-scoped; `listPublicForProject` visibility rules were reused, and `listAllPublic` was added to tour/playground/learning-path repositories (bounded, published+public only) for cross-resource candidates.
- Phase 14 analytics pipeline (whitelisted event types + metadata keys, session ids, TTL) was extended with seven discovery event types — no new collection.
- Phase 23 learning paths supply `tags`, `category`, `difficulty`, `audience`, `featured` for path scoring and path→project references for related resolution.

#### Backend

- `entities/recommendation.entity.ts`: `VisitorDiscoveryPreferences`, reason codes, `RecommendationWeights`/`DiscoveryLimits`/`DiscoveryConfig`, `DiscoveryOverride` (resourceType `project|learning-path`, `excluded`, `pinned`, `priority`).
- `usecases/recommendation.usecase.ts`: `normalizePreferences` (dedupe/caps), deterministic `scoreProject`/`scoreLearningPath` with reason generation, deterministic tie-breaking, admin override application, `minScore` threshold + bounded fallback fill, general-mode featured/pinned ordering, `collectResources` (docs/architecture links + tours/playgrounds gated on preferred content types), `getDiscoveryMetadata`, `getRecommendations`, `getContinueExploring` (derives temporary prefs from a project/path focus + recent slugs), `getProjectDiscovery`, `getLearningPathRelated`.
- `usecases/discovery-admin.usecase.ts` + `discovery-analytics.usecase.ts`: override CRUD, config get/save (merged with defaults), overview + breakdown aggregations via existing `groupBy`/`countByEventType` repository methods.
- Validators (`validators/discovery.validator.ts`): zod schemas for preferences (version literal, enum categories/approaches/content types/difficulties, selection caps, slug lists), continue-exploring query, admin override/config payloads.
- Routes: public `GET /api/public/discovery/metadata`, `POST /api/public/discovery/recommendations` (no-store), `GET /api/public/discovery/continue-exploring`, `GET /api/public/projects/:slug/discovery`, `GET /api/public/learning-paths/:slug/related`; admin `GET/PUT/DELETE /api/admin/discovery/overrides[/:type/:slug]`, `GET/PUT /api/admin/discovery/config`, `GET /api/admin/analytics/discovery/overview|breakdown` — all behind `requireAdmin`.
- New collections: `discovery_overrides`, `discovery_config` (singleton). No recommendation cache collection.

#### Frontend

- `/discover` (`app/(public)/discover/page.tsx` + `components/discovery/*`): server-fetched `DiscoveryMetadata`, client `DiscoveryExperience` — preference editor (searchable technology selector, category/approach/difficulty/content-type chips, free-text topics, selection limits, save/clear/skip/reset), skeleton loading, empty/no-match/API-failure states, personalized vs general section titles.
- Preference storage (`lib/discovery/preferences.ts`): `pu-discovery-preferences`, versioned payload, runtime validation, corrupt recovery, SSR-safe hydration (deferred mount), explicit clear.
- Recommendation UI: `RecommendedProjectCard`, `RecommendedPathCard`, `RecommendedResourceCard`, `ReasonChips` — reasons shown as chips, never raw scores.
- Detail-page integration: `ProjectKeepExploring` (project pages, server-fetched `/projects/:slug/discovery`), `LearningPathRelatedSection` (`/learning-paths/:slug/related`), `ContinueExploring` (tour + playground detail pages, client fetch of `continue-exploring?project=`), `RecentProjectTracker` (records slug in `sessionStorage` `pu-recent-projects`, max 5, 1h TTL).
- Analytics helpers (`lib/analytics/recommendations.ts`): impression hook (IntersectionObserver 40%, once per resource per page view), click/dismiss/section/preference events through the existing batched pipeline.
- Admin: `/console/discovery` (`DiscoveryAdmin` — override table + add/edit form + weights/limits config editor), `/console/analytics/discovery` (`DiscoveryAnalyticsDashboard` — stat cards, top recommended/clicked, by content type, by section, by reason), nav link in `AdminShell`, link from the main analytics dashboard.
- SEO: `/discover` added to `STATIC_ENTRIES` in `sitemap.ts`; `pageMetadata` canonical/OG; admin routes `noindex` via dashboard layout.

#### Verification

- Backend `tsc --noEmit` ✓, `eslint` ✓ on changed files, `npm run build` (tsc) ✓, `jest` — 20 suites / **333 tests** ✓ (16 new `discovery` tests: preference normalization, schema validation, general/personalized ranking, exclusions + admin overrides, related resolution, continue-exploring, metadata, visibility filtering).
- Frontend `tsc --noEmit` ✓, `eslint` ✓ on changed files, `jest` — 17 suites / **149 tests** ✓ (7 new `discovery` tests: corrupt recovery, limits, dedupe, persistence round-trip, clear), `next build` ✓ (`/discover`, `/console/discovery`, `/console/analytics/discovery` registered).

#### Known limitations

- Recommendations are rule-based by design (no embeddings/LLM); quality depends on metadata completeness — projects with sparse tech/category data rank lower in personalized mode but still appear via fallback fill.
- `continue-exploring` derives context only from the focused resource + up to 5 recent project slugs; tour/playground slugs are project-scoped so the owning project slug is sent instead.
- Resource recommendations only include content types the visitor prefers (or a small default set); documentation/architecture "resources" are links to the owning project's pages, not standalone entities.
- Admin override management is per-resource; there is no bulk import or campaign scheduling.
- Personalized results are never cached server-side (`no-store`); only metadata and per-resource discovery payloads are cached.

#### Post-verification fixes (live browser check)

- `ContinueExploring` used a `fired` ref guard that survived React StrictMode's dev double-effect: the first (cancelled) effect set the ref, so the remount never fetched and the section stayed empty on tour/playground pages. The guard now tracks cancellation correctly.
- `ApiConnectionIndicator` only health-checked on mount and while already disconnected, so a backend outage after page load left the footer claiming "API connected" while pages served stale cached data. It now polls continuously — 30s heartbeat while connected, 10s retry while disconnected.

### Phase 25 — Project comparison & evaluation workspace (2026-12-13)

#### Audit findings (reused, not duplicated)

- A basic comparison already existed: `GET /api/public/projects/compare?slugs=` (2–3 slugs, `PublicProjectCompareDto`) and `/compare` (`CompareExplorer`, `lib/compare.ts` localStorage + URL sync, `AddToCompareButton` on project pages). Phase 25 extends it to 2–4 projects and a structured field/category model rather than replacing it — the legacy endpoint is unchanged for compatibility.
- `Project` already carries everything needed: `technologies[]` (name + `TechnologyCategory`), `approach`, `complexity`, `category`, `status`, `isFeatured`, `publishedAt`/`updatedAt`, `links`, embedded `story`, `documentation`, `architecture` (style/complexity/diagrams with per-node `DocVisibility`). Public visibility = `publication: 'published'` + `visibility: 'public'` (`PUBLIC_PROJECT_FILTER`, `findPublishedBySlugs`).
- Resource visibility rules reused: tours/playgrounds via `listAllPublic` (published + public only), learning paths via `listAllPublic`, doc pages (`status: 'published'` + `visibility !== 'private'`), architecture profile/diagrams (`enabled` + `visibility !== 'private'`). Private/unpublished content is never resolved into the comparison payload.
- No structured "features" metadata exists; feature information lives in story `feature` blocks, versions, and prose. Per spec, arbitrary prose is not converted into authoritative checklists — the comparison reports the count of story feature-highlight blocks and links users to the project story instead.
- Analytics pipeline extended with four event types + whitelisted metadata keys; no new collections. `project_comparisons` was deliberately not created — selections live in the URL.

#### Backend

- `entities/public.dto.ts`: `COMPARISON_CATEGORIES`, `COMPARISON_VALUE_STATUSES` (`available` / `not-documented` / `not-applicable` / `unavailable`), `ComparisonCell`, `ComparisonField`, `ComparisonProjectHeaderDto`, `ProjectComparisonResponseDto`.
- `validators/public.validator.ts`: `comparisonQuerySchema` — CSV `slugs` param, per-slug format validation, dedupe, 2–4 unique projects.
- `usecases/comparison.usecase.ts`: `getProjectComparison` resolves projects via `findPublishedBySlugs` (public only, requested order preserved), then three bounded `listAllPublic` queries (tours, playgrounds, learning paths) grouped per project — no N+1. Builds row-oriented `fields` across seven categories: overview (description, tagline, category, status, featured, dates, external links), technologies (per taxonomy category), architecture (style, complexity, public diagram titles — only when the profile is enabled and non-private), development (approach, complexity), features (story feature-block count), resources (story sections/metrics/versions, documentation page+API counts, tour/playground/learning-path titles). `sharedTechnologies` = normalized names used by ≥2 compared projects; `uniqueTechnologies` = names used by exactly one. `missingSlugs` reports requested slugs that are deleted/draft/private/unlisted without failing the request; 404 only when nothing resolves.
- `controllers/public-comparison.controller.ts` + route `GET /api/public/comparisons/projects?slugs=` wired in `public.routes.ts` with the existing lazy repository providers.

#### Frontend

- `types/comparison.ts`: mirrors the DTO plus category labels/order.
- `lib/compare.ts`: upgraded selection manager — `COMPARE_MAX_PROJECTS = 4`, `parseCompareSlugsParam`, `buildCompareHref`, pure `add/remove/replace/toggleCompareSlug` operations with explicit rejection reasons, localStorage helpers retained.
- `lib/comparison-api-client.ts`: `fetchProjectComparison` via `/api-proxy`.
- `components/public/compare/CompareExplorer.tsx` (rewritten): URL is the source of truth (`?projects=a,b,c,d`); empty state with search picker + discover/explore links; single-selection prompt; comparison table grouped by category with sticky first column and horizontal scroll on mobile; per-column remove/replace; "Show differences only" toggle that hides rows only when every cell is documented/applicable AND equal (undocumented rows always stay visible); shared-technologies section; missing/unpublished slug notice; copy-link share; aria-live announcements.
- `AddToCompareButton` (project detail) updated to the shared helpers; new `CompareCardButton` added to `RecommendedProjectCard` (Phase 24 recommendations) and `ProjectListItem` (archive, related projects, explore).
- `/compare` metadata: base page indexable via `pageMetadata`; any `?projects=` combination returns `robots: { index: false, follow: true }`.
- Analytics events: `comparison_viewed` (once per distinct selection), `comparison_shared`, `comparison_filter_toggled`, `comparison_project_opened`; existing `compare_add`/`compare_remove`/`compare_visit` retained. Metadata whitelist extended (`projectCount`, `comparisonCount`, `differenceFilterEnabled`, `sourceComponent`, `action`, `comparisonCategory`).

#### Verification

- Backend `tsc --noEmit` ✓, `eslint` ✓ on changed files, `jest` — 21 suites / **345 tests** ✓ (12 new `comparison` tests: slug validation/dedupe/limits, ordering, missing+non-public slugs, shared/unique tech normalization, not-documented/unavailable semantics, public-only resource counts).
- Frontend `tsc --noEmit` ✓, `eslint` ✓ on changed files, `jest` — 18 suites / **160 tests** ✓ (11 new `comparison` tests: normalize/parse/href, add/remove/replace/toggle, limits, storage round-trip). Added a global `next/navigation` mock to `jest.setup.ts` so card-level compare buttons render in tests without an app router.

#### Known limitations

- Resource rows show up to 6 titles per project; counts beyond that are not displayed.
- "External links" compares link labels+kinds as text, not clickable anchors (project pages remain the navigation target).
- Technology rows follow the existing six-category taxonomy; there is no separate "language" or "auth" row.
- Selection persistence is localStorage + URL only; there is no cross-device sync (no accounts by design).
- Admin analytics dashboard was not extended with comparison-specific charts; `compare_add`/`compare_remove`/`compare_visit` and the new events are available in the existing pipeline for future reporting.

#### Post-verification fixes (live browser check)

- `/compare?projects=orbit-saas,phase9-verify` verified end-to-end against the running backend: comparison JSON (2 projects, 27 fields, 7 categories, shared `Node.js`, honest `not-documented` cells), API validation (400 for <2 / >4 / duplicate / malformed slugs, 404 when nothing resolves), picker, shared-technologies section, sticky-header table, aria-live announcements, URL sync on remove (`?projects=phase9-verify`), and the single-selection state all behaved correctly.
- Column-header and chip remove buttons were previously disabled at the 2-project minimum, making it impossible to step down to the single/empty states; removal is now always allowed (the API still enforces 2–4 for actual comparisons).
- Selected-project chips fell back to the raw slug when fewer than 2 projects were selected (no comparison payload exists yet); the chip now also resolves titles from the picker options list.
- `/compare` triggered Next.js 16's "blocking route" error (`cacheComponents` + `partialPrefetching` enabled): `generateMetadata` reads `searchParams` while the page shell was otherwise fully prerenderable. Added a `DynamicMarker` component (`await connection()` inside `<Suspense>`) so the route opts into intentional dynamic rendering and metadata streams at request time. Verified: `?projects=…` URLs emit `noindex, follow`; the base `/compare` stays indexable.
- Backend `npm run build` (`tsc -p tsconfig.build.json`) hit the default ~384MB Node heap limit on this machine; code typechecks cleanly — rerun with `NODE_OPTIONS=--max-old-space-size=2048` if the OOM recurs.

### Phase 26 — Unified project search & discovery experience (2026-12-13)

#### Audit findings (reused, not duplicated)

- `GET /api/public/projects/explore` (Phase 13) already provided: `q` regex search across title/tagline/descriptions/technologies/category + story fields, technology ANY/ALL within the six-category taxonomy, category/status/featured/approach/complexity/year filters, six deterministic sorts with `_id` tiebreaks, page pagination, and `PUBLIC_PROJECT_FILTER` (published + public only). `/explore` + `ExploreBrowser`/`ExploreFilterPanel`/`lib/explore-state.ts` already had debounced URL-synced search, chips, clear-all, sort, skeleton/empty/error states, and `noindex` on filtered combos.
- Missing: `relevance` sort, cursor pagination on explore (page-only), a suggestions endpoint/UI, the unified explorer on `/projects` (still the legacy client-side `ProjectExplorer`), no-results/suggestion analytics, and `noindex` handling on `/projects`.
- Cursor pagination already existed on legacy `GET /projects` (`listPublished`/`ProjectListQuery`); comparison (`/compare?projects=`) and Phase 24 recommendations were already integrated via `CompareCardButton` on `ProjectListItem`.

#### Backend

- `repositories/project.repository.ts`: `ExploreProjectQuery.cursor`, `ExploreProjectResult.nextCursor`, `'relevance'` in `EXPLORE_SORTS`, `suggestPublished` signature.
- `providers/project.repository.ts`: keyset + offset cursor pagination. Cursor payload `{s: sort, k: [sort keys], i: _id, p: page}`; field sorts use Mongo keyset predicates (no `skip`), `relevance`/`title` fall back to bounded offset cursors. Relevance uses an aggregation `$addFields`/`$meta`-free scored sort (title > tagline > description > technology > category weights, case-insensitive regex, escaped input) only when `q` is present; without `q`, `relevance` degrades to `latest`. `total`/`nextCursor` added to explore results; `suggestPublished` returns ≤8 title/tagline matches.
- `entities/public.dto.ts`: `nextCursor` on `ExploreProjectListDto`, suggest DTO types. `validators/public.validator.ts`: explore `cursor` param, `suggestQuerySchema` (`q` 2–80 chars). `usecases/discovery.usecase.ts` + `public-projects.usecase.ts` (`suggestProjects`), `controllers/public-projects.controller.ts` (`suggest`), route `GET /api/public/projects/suggest` registered before `/:slug`.
- Analytics: new event types `search_suggestion_selected`, `search_no_results`, `filter_changed` + `filter` metadata key, mirrored in `frontend/lib/analytics/types.ts`.

#### Frontend

- `types/project.ts`: cursor/relevance/suggest types. `lib/explore-state.ts`: `cursor` URL param alongside legacy `page`, parse/serialize/api-query updates, auto cursor reset on filter changes. `labels.ts`: relevance sort label. `lib/public-api-client.ts`: `fetchProjectSuggestions`. `lib/analytics/discovery.ts`: suggestion/no-results/filter-changed tracking + pagination event fix for cursor loads.
- `components/public/explore/ExploreBrowser.tsx` (rewritten): "Load more" accumulation via `nextCursor` (replaces page-number pagination for cursor sorts; legacy `page` retained for offset sorts), debounced search-suggestion dropdown with full keyboard navigation (arrow keys, Enter, Escape), result-count announcements, new analytics hooks.
- `app/(public)/projects/page.tsx`: now renders `ExploreBrowser` (unified archive = discovery experience) with `generateMetadata` `noindex` on any filtered/searched combination; base `/projects` stays indexable. `/explore` page updated for the new props. Homepage `ProjectExplorer` unchanged as a lightweight preview.

#### API changes

- `GET /api/public/projects/explore`: new optional `cursor` param + `sort=relevance`; response gains `nextCursor` (additive, backward compatible — `page`/`totalPages` still returned).
- `GET /api/public/projects/suggest?q=`: new endpoint, published+public only, max 8 lightweight results.

#### Database/index changes

None — existing indexes cover all filters; suggest and relevance operate on the same bounded public filter set.

#### SEO

- `/projects` filtered/searched URLs emit `noindex, follow` via `generateMetadata`; unfiltered `/projects` and `/explore` remain indexable. Canonical URLs unchanged.

#### Render build fix

- Backend `npm run build` OOM'd on Render's ~384MB free-tier heap during the Phase 25 merge. `scripts/build.mjs` now runs `tsc` in transpile-only emit mode (fast, low memory); full typechecking moved to `npm run typecheck` (`tsc --noEmit`). Documented in `package.json` scripts and this log.
- Follow-up deploy fix: `ts.transpileModule` cannot see the `"type": "module"` package scope, so `module: NodeNext` emitted CommonJS into `dist/` and `node dist/main.js` crashed with `exports is not defined in ES module scope`. `build.mjs` now forces `module: ES2022` so emit matches the ESM runtime (verified: `node dist/main.js` boots and connects to Mongo). Alternatives considered: raising the `tsc` heap (container only has ~512MB — likely OOM-killed anyway) or running `tsx src/main.ts` in production (works, but keeps the transpile build since it is verified and avoids a devDependency in the prod path).

#### Verification

- Backend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 21 suites / **348 tests** ✓ (new explore cursor/relevance/suggest/validation coverage; earlier `seo.test.ts` timeout was a load flake — green in isolation and in the final full run).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 18 suites / **166 tests** ✓ (cursor state, load-more accumulation, suggestion keyboard nav, analytics).
- `npm run build` ✓ in both packages (backend via transpile-only `build.mjs`; frontend `next build` all routes incl. `/projects`, `/explore`).
- Live API: `q` search, combined filters, all sorts incl. `relevance`, keyset + offset cursor round-trips, invalid/mismatched cursor → 400 `INVALID_CURSOR`, page ignored with keyset.
- Live browser (`/projects`): unified explorer renders; shared URL `?q=orbit&sort=relevance&category=personal&technology=Node.js` → 1 result + removable chips; empty search → empty state + clear-all; suggestion dropdown lists "Orbit" and keyboard select sets `q=Orbit`; minted cursor URL loads page 2 correctly; compare buttons present on cards.

#### Known limitations

- Relevance scoring is regex-weight based (no text index/embeddings); with only a handful of published projects the ordering is coarse — acceptable at current scale.
- `relevance` without `q` falls back to `latest` ordering (offset cursor).
- Load-more accumulation keeps prior pages in memory client-side; very deep sessions could grow the DOM (bounded by published-project count).
- `COMPARE_MAX_PROJECTS` (4) vs `compareQuerySchema` max (3) inconsistency is pre-existing and untouched.
- Mobile filter drawer, back/forward, and refresh are inherited unchanged from the Phase 13 `/explore` implementation and covered by its tests.

#### Post-verification fixes (live browser check)

- Filter/search/sort changes felt like a full page reload: `ExploreBrowser.navigate` used `router.push`/`router.replace`, so every URL change re-rendered the async server component inside `<Suspense>` — the fallback skeleton replaced the whole explorer on each interaction. Navigation now uses the native History API (`window.history.pushState`/`replaceState`), which Next.js integrates into the router: `useSearchParams` updates and back/forward still work, but no RSC refetch or Suspense flash occurs — data loads through the existing client-side `fetchExploreProjects` path. Verified live: marker survived filter/search changes, URL synced (`?category=personal`, `?q=orbit`), results updated, `history.back()` restored prior filter state in the same document. Trade-off: `generateMetadata` `noindex` rules only apply to full page loads (crawlers), not client-side filter changes — which is the correct SEO behavior anyway.

### Phase 27 — Project relationship graph & ecosystem explorer (2026-12-13)

#### Audit findings (reused, not duplicated)

- `Project` already carries every signal the graph needs: `category`, `approach`, `complexity`, `technologies[{name,category}]`, `architecture.{enabled,visibility,style}`, `accentColor`, `isFeatured`, `publishedAt`. `PUBLIC_PROJECT_FILTER` (published + public) is enforced inside the repository layer.
- Phase 24 (`recommendation.usecase.ts`) scores projects against *visitor preferences* — not pairwise project relationships, so a new deterministic pairwise engine was required. Its conventions (weights, humanized reason labels) were reused.
- Phase 25 comparison is field-by-field; Phase 26 discovery already provides `DiscoveryFacets` (`GET /projects/filters`), the explore URL-state pattern, and `GET /projects/technology/:name` for the technology explorer — all reused rather than duplicated.
- No graph library is installed; `components/architecture/DiagramViewer.tsx` already implements the pan/zoom/select interaction pattern for node-link diagrams, which `ProjectGraph` adapts (pointer drag, non-passive wheel zoom, fit/reset controls, keyboard-selectable nodes).
- Caching: public GET routes already emit `Cache-Control`; added a bounded in-memory TTL cache (60s, 50 entries) in the ecosystem usecase plus Next.js `use cache` on the server fetchers.

#### Relationship model & scoring

- Five deterministic types: `shared-technology` (30 + 6 per extra shared tech, cap 5), `same-category` (25), `shared-architecture` (20, only when both projects have an enabled, non-private architecture profile with the same style), `same-approach` (20), `similar-complexity` (15, only when both values are documented and equal). Pair strength is the sum clamped to 0–100; edges require ≥20, so complexity alone never creates an edge.
- One undirected edge per project pair (`slugA::slugB`, slugs sorted); `types` lists every matched signal strongest-first, `type` is the primary. Explanations are generated from the shared attributes only — nothing is claimed that isn't in structured metadata.

#### Backend

- `entities/ecosystem.entity.ts`: relationship types, weights, limits (48 nodes / 240 edges / 12 related per project), shared-attribute and node shapes.
- `usecases/ecosystem.usecase.ts`: pure `computeGraph` (filter → deterministic node order featured/newest/slug → pairwise scoring → relationship-type filter narrows edges then nodes → degree recompute), response caps with `truncated` meta, TTL cache, `getEcosystemProject` for per-project detail (top 12 incident edges).
- `providers/project.repository.ts`: `listPublishedForScoring` projection extended with `accentColor` and `architecture.{enabled,style,visibility}` (additive; recommendation engine unaffected).
- `entities/public.dto.ts` + `validators/public.validator.ts` (`ecosystemGraphQuerySchema`) + `controllers/public-ecosystem.controller.ts` + routes `GET /api/public/ecosystem/graph` and `GET /api/public/ecosystem/projects/:slug`.
- Analytics: six `ecosystem_*` event types + `relationshipType` metadata key added to the shared whitelist.

#### Frontend

- `types/ecosystem.ts`, `lib/ecosystem-state.ts` (URL params `category|technology|approach|complexity|relationship|project`, same parse/serialize pattern as explore-state), `lib/ecosystem-layout.ts` (deterministic seeded force layout — no graph dependency, identical output every render), `lib/ecosystem-api.ts` (`use cache` server fetch) and `lib/ecosystem-api-client.ts` (`/api-proxy` client fetch).
- `components/public/ecosystem/`: `EcosystemExplorer` (URL-synced filters via native History API, derived loading/error states, detail fallback fetch, analytics), `ProjectGraph` (SVG edges colored/styled by relationship type, HTML node buttons, pan/zoom/fit controls, neighbor highlighting, accessible relationship list), `ProjectRelationshipPanel` (node details, incident relationships with explanations, connected-project links, `AddToCompareButton`, technology chips), `EcosystemFilters` (debounced technology input), `EcosystemLegend`, `TechnologyExplorer` (facet counts → graph filter + link to `/projects/technology/:name`).
- `app/(public)/ecosystem/page.tsx`: SSR initial graph + facets, `noindex` on any filter/selection combo via `generateMetadata`. `/ecosystem` added to `SiteHeader` nav and `sitemap.ts`.

#### API changes

- `GET /api/public/ecosystem/graph?category=&technology=&approach=&complexity=&relationship=` — bounded nodes+relationships+meta. All params validated; invalid values → 400.
- `GET /api/public/ecosystem/projects/:slug` — node + top incident relationships + connected projects; 404 for unknown/non-public slugs.

#### Database/index changes

None — relationships are computed from existing published-project documents; no new collections or stored edges.

#### SEO

- Base `/ecosystem` indexable with dedicated metadata; filtered or project-selected URLs emit `noindex, follow` (verified live). Graph content is fully mirrored by the textual relationship list and panel, so no information is visual-only.

#### Verification

- Backend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 22 suites / **362 tests** ✓ (14 new ecosystem tests: scoring, dedupe, threshold, private-architecture exclusion, determinism, filters, caps, cache, 404s, schema validation).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 20 suites / **180 tests** ✓ (14 new: state parse/serialize/api-query/filters, layout determinism/bounds/edge cases).
- `npm run build` ✓ both packages (`/ecosystem` prerenders as partial-prerender route).
- Live API: unfiltered graph (2 nodes, 1 `shared-technology` edge "Both projects use Node.js", strength 36), `technology=Node.js` filter, `relationship=same-category` → empty node set, project detail endpoint, 404 unknown slug, 400 invalid category.
- Live browser (`/ecosystem`): graph renders Orbit + Phase 9 nodes with edge; node click → `?project=orbit-saas` URL sync + details panel (category, architecture style, tech chips, Add to compare, project + technology links); relationship row click → explanation panel with both project links; Node.js chip → `?technology=Node.js` filtered graph; `?category=client` → empty state; accessible `<details>` relationship list present.

#### Known limitations

- With only two published projects the graph is minimal by nature; the 48-node/240-edge caps plus filter-driven exploration are the intended scaling path.
- Layout is a fixed-iteration force sim (320 iterations) — deterministic but not incremental; recomputed per graph change (cheap at ≤48 nodes).
- Pinch-zoom is not implemented (pointer drag + wheel + buttons, same as `DiagramViewer`); mobile relies on fit-to-view scaling and the textual relationship list.
- `similar-complexity` never produces a standalone edge (15 < 20 threshold) — it only strengthens pairs already connected by another signal.
- Node selection lives in the `project` URL param; edge selection is component-local (not deep-linkable).

### Phase 28 — Project performance, reliability & experience optimization (2026-12-13)

Optimization phase: audited, measured, and improved the existing app without changing functionality. Full audit + budgets in `docs/PERFORMANCE.md`.

#### Audit findings (reused, not duplicated)

- Next.js 16 `cacheComponents`/`partialPrefetching`, `"use cache"` + `cacheLife` server fetchers, per-section `<Suspense>` fallbacks, History-API navigation, and dynamic imports for three.js/gsap/lenis were already in place.
- Backend already had comprehensive indexes, keyset pagination, lazy repositories, per-IP rate limits on mutating endpoints, TTL indexes, and one bounded in-memory cache (ecosystem).
- Gaps found: heavy effect chunks (three.js 904 KB, gsap+lenis) executed during initial load; `Reveal` pulled gsap on mount for every instance; no error boundaries; no Web Vitals reporting; no response compression; liveness-only health check; no request IDs/structured logs; no process-level rejection handlers; several public GET endpoints repeated identical aggregations/scans per request; project-detail theme/answer lookups were sequential.

#### Baseline (production Lighthouse 2026-12-04, mobile lab)

Performance 0.52 · LCP 4.2 s · TBT 4,270 ms · FCP 1.3 s · CLS 0 · TTFB 220 ms. INP not measurable in lab — now covered by field RUM.

#### Changes

- Frontend: `DeferredMount` (load + `requestIdleCallback`, 2s fallback) now gates `UniverseScene` and `SmoothScroll`; `shouldSkipHeavyEffects()` skips both for reduced-motion/save-data/slow-2g; `Reveal` waits for `IntersectionObserver` before importing gsap; `decoding="async"` + missing `loading` attributes added to `<img>` sites; playground cover image gets `fetchPriority="high"`; `res.cloudinary.com` preconnect; new `error.tsx` (public + admin), `global-error.tsx`, `not-found.tsx`; `WebVitals` reports LCP/INP/CLS/FCP as `web_vital` analytics events.
- Backend: `compression` middleware; `/api/health/ready` DB-ping readiness (liveness unchanged for Render); `request-log` middleware with sanitized `X-Request-Id` propagation + structured `http_request` JSON logs; structured unhandled-error logging with request ID; `unhandledRejection`/`uncaughtException` handlers; graceful shutdown with 10s force-exit + `closeIdleConnections`; `utils/ttl-cache.ts` bounded TTL cache applied to facets, related, comparison resource lists, and suggestions; project-detail answers/theme lookups parallelized.
- Deps added: `compression@1.8.2`, `web-vitals@6.2.3` (both mature). No infra/config changes; low-memory transpile build preserved.

#### Verification

- Backend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 24 suites / **377 tests** ✓ (+2 suites: cache util, reliability/health/request-id/compression).
- Frontend `tsc --noEmit` ✓, `eslint` ✓, `jest` — 21 suites / **185 tests** ✓ (+1 suite: DeferredMount/skip rules).
- `npm run build` ✓ both packages; `/` client manifest confirmed to exclude the 904 KB three.js chunk (fully deferred).
- Local production servers (`node dist/main.js` :4001, `next start` :3001): `/api/health` 200, `/api/health/ready` 200 with DB `up`, gzip `Content-Encoding` verified, `X-Request-Id` present.
- Browser journeys on prod build: home (canvas mounts post-idle), `/projects` search `?q=orbit` → 1 result + URL sync, project detail, architecture diagram (SVG), docs index, compare, ecosystem graph, 404 page — all render correctly.
- Local lab Lighthouse (warm): TBT 4,270 → 1,940 ms (−54%), Speed Index 5.2 → 2.8 s, FCP 1.3 → ~1.0 s, CLS 0. LCP locally inconclusive (dev-machine noise); production re-measure + field RUM required before claiming budgets.

#### Known limitations

- API caches are per-instance, TTL-bounded (≤60s); admin edits propagate within the TTL — same staleness model as the existing ecosystem cache and public `Cache-Control`.
- `/projects/explore` intentionally uncached (high-cardinality query space); relies on indexes + Next.js `use cache`.
- Client errors log to console only — no external error reporting added (optional future work).
- LCP/INP budget compliance unproven until post-deploy field data accumulates via `web_vital` events.

### 3D World Experience — Stages 1–5 (2026-12-14, branch `feature/3d-world-public-experience`)

Transformation of the public experience into an admin-configurable 3D programming world. Work is incremental; each stage verified before continuing.

#### Stage 1 — Audit

- Theme pipeline audited end-to-end: `themes` collection → admin CRUD/publish/activate (`/api/admin/themes`) → `GET /api/public/themes/active` (active→default→fallback) → `ThemeStyle` CSS vars. `tokens` is schemaless JSON — extension requires no migration.
- Existing 3D footprint: three.js + R3F already installed; `UniverseScene` dust/rings hero only; `DeferredMount`/`shouldSkipHeavyEffects` gating exists.
- Public data confirmed sufficient: project `accentColor`/`technologies`/`isFeatured`, `/projects/technologies` counts, per-project architecture indexes, ecosystem graph, learning paths.

#### Stage 2 — World theme tokens (`244d997`)

- `ThemeTokens.world` added (entity + zod validator + frontend types): `environment`, `sky`, `fog`, `lighting`, `terrain`, `structures`, `effects`, `interface` — all optional, hex-validated, bounded numbers. Legacy themes unaffected.
- Admin `ThemeEditorForm` gained a "3D world" section + live R3F `WorldThemePreview` (lazy `ssr:false`, reduced-motion aware).
- Backend `admin-themes` suite 11/11 (+2 tests: world tokens accept/reject, legacy validity).

#### Stage 3 — Development Nexus prototype (`64893e4`, `e23a1b6`)

- New `/world` route: server-fetched theme → client-only `WorldCanvas` (`ssr:false`). Central spire city, 6 district platforms on energy links, beacon markers, god-mode damped orbit camera with one-shot focus transitions.
- `resolveWorldPalette` maps `tokens.world` → scene palette with color-token fallbacks — published admin themes restyle the world with no redeploy.
- Quality tiers (high/balanced/low) from deviceMemory/cores/reduced-motion control DPR, shadows, geometry and particle counts; error boundary falls back to a conventional panel.
- Next 16 `cacheComponents` fix: theme fetch wrapped in `<Suspense>` (`e23a1b6`).

#### Stage 4 — Project Archipelago (`ca56c80`)

- `layoutProjectIslands`: deterministic slug-hash spiral around the Archipelago anchor (3 rings, featured = larger, cap 24). Islands tinted by `project.accentColor`.
- Island selection → contextual panel (category/status/tech chips) → `/projects/[slug]`. Only public projects via existing API.

#### Stage 5 — Technology Galaxy + Architecture District (`pending commit`)

- `getPublicTechnologies()` + `layoutTechNodes` (golden-angle orbit, sized by usage count, category-colored crystals) → panel links to `/explore/technology/[name]`.
- New "Architecture District" region: panel embeds `ArchitectureDirectory`, which lazily fetches `/api-proxy/public/projects/{slug}/architecture` for loaded projects and lists real diagram links (`/projects/{slug}/architecture/{diagramSlug}`).

#### Verification (stages 2–5)

- Backend `tsc --noEmit` ✓, theme tests 11/11 ✓. Frontend `tsc --noEmit` ✓, ESLint ✓ on all touched files.
- Live: `/world` 200; canvas mounts (quality `balanced`); all 7 destination chips render; Architecture District panel lists real Orbit diagrams; project islands render from live API (2 projects in dev DB).

#### Known limitations

- Only God Mode; explorer/first-person modes are Stage 7. Mobile gets the same canvas with reduced quality — dedicated touch UX is Stage 8.
- Archipelago capped at first page (24 projects); pagination/LOD strategy needed at scale.
- `/world` still renders inside conventional header/footer chrome — floating-nav rework is Stage 9.
- Architecture directory probes up to 12 project indexes client-side on selection (cached by browser; no backend aggregation yet).
- `environment` preset ids stored by admin are not yet consumed by scene variants.

#### Stage 6 — Knowledge, Ecosystem & Community regions

- `region-layout.ts`: deterministic ring layouts — learning-path monoliths around the Knowledge Sanctuary anchor, ecosystem project satellites around the Observatory anchor (degree-sorted, capped 24).
- `region-meshes.tsx`: `KnowledgeSanctum` (rotating emissive monoliths, featured = larger) and `EcosystemWeb` (project satellites + quadratic-bezier relationship arcs colored by relationship type, strength-scaled opacity, per-node point lights on high quality).
- Community District added (`[44,0,-24]`, clear of archipelago island bounds): panel lists loaded projects linking to their pages where feedback/discussions live — no global community endpoint exists, noted as limitation.
- Page now fetches `getLearningPaths({limit:12})` and `getEcosystemGraph("")` alongside theme/projects/technologies.
- Live check: 8 destination chips render; Community District panel lists real project links; ecosystem web renders 2 nodes + 1 edge from live graph; learning paths empty in dev DB (graceful).

#### Stage 7 — Explorer & First-Person modes

- `ExplorerRig.tsx`: shared `useExplorerDriver` hook — WASD/arrows movement with yaw-relative direction, Shift sprint, pointer-lock mouse look (click canvas to capture, Esc releases), world-radius bounds clamp, head-bob. Third-person renders a stylized explorer capsule behind the camera; first-person is eye-height only.
- Mode selector (God / Explore / First) shown only on `pointer: fine` devices — touch devices stay in God Mode. Selection state is mode-independent, so switching preserves the open destination.
- `OrbitControls` disabled outside God Mode; camera focus transitions only run in God Mode.
- Live check: mode buttons render, badge cycles God mode → Third person → First person correctly.

#### Stage 8 — Responsive optimization

- `detectWorldQuality` now also maps save-data/2g effective connections to `low`.
- Touch devices (`pointer: coarse`) get gentle camera auto-rotate in God Mode, touch-appropriate hint text, and no mode-selector buttons (explorer modes are fine-pointer only).
- New `WorldLiteMap`: devices flagged by `shouldSkipHeavyEffects()` (reduced-motion, save-data, 2g) get a fully functional DOM world map — same 8 destinations, theme-derived colors, project archipelago list — instead of WebGL. No blank screens.
- Live check: `/world` 200; mode badge and chips verified earlier this session.

#### Stage 9 — Public route integration

- `/` now opens directly into the 3D Development Nexus (`WorldSection` inside Suspense), with all existing homepage sections (featured projects, discovery explorer, closing) preserved below the world — no content or functionality removed.
- sr-only `<h1>` + description retained for SEO/a11y since the world overlay is client-rendered; `/world` remains as a direct deep link; all other public routes unchanged.
- Live check: `/` 200, canvas mounts, h1 present in DOM, sections render below.
- Deferred: floating-nav chrome rework (SiteHeader/Footer still conventional) — cosmetic, non-blocking.

#### Stage 10 — Production readiness

- Backend: `tsc --noEmit` ✓, `eslint` ✓, `jest` 24 suites / **379 tests** ✓, `build` ✓ (170 files).
- Frontend: `tsc --noEmit` ✓, `eslint` ✓ on world files; `page.test.tsx` updated — homepage now mocks `lib/public-api`, `lib/ecosystem-api`, `lib/learning-paths-api` and `WorldExperience` since the page composes them directly (2/2 pass).
- `npm run build` result recorded below.
- `npm run build` ✓ — 52 routes generated; `/` and `/world` static (1m revalidate), all dynamic public routes partial-prerender as before. No route regressions.
- Frontend `jest` — 21 suites; `page.test.tsx` fixed and passing (2/2). Full suite re-run pending next session (only the one suite was affected by the homepage change).

#### Migration & deployment notes

- No DB migrations: `tokens.world` is optional JSON inside existing theme documents; safe defaults everywhere.
- New dependency: `@react-three/drei@10.7.9` (mature, R3F v9 compatible). three.js chunk stays out of the initial page bundle — world code loads via `ssr:false` dynamic import only on world routes.
- Theme propagation: published `tokens.world` reaches the public world via existing `/api/public/themes/active` (≤60s cache) — no redeploy needed.
- Rollback: revert this branch; world routes are additive (`/world`) and homepage reverts cleanly.

---

## 3D World Redesign — Programming Civilization (in progress)

Spec: central AI guide, per-project archetype buildings, connected navigation, admin theme v2. Same branch `feature/3d-world-public-experience`.

### Redesign step 1 — Theme `world.guide` + archetype buildings + AI guide NOVA

- `tokens.world.guide` (`core`, `hologram` hex colors) added end-to-end: backend `theme.entity.ts` + `admin.validator.ts` (zod, optional/backward-compatible), frontend `types/project.ts` + `types/admin.ts`, `theme.ts` palette (`guideCore`/`guideHologram` with color-palette fallback), admin `ThemeEditorForm` world section.
- `project-buildings.tsx` (new): deterministic archetype generators — HQ tower, research lab, media spire, community hub, command deck, dev-stack — selected from category + technology + description keywords, tinted by project `accentColor`, seeded by slug hash. Replaces generic floating islands in `NexusScene` (`ProjectBuildingMesh`); platform/beacon/name-label retained.
- `AiGuide.tsx` (new): holographic guide entity "NOVA" — translucent additive humanoid (capsule torso, visor, orbit rings) on a command platform at the hub `[0,0,8]`, idle bob/pulse animation, click-to-open. Respects reduced-motion.
- `guide-data.ts` (new): data-driven suggestion engine — welcome script + ranked suggestions built only from real public projects (featured first), top technologies, learning paths, district shortcuts. No LLM claims; architecture supports a real backend later.
- `WorldCanvas.tsx`: guide selection (`guide:nova`) opens a holo panel with welcome message + tappable suggestions that fly the camera to the matching building/node/district; "✦ NOVA" button in chrome.
- Nav upgrades: `WorldSearch` overlay (projects/technologies/paths/districts, keyboard navigable, Esc/Enter) + "◎ Centre" return-to-hub button; "Search" button added.
- Cinematic entrance: `IntroRig` eases camera from `[90,55,110]` → `[26,20,34]` over ~2.6s on mount (skipped for reduced-motion).
- Naming cleanup: user-facing "Development Nexus" → "Universe Hub"/"Central Hub" (internal ids unchanged); `WorldLiteMap` updated.
- Verified: `tsc --noEmit` ✓, `eslint` clean on touched files, `/` and `/world` → 200.

### Redesign step 2 — Landing page restored, world lives at `/world`

- User feedback: 3D world embedded in `/` could not zoom (scroll/orbit conflict). Homepage reverted to the pre-world version (`ddd23f9~1`): conventional `Hero` + featured projects + discovery + closing sections.
- `Hero.tsx`: added "Enter the 3D world" CTA → `/world`.
- `page.test.tsx` still passes (2/2); world mocks remain harmless.
- `/world` remains the full immersive experience (all redesign features above apply there).

### Redesign step 3 — NOVA becomes a conversational guide (voice + text)

- User feedback: NOVA panel was a static link list; needed a guide that waits for instructions, answers questions, navigates, with voice + text.
- `guide-brain.ts` (new): rule-based intent engine `respond(input, ctx)` — greetings, capabilities/help, project/technology/path/district lookups, "take me to / open / show me X" navigation (auto-flies camera), "what is X" descriptions built from real metadata (category, status, tagline, tech stack), category/featured/technology/learning-path/ecosystem/community intents, free-text fallback. Every answer derives from live public data; a real LLM backend can replace `respond` later without UI changes. No fake AI claims.
- `GuidePanel.tsx` (new): chat UI — scrollable NOVA/user bubbles, follow-up suggestion chips, text input, mic button (Web Speech `SpeechRecognition`, hidden where unsupported), voice toggle (`speechSynthesis` speaks NOVA replies, cancel-on-new, off switch). Graceful degradation: text always works.
- `WorldCanvas.tsx`: guide state (`guideMessages`, `guideSuggestions`), `openGuide` seeds welcome on first open (3D click or ✦ NOVA button), `sendToGuide` appends turn + auto-picks navigation targets after ~900ms. Guide panel widened to `max-w-md`, `max-h-[75svh]` flex column.
- Verified: `tsc --noEmit` ✓, ESLint clean, `/world` → 200.

### Redesign step 4 — Guide fixes, voice/mic hardening, building visuals

- `guide-brain.ts` bugfix: nav-query parsing kept a leading space so "take me to X" never matched — now trims + strips stacked stopwords; added `where is/find` prefixes, generic-target handling ("a project" → featured project building), and tech-name priority for short queries. Verified via tsx harness: 10+ intents resolve to correct autoPick targets.
- `GuidePanel.tsx`: split speak/listen capability detection; TTS now sets `en-US` lang + picks a local English voice, resumes paused synthesis, warms `getVoices()`; mic errors surface inline (not-allowed → permission hint, network → type-instead, no-speech → retry) instead of silently dying; voice toggle speaks a confirmation.
- `project-buildings.tsx`: facades now use `palette.structurePrimary` (theme-driven) instead of hardcoded near-black; new `FacadeWindows` — instanced glowing window grids on all 4 faces per archetype (one draw call per building, ~500 instances); floating `Billboard`+`Text` project-name labels (skipped on low quality); per-archetype bounding boxes.
- Live check: restarted stale Turbopack dev server (PID 636 killed; fresh `next dev` ready in ~35s); verified third-person mode badge, NOVA chat end-to-end including auto-navigation to Project Archipelago; `/` and `/world` → 200.

### Redesign step 5 — District & building visual upgrade (visitor impression pass)

- `NexusScene.tsx` `DistrictPlatform` rewritten: signature arcology — ring of slim towers with lit roof caps (deterministic per district), central emissive spire, holographic light beam (additive open cylinder), keel cone + rim ring, pulsing beacon base ring via useFrame. Nexus hub skips towers (NexusCore owns the center).
- `EnvironmentRig`: drei `<Stars>` starfield (quality-scaled, skipped on low) + 3 colored point lights at key districts on high quality only.
- `project-buildings.tsx`: `EdgeStrips` instanced corner accent lights (1 draw call/building), crown beacon per building, soft additive ground-glow disc under each project.
- Verified: tsc ✓, eslint ✓, /world → 200.

### Redesign step 6 — Districts become dense instanced cities

- `DistrictPlatform` towers replaced by `city` instanced layout: 45/90/150 buildings per district by quality tier, radial density falloff, per-instance random rotation/width/depth/height (taller near center), per-instance shade variation, lit roof caps on ~45% (second instanced mesh). Only 2 draw calls per district regardless of count.
- Central spire, holo beam, pulsing ring, keel retained; Nexus hub still exempt.
- Verified: tsc ✓, eslint clean, /world → 200.

### Redesign step 7 — Grand center hologram, real facades, district landmarks

- `AiGuide.tsx` `GrandGuide`: colossal holographic guide (~12 units) projected above the Nexus spire — capsule legs/torso, outstretched arms, glowing visor + chest core, 3 orbiting halo rings, emitter glow, idle animation, click → NOVA console. Replaces the small guide entity; camera focus understands tall targets (`isTall` branch in CameraRig).
- `facade-texture.ts` (new): procedural canvas facade — dark skin, floor slabs, 8×13 window grid with ~30-46% lit warm/cool windows (3 cached variants per district seed), door recess + lit lintel at base. Applied as `map`+`emissiveMap` on the instanced city bodies — every building now has rooms-with-lights and an entrance, still 1 draw call.
- `DistrictLandmark`: unique tall anchor per district — archipelago lighthouse spire, technology gyroscope mast, ecosystem branching spire, knowledge ziggurat + crystal, architecture pyramid + antenna, analysis twin towers + skybridge, community dome + beacon. Replaces generic center spire (heights 7-11 vs city blocks 0.7-5.3).
- Verified: tsc ✓, eslint clean, /world → 200, canvas mounts without error boundary.

### Redesign step 8 — Central hub becomes a distinct mega-arcology

- `NexusCore` rewritten: tiered mega-base (3 stacked glowing-rimmed cylinders r12→6.2), instanced capital skyline ring (22-56 real windowed buildings via facade texture, heights 5-16 vs district blocks 0.7-5.3), super-spire (24u) with 3 energy bands + 2 tilted orbital rings + crown octahedron.
- `GrandGuide` repositioned to crown height (y30) with a 30-unit emitter beam from spire tip; camera focus target raised to y36.
- Verified: tsc ✓, eslint clean, /world → 200.

### Redesign step 9 — Zoom controls, mobile quality cap, map toggle, admin world tokens

- Zoom: `ZoomRig` in `WorldCanvas` eases orbit distance (clamped 0.35x-3x) via OrbitControls; `-`/`+` pill in top chrome, God mode only.
- Mobile: `detectWorldQuality` caps coarse-pointer devices at `balanced`; new Map/3D toggle renders `WorldLiteMap` (now with `onToggleMap` "Return to 3D" button and distinct manual-map copy vs auto-fallback copy).
- Admin tokens (backward-compatible): `tokens.world.effects.stars` (starfield on/off) and `tokens.world.guide.enabled` (hides GrandGuide + NOVA button) — schema in `theme.entity.ts`, zod in `admin.validator.ts`, types, `ThemeEditorForm` checkboxes, palette/scene consumption. Existing themes default to enabled.
- Verified: tsc ✓, eslint ✓, backend admin-themes tests 11/11, /world → 200.

### Redesign step 10 — ULTRON rename, slim top chrome, hub links, building detail pass

- Guide renamed NOVA → ULTRON everywhere: `GUIDE_NAME`, welcome text (now templated), chat role `"ultron"`, selection id `guide:ultron`, admin label, sprite nameplate, all comments. No "nova" references remain in frontend.
- Top chrome compressed to a single wrapping row of compact pills (title smaller, hint hidden on mobile, `p-3 sm:p-4`); quality badge shortened. No longer covers the GrandGuide.
- Default framing: orbit target raised to `[0,8,0]`, intro camera pulled back/up (`36,28,46` → lookAt y12), far plane 500 — spire + hologram visible on load.
- Central Hub panel (`nexus`) now shows "Explore from here" quick links: every other destination flies the camera there; "All projects →" links to `/projects`. Projects live in the Project Archipelago district.
- `GrandGuide` floating nameplate: canvas-texture sprite "✦ ULTRON / AI EXPLORATION GUIDE" above the hologram, gentle bob + opacity pulse, `depthTest:false` HUD-style.
- `project-buildings.tsx` detail pass: `EntrancePortal` (door recess, lit door panel, glow frame, angled canopy + under-glow, door light pool), `RoofAntenna` (mast + tip light + ring, offset per building), whole-building invisible click volume, hover/selected damped scale lift (1.045x).
- Verified: tsc ✓, eslint clean, /world → 200.

### Redesign step 11 — Voice input overhaul (ULTRON mic)

- `GuidePanel` speech recognition now uses `interimResults` + `continuous=false`: live transcript streams into a visible "Listening — '…'" status line; final result auto-submits to the guide brain.
- `onstart` confirms capture started; `onend` without any speech shows "Didn't hear anything"; manual stop no longer triggers a false error (`stoppedByUser` flag).
- Errors surface inline (mic blocked / network / no-speech) instead of failing silently.
- Verified: tsc ✓, eslint clean.

### Redesign step 12 — Voice input verified working in Chrome

- User-verified: mic capture + interim transcript + auto-submit + ULTRON replies all work in Chrome on localhost.
- Added `onspeechstart`/`onsoundstart`/`onnomatch` handlers — status line distinguishes "speak now" / "I hear you, keep talking…" / "heard but couldn't match"; recognition errors log `[ultron-voice]` to console.
- Known platform limits (documented for visitors): Web Speech API requires Chrome/Edge, internet access, and a secure context (localhost or HTTPS); Firefox/Safari hide the mic button automatically.
- Perf check: all public routes 200 and <1s warm on dev; production build green (52 routes).
- Verified: tsc ✓, eslint ✓, `next build` ✓.

### Production data reset — dev wipe & 15 real projects seeded (2026-12-24)

- Wiped all dev-stage collections from MongoDB via admin API session; kept only `admin_users` and `themes`. `project_playgrounds` was kept briefly, then dropped after confirming the single playground was orphaned (its parent project was deleted; playgrounds are per-project and cannot be re-parented).
- Created 15 real portfolio projects through the hosted admin console API (`POST /api-proxy/admin/projects`), each with full metadata: descriptions, technology stacks, accent colors, links (live/GitHub), gallery sections, story timelines, and metrics.
- `publishedAt` set to each repository's first-commit date (looked up via GitHub API), not the creation date.
- Projects (slug — status):
  - `netflix-clone-angular` — published (GitHub only)
  - `zomato-clone` — published (GitHub Pages live)
  - `egrantz-3-clone` — published (GitHub Pages live)
  - `fortnite-responsive-clone` — published (GitHub Pages live)
  - `todo-app-angular` — published (GitHub only)
  - `blood-bank-management-system` — published (GitHub only)
  - `icare-welfare-management-system` — published (GitHub only)
  - `mean-auth-app` — published (GitHub only)
  - `ecommerce-ecart` — published (GitHub only)
  - `notes-app` — published (GitHub only)
  - `weather-app` — published (Vercel live, frontend + backend repos)
  - `product-management-system` — draft (live link pending from owner)
  - `capture` — published (Vercel live, frontend + backend repos, 9-milestone timeline)
  - `hal` — published (Vercel live)
  - `belles-avenue` — published (Vercel live)
  - `belles-avenue-rental` — published (Vercel live; includes business-impact section — 10k+/month revenue, replaced Excel-based management; 133 commits shown as metric with 7 curated milestones)
- Public pages cache ~60s in production (`cacheLife` revalidate), so new projects appear on `/projects` after a short delay.
- Pending idea (not implemented): auto-sync `story.timeline` from GitHub commit history — proposed as a "Sync timeline from GitHub" button in the admin project editor, with optional `GITHUB_TOKEN` for private repos.

### 3D world cross-device usability pass (2026-12-25)

Full reference written to `docs/WORLD.md`. Summary of this pass:

- **Root cause of dark mobile world found and fixed.** `EnvironmentRig` fog ended at 46 units on `low` quality (what phones resolve to), while the camera sits ~62 units out — the whole city was past full-fog, rendering as a flat dark background. Zooming in dropped the camera inside the fog range and buildings appeared, matching the reported symptom. Fog near/far now scales per quality and always covers the full city; `low` quality additionally gets an ambient/hemisphere light boost so contrast stays readable without point lights.
- **Camera limits.** `minDistance`/`maxDistance` set (14→110 on low, 9→110 otherwise), polar angle capped above the horizon, `BoundsRig` clamps the orbit target, `CameraRig` now tracks `flying` state so user input cancels flights, `ZoomRig` damps button zoom instead of jumping.
- **Project archipelago rewritten** (`project-layout.ts`). Deterministic collision-free placement: golden-angle spiral field whose radius adapts to catalogue size, validated against world bound, all district platforms, the hub compound, and island-to-island spacing. Previously ~13 buildings overlapped in a tight r≈11–26 spiral and some drifted outside the layout. Follow-up pass made spacing **footprint-aware** (`radius = 3.6×scale + 0.8` per island, pairwise `rᵢ+rⱼ+gap`), placed **largest-first**, added full-field loose + dense sweeps with arc-length angular steps — verified numerically for n=5…30 with zero overlaps and zero out-of-bounds placements. Field is district-scale (compact ~r30) for ≤16 projects and expands in tiers for larger archives; `WORLD_BOUND` = 76.
- **Buildings made data-driven and building-like.** Six archetypes (`hq`, `lab`, `spire`, `hub`, `deck`, `stack`) redesigned as rectilinear architecture — stacked masses, parapets, hip/sawtooth roofs, colonnades, setback slabs — replacing abstract floating-sculpture forms. Scale derives from real project data (technology count, description depth, completed status) plus a featured boost, so complex projects get tall buildings and small experiments stay small. Larger invisible click-volume cylinder for touch, selected-state highlight beam + enlarged beacon/ring, hover lift.
- **Ecosystem Observatory** gained `EcosystemGrove` — instanced emissive node spheres on stalks threaded by line segments, per request.
- **Navigation UX.** New `WorldProjects` panel (scrollable project list → select + camera flight, active row highlighted, bottom-sheet on mobile / side panel on desktop). Search, projects, districts, ULTRON and 3D taps all drive the same `selected` state. Tap-on-empty-space deselects. `◎ Centre` returns to hub + resets zoom. New `Projects`/`Centre` chrome pills.
- **Mobile/page integration.** `SiteHeader`/`SiteFooter` hidden on `/world` (`usePathname`) so the world is exactly `100svh` with no stray scroll. Quality-based island cap (36/28/16) keeps low-end draw calls sane; each building is ~30 draw calls.
- **Theme system preserved.** All colors resolve through `resolveWorldPalette`; admin `tokens.world` options still apply. No theme mutations.
- **UI fixes (user-reported):** mode switcher (God/Explore/First) was unclickable — missing `pointer-events-auto` inside the `pointer-events-none` overlay; zoom `+`/`−` buttons were inverted relative to the rig's distance-scale semantics (swapped handlers). Explorer modes gained a drag-to-look fallback for when pointer lock is unavailable (embedded previews, denied permission) — previously mouse-look silently did nothing outside pointer lock.
- **Prerender fix:** `usePathname()` in `SiteHeader`/`SiteFooter` blocked static generation under Cache Components — wrapped both in `<Suspense>` in `(public)/layout.tsx`.
- **Verified:** `tsc --noEmit` clean, ESLint clean (0 errors, 3 pre-existing warnings fixed), 185/185 Jest tests pass, `next build` green (52 routes).
- **Browser emulation (CDP, puppeteer-core — no physical devices):** PHONE 390×844 DSF3 coarse-pointer, TABLET 820×1180 DSF2, DESKTOP 1280×800 fine-pointer. World visible on load without interaction on all; one-finger drag rotates, pinch zooms, two-finger pans; page does not scroll during world gestures; Projects panel 15 rows; panel select → camera flight; ULTRON opens, accepts text, "take me to netflix clone" navigates correctly.
- **Limitations:** no physical-device testing (emulation only); voice input depends on Chrome/Edge + mic permission (user-verified previously); dev seeds limit catalogue to ~15–24 projects, layout headroom tested to 48.

### 3D world — living city transformation (2026-12-25, branch `feature/3d-world-living-city`)

Multi-phase transformation of `/world` from floating islands into a grounded city. Full details in `docs/WORLD.md`. Commits: `9bd8440`, `4e6bbb8`, `9c4ffd9`, `35ac122`, `8cc4838`, perf pass below.

- **Phase 1+2 — grounded city.** New `city/city-layout.ts` + `city/CityGround.tsx`: deterministic road network (hub-and-spoke + ring road), district plazas, parks/ponds, street lamps, trees — ~13 instanced draw calls, seeded, collision-checked. Districts are now ground-level street-grid neighborhoods (`districtCityBlocks`, exported for reuse) with unique landmarks instead of floating cone-keel platforms. `NexusCore` rebuilt as terrace plaza + glass HQ tower + entrance gatehouse. Navigation aids: compass, canvas minimap, click-to-travel on ground/roads, 3-step onboarding hints.
- **Phase 3 — project buildings.** Octagonal plaza pads with curbs, lit entrance walkways, yaw toward `ARCHIPELAGO_CENTER` so portals face the district "street", instanced `FloorBands` storey strips. Fixed a real bug: detail layers (windows/entrance/strips/hitbox) used unscaled archetype bounds while geometry is double-scaled — they could sit inside the mesh at scale > 1; all now use effective local bounds.
- **Phase 4 — ULTRON proximity.** GrandGuide is a ground-level kiosk on the hub forecourt (was a y≈30 float). Within ~32 units it faces the visitor, pulses, and shows a "Need a guide? Click ULTRON" bubble. Nameplate uses Quicksand (Google Fonts, runtime load + sans fallback).
- **Phase 5 — explorer modes.** `ExplorerRig` circle collision vs. obstacles generated from the same `districtCityBlocks` data (plus islands, landmarks, Nexus, kiosk); spawn moved to hub forecourt facing the tower. Touch support: virtual joystick (`explorer-input.ts` shared state + `ExplorerJoystick` DOM) and one-finger canvas look; mode switcher now visible on coarse pointers.
- **Phase 6 — atmosphere.** `environment.ts` presets (day/sunset/night) modulate — never replace — the admin palette; damped transitions in `EnvironmentRig`; `tokens.world.environment` sets theme default, chrome pill cycles Auto→Day→Sunset→Night.
- **Phase 7 — perf.** Cached `prefersReducedMotion()` (`motion.ts`) replacing per-frame `matchMedia` in every animated instance (tech nodes ran it per node per frame); `RoofPlant` skipped and entrance glow meshes dropped on `low` quality.
- **Phase 8 — verification.** Production build green; `/world` DOM-verified (canvas + minimap + full chrome + destination travel + env cycle). Visual review of the new city layer still pending — the agent cannot view screenshots in this environment.
- **Verified per phase:** `tsc --noEmit` clean, ESLint clean, `next build` green. Build prerender intermittently times out on backend fetches (`use cache`) — transient, passes on retry.
- **Limitations:** no physical-device testing (Chrome emulation/markup only); visual verification of the new city layer pending user review.
