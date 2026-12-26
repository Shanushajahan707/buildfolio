# Project Universe

Project Universe is an independent platform for presenting, documenting, managing, and exploring software projects. It is designed as a dedicated project world rather than a conventional portfolio section — a public showcase with immersive storytelling, interactive documentation, guided tours, live playgrounds, curated learning paths, and health monitoring, plus a private admin console for managing all of it.

## Current status

Phases 1–26 are complete and merged to `main`; Phase 27 (project relationship graph & ecosystem explorer) is implemented on `feature/phase-27-ecosystem-explorer`. The interactive 3D world living-city transformation is complete on `feature/3d-world-living-city` (pending merge). The platform is **deployed and verified in production**: frontend on Vercel (`https://shanubuildfolio.vercel.app`), backend on Render (`https://shanubuildfolio.onrender.com`), data on MongoDB Atlas. See `docs/DEPLOYMENT.md` and `docs/OPERATIONS.md` for operations, and `docs/IMPLEMENTATION_LOG.md` for the verification record.

## Platform features

### Public experience

- **Project storytelling pages** — typed, reorderable content sections rendered through a safe component registry (no arbitrary HTML), with featured projects, pagination, and resilient loading while the backend cold-starts.
- **Project discovery & exploration** — explore by category and technology, plus a project comparison view.
- **Project ecosystem explorer** (`/ecosystem`) — an interactive relationship graph where every published project is a node and deterministic, explainable edges connect projects that share technologies, categories, development approaches, complexity levels, or public architecture styles. Includes pan/zoom graph navigation, node and edge selection with human-readable explanations, URL-synced filters, a technology explorer, an accessible text list of all relationships, and comparison integration.
- **Documentation engine** — admin-authored documentation groups and pages per project with architecture-diagram embeds and endpoint references.
- **Architecture visualization** — interactive system diagrams with nodes linked to docs and API endpoints.
- **Guided tours** — step-by-step walkthroughs with typed targets resolved against live project data, a public player with local progress, contextual previews, and privacy-safe analytics.
- **Interactive playgrounds** — six module types (interactive UI catalog, API playground, simulated app, data visualization, guided demo, external sandbox) with bounded mock API execution — never a proxy, never visitor code execution.
- **Curated learning paths** — cross-project learning journeys with ordered sections, ten resource types (projects, stories, docs, architecture, tours, playgrounds, external links, custom content, knowledge checks, practical exercises), server-side-scored assessments, browser-local progress, and admin analytics.
- **Health monitoring & status pages** — SSRF-hardened probing of live demos, APIs, sites, docs, and repos with incidents, measured uptime, 30-day charts, and public status pages.
- **SEO intelligence** — automated audits (25 deterministic rules), metadata/structured-data generation, sitemap management, and internal-link suggestions.
- **Community feedback** — visitor comments/feedback on projects with admin moderation.
- **Privacy-safe analytics** — consent-gated, batched event pipeline with session rollups, daily aggregates, tour engagement funnels, and admin dashboards. No IPs, names, or fingerprints stored.
- **Dynamic themes** — themes stored as data, applied via CSS variables; per-project theme overrides with a safe default fallback.
- **Interactive 3D world** (`/world`) — a living futuristic programming city: a grounded street network with roads, district plazas, parks and street lighting; a Central Hub terrace with a glass HQ tower, entrance gatehouse and the ULTRON guide living as a ground-level kiosk (proximity-aware, voice + text chat); eight themed districts rendered as street-grid neighborhoods with unique landmarks; and a unique archetype building per published project (HQ tower, research lab, media spire, community hub, command deck, dev stack) chosen from real project metadata, each on a plaza pad with a street-facing entrance. Includes click-to-travel, compass, minimap, search, destination navigation, first/third-person explorer modes with collision (desktop WASD + touch joystick), day/sunset/night atmosphere presets, a flat-map fallback for touch/low-power devices, and admin theme tokens for world colors, particles, starfield, guide visibility and environment.

### Admin console

Private dashboard at `/console` covering: project CRUD and storytelling editor, media uploads, theme studio, custom questions, documentation, architecture diagrams, tours, playgrounds, learning paths, monitoring configuration and incidents, analytics reports, SEO tools, community moderation, and security/session management. All protected endpoints verify the session server-side — the UI is never the security boundary.

## Product goals

- Public visitors can discover and explore published projects through immersive storytelling pages.
- Administrators can manage projects, media, publishing state, custom questions, themes, documentation, tours, playgrounds, learning paths, and monitoring from a private dashboard.
- The public API exposes only published public-safe project data.
- The admin API is protected by authentication and authorization.
- Themes can be changed dynamically without frontend redeployment.
- The frontend remains resilient when the backend is cold-starting or temporarily unavailable.

## Technology stack

