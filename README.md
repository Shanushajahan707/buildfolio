# Project Universe

Project Universe is an independent platform for presenting, documenting, managing, and exploring software projects. It is designed as a dedicated project world rather than a conventional portfolio section.

## Current status

Phase 1 — project foundation is implemented. The repository now contains a runnable Next.js frontend foundation and an Express TypeScript backend foundation with environment validation, health endpoint, linting, formatting, typechecking, and baseline tests.

## Product goals

- Public visitors can discover and explore published projects through immersive storytelling pages.
- Administrators can manage projects, media, publishing state, custom questions, and themes from a private dashboard.
- The public API exposes only published public-safe project data.
- The admin API is protected by authentication and authorization.
- Themes can be changed dynamically without frontend redeployment.
- The frontend remains resilient when the backend is cold-starting or temporarily unavailable.

## Technology stack

- Frontend: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, ESLint, Jest, React Testing Library.
- Backend: Node.js, Express 5, TypeScript, MongoDB (native driver), Zod environment validation, Jest, Supertest.
- Planned additions: Three.js, React Three Fiber, GSAP, Lenis, Lucide icons, JWT/session auth, Cloudinary.
- Deployment target: Vercel for frontend, Render for backend, MongoDB Atlas for data, Cloudinary for media.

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

`MONGODB_URI` is required for environment validation. MongoDB connectivity is implemented in a later phase; the current backend validates configuration and serves the health endpoint.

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

`frontend/.env` is optional for the foundation. When backend integration begins, set:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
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

## Security

Security controls are part of the implementation, not a final retrofit. Planned controls include secure HTTP-only cookies, Argon2id or bcrypt password hashing, login rate limiting, CSRF protections where applicable, strict server-side validation, public/private project separation, safe content rendering, and least-privilege service credentials. See future `docs/SECURITY.md` for the maintained security architecture and known limitations.
