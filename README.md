# Project Universe

Project Universe is an independent platform for presenting, documenting, managing, and exploring software projects. It is designed as a dedicated project world rather than a conventional portfolio section.

## Current status

Phases 1–10 complete; Phase 11 (Cloudinary media uploads) implemented on `feature/phase-11-cloudinary-media`. The platform is **deployed and verified in production**: frontend on Vercel (`https://shanubuildfolio.vercel.app`), backend on Render (`https://shanubuildfolio.onrender.com`), data on MongoDB Atlas. See `docs/DEPLOYMENT.md` and `docs/OPERATIONS.md` for operations, and `docs/IMPLEMENTATION_LOG.md` for the verification record.

## Product goals

- Public visitors can discover and explore published projects through immersive storytelling pages.
- Administrators can manage projects, media, publishing state, custom questions, and themes from a private dashboard.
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
│   ├── app/                  # Routes, layouts, and pages
│   ├── components/           # Planned shared/public/admin components
│   ├── __tests__/            # Frontend Jest tests
│   ├── .env.example
│   └── package.json
├── backend/                  # Express API
│   ├── src/
│   │   ├── entities/         # Domain entities
│   │   ├── providers/        # External service adapters
│   │   ├── repositories/     # Persistence abstractions
│   │   ├── usecases/         # Application workflows
│   │   ├── controllers/      # HTTP controllers
│   │   ├── routes/           # Express routes
│   │   ├── middlewares/      # Auth, errors, validation, security
│   │   ├── validators/       # Request schemas
│   │   ├── config/           # Environment configuration
│   │   ├── utils/            # Shared utilities
│   │   ├── app.ts            # Express app factory
│   │   └── main.ts           # Server entry point
│   ├── .env.example
│   └── package.json
├── docs/                     # Architecture, plan, log, and future operations docs
├── README.md
└── .gitignore
```

## Prerequisites

- Node.js `20.19+` or `22+`/`24+`
- npm `10+`
- Git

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

Implemented controls: bcrypt password hashing, JWT access tokens + rotating refresh tokens in HTTP-only cookies (`Secure` + `SameSite=Lax` in production — admin traffic is same-origin via the `/api-proxy` rewrite), server-side session revocation, login rate limiting, allowed-origin checks on all admin mutations, strict Zod validation, public/private project separation with explicit DTOs, safe structured content rendering (no arbitrary HTML), security headers, and validated environment configuration. See `docs/SECURITY.md` for the full review and accepted risks.
