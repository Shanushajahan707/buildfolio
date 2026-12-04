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
