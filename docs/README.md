# FormForge Documentation

Production-grade form builder SaaS — drag-and-drop builder, conditional logic, multi-step flows, analytics, CSV export.

## Quick links

| Document | Description |
|----------|-------------|
| [Architecture](./architecture.md) | High-level overview, request flow, stack |
| [Frontend](./frontend.md) | Next.js routes, components, state, API patterns |
| [Backend](./backend.md) | FastAPI structure, auth, services, config |
| [Database Schema](./database.md) | Tables, columns, indexes, JSON shapes |
| [API Reference](./api-reference.md) | All REST endpoints |
| [Services & Infrastructure](./services.md) | Postgres, Redis, Neon, Upstash, Vercel, JWT |
| [Deployment](./deployment.md) | Production setup guide |
| [Development](./development.md) | Local dev workflow |
| [SDLC Handoffs](./handoffs/README.md) | Feature development pipeline |

## Repo layout

```
formforge/
├── frontend/            # Next.js 15 (Vercel)
├── backend/             # FastAPI + SQLAlchemy + Alembic (Vercel Python)
├── api/                 # Vercel Python entrypoint
├── docker-compose.yml   # Local Postgres + Redis
├── vercel.json          # Monorepo deploy config
├── scripts/             # dev.ps1, migrate-sqlite-to-pg.py
└── docs/                # ← You are here
```

## Stack at a glance

| Layer | Tech | Location |
|-------|------|----------|
| Web | Next.js 15, React 19, TypeScript, Tailwind, shadcn/ui | `frontend/` |
| API | FastAPI, Pydantic, SQLAlchemy 2, Alembic | `backend/` |
| DB (local) | PostgreSQL 16 (Docker) | `docker-compose.yml` |
| DB (prod) | Neon Postgres | `DATABASE_URL` |
| Cache | Redis (local) / Upstash (prod) | Rate limiting |
| Hosting | Vercel | `vercel.json` |

## Quickstart

```bash
# Infrastructure
docker compose up -d db redis

# Backend (terminal 2)
cd backend && .venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000

# Frontend (terminal 3)
cd frontend && npm run dev
```

Open http://localhost:3000. Demo login: `demo@formforge.app` / `password123`

Full setup: [Development Guide](./development.md)

## Keeping docs updated

Documentation must stay in sync with code. When you change schema, API endpoints, services, or architecture — update the matching doc in the same change. See `.cursor/rules/documentation.mdc` for the full checklist.