- Frontend: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Three.js/React Three Fiber, GSAP, Lenis, Jest, React Testing Library.
- Backend: Node.js, Express 5, TypeScript, MongoDB (native driver), Zod validation, JWT + bcrypt auth, Jest, Supertest.
- Media: Cloudinary signed direct uploads from the admin console (`pu/` namespace, JPEG/PNG/WebP/GIF/AVIF ≤5 MB); external HTTPS URLs still supported for gallery items.
- Deployment: Vercel (frontend) + Render (backend) + MongoDB Atlas (data) — live.

## Repository boundary

`project-universe` is a sibling of the existing `portfolio` project:

```text
F:\Portfolio\
├── portfolio\          # Existing Angular portfolio repository — must remain untouched
└── project-universe\   # Independent Project Universe repository
```

The parent folder is not a Git repository. Project Universe has its own `.git` directory and must never be committed into the portfolio repository.

## Project structure

```text
project-universe/
├── frontend/                 # Next.js App Router application
│   ├── app/
│   │   ├── (public)/         # Landing, explore, compare, projects, status pages
│   │   │   └── world/        # Interactive 3D universe (lazy-loaded)
│   │   └── (admin)/console/  # Private admin dashboard
│   ├── components/           # public (explore, compare, ecosystem), projects,
│   │                         # docs, architecture, tours,
│   │                         # playgrounds, monitoring, analytics, seo,
│   │                         # community, admin, animations, shared, status,
│   │                         # world (3D scene, guide, buildings, lite map)
│   ├── __tests__/            # Frontend Jest tests
│   ├── .env.example
│   └── package.json
├── backend/                  # Express API
│   ├── src/
│   │   ├── entities/         # Domain entities and DTOs
│   │   ├── providers/        # External service adapters (MongoDB, Cloudinary)
│   │   ├── repositories/     # Persistence abstractions
│   │   ├── usecases/         # Application workflows
│   │   ├── controllers/      # HTTP controllers
│   │   ├── routes/           # Express route registration
│   │   ├── middlewares/      # Auth, errors, validation, security
│   │   ├── validators/       # Request schemas
│   │   ├── config/           # Environment configuration
│   │   ├── utils/            # Shared utilities
│   │   ├── app.ts            # Express app factory
│   │   └── main.ts           # Server entry point
│   ├── .env.example
│   └── package.json
├── docs/                     # Architecture, plan, log, and operations docs
├── README.md
└── .gitignore
```

## Prerequisites

- Node.js `20.19+` or `22+`/`24+`
- npm `10+`
- Git
- A MongoDB instance (MongoDB Atlas recommended; local MongoDB works for development)
- Cloudinary account for media uploads (optional for local dev — external image URLs work without it)

## Backend setup

```bash
cd backend
cp .env.example .env
npm install
```

Edit `backend/.env` and provide at least:

```env
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/project-universe
FRONTEND_URL=http://localhost:3000
```

`MONGODB_URI` is required — the backend connects lazily on first database use, creates indexes at boot, and seeds the initial admin from `ADMIN_EMAIL`/`ADMIN_INITIAL_PASSWORD` when no admin exists. For local development without Atlas, any reachable MongoDB URI works.

Backend commands:

```bash
npm run dev          # Start API with tsx watch mode
npm run build        # Compile TypeScript to dist/
npm start            # Run compiled backend
npm test             # Run Jest tests
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript without emitting files
npm run format       # Format with Prettier
npm run format:check # Check formatting
```

Health check:

```bash
curl http://localhost:4000/api/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "project-universe-api",
  "timestamp": "2026-12-01T00:00:00.000Z"
}
```

## Frontend setup

```bash
cd frontend
cp .env.example .env
npm install
```

`frontend/.env` is optional for local development (the committed `.env.example` already points at the production API). When running against a local backend, set:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Frontend commands:

```bash
npm run dev          # Start Next.js dev server
npm run build        # Create production build
npm start            # Run production server
npm test             # Run Jest + React Testing Library tests
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript without emitting files
```

## Environment variables

Backend variables are documented in `backend/.env.example`. Frontend public variables are documented in `frontend/.env.example`.

Rules:

- Never commit `.env` files.
- Only `NEXT_PUBLIC_` frontend variables are exposed to the browser.
- Backend secrets stay server-side.
- Required backend variables are validated before the server accepts traffic.

## Documentation

- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Implementation log](docs/IMPLEMENTATION_LOG.md)
- [Audit](docs/AUDIT.md)
- [Security](docs/SECURITY.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Operations](docs/OPERATIONS.md)
- [Cloudinary uploads](docs/CLOUDINARY.md)

## Security

Implemented controls: bcrypt password hashing, JWT access tokens + rotating refresh tokens in HTTP-only cookies (`Secure` + `SameSite=Lax` in production — admin traffic is same-origin via the `/api-proxy` rewrite), server-side session revocation, login rate limiting, allowed-origin checks on all admin mutations, strict Zod validation, public/private project separation with explicit DTOs, safe structured content rendering (no arbitrary HTML), SSRF-hardened monitoring probes, bounded mock API execution for playgrounds, privacy-safe analytics (no IPs/fingerprints), security headers, and validated environment configuration. See `docs/SECURITY.md` for the full review and accepted risks.
