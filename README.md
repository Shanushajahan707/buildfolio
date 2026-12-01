# Project Universe

Project Universe is an independent platform for presenting, documenting, managing, and exploring software projects. It is designed as a dedicated project world rather than a conventional portfolio section.

## Current status

Phase 0 — workspace audit and architecture foundation is in progress. This repository currently contains project documentation and governance files. Application code has not been initialized yet.

## Product goals

- Public visitors can discover and explore published projects through immersive storytelling pages.
- Administrators can manage projects, media, publishing state, custom questions, and themes from a private dashboard.
- The public API exposes only published public-safe project data.
- The admin API is protected by authentication and authorization.
- Themes can be changed dynamically without frontend redeployment.
- The frontend remains resilient when the backend is cold-starting or temporarily unavailable.

## Planned technology stack

- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS, Three.js, React Three Fiber, GSAP, Lenis, Lucide icons.
- Backend: Node.js, Express, TypeScript, MongoDB Atlas, Mongoose, JWT, secure HTTP-only cookies, Zod.
- Architecture: Clean Architecture with explicit entities, providers, repositories, use cases, controllers, routes, middlewares, validators, config, and utilities.
- Deployment: Vercel for frontend, Render for backend, MongoDB Atlas for data, Cloudinary for media.

## Repository boundary

`project-universe` is a sibling of the existing `portfolio` project:

```text
F:\Portfolio\
├── portfolio\          # Existing Angular portfolio repository — must remain untouched
└── project-universe\   # Independent Project Universe repository
```

The parent folder is not a Git repository. Project Universe has its own `.git` directory and must never be committed into the portfolio repository.

## Planned structure

```text
project-universe/
├── frontend/           # Next.js public experience and private admin UI
├── backend/            # Express API and Clean Architecture backend
├── docs/               # Architecture, operations, security, and audit documentation
├── README.md
└── .gitignore
```

## Documentation

- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Implementation log](docs/IMPLEMENTATION_LOG.md)

## Development

No application dependencies have been installed yet. Local setup instructions will be added when Phase 1 initializes the frontend and backend.

## Security

Security controls are part of the implementation, not a final retrofit. Planned controls include secure HTTP-only cookies, Argon2id or bcrypt password hashing, login rate limiting, CSRF protections where applicable, strict server-side validation, public/private project separation, safe content rendering, and least-privilege service credentials. See future `docs/SECURITY.md` for the maintained security architecture and known limitations.
