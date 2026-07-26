# FormForge Architecture

High-level architecture for the FormForge monorepo — a form builder SaaS deployed on Vercel with Neon Postgres.

## Monorepo layout

```
formforge/
├── frontend/          # Next.js 15 — UI (pages, components, middleware)
├── backend/           # FastAPI — REST API (endpoint → service → model)
├── api/               # Vercel Python entrypoint (api/index.py)
├── docs/              # Project documentation (this folder)
├── scripts/           # Dev bootstrap, SQLite→Postgres migration
├── docker-compose.yml # Local Postgres + Redis
├── vercel.json        # Vercel deploy config
└── .cursor/           # Cursor agents and coding rules
```

## Stack

| Layer | Technology | Location |
|-------|------------|----------|
| Web | Next.js 15, React 19, TypeScript, Tailwind, shadcn/ui | `frontend/` |
| API | FastAPI, Pydantic v2, SQLAlchemy 2, Alembic | `backend/` |
| DB (local) | PostgreSQL 16 via Docker | `docker-compose.yml` |
| DB (prod) | Neon Postgres (pooler URL) | `DATABASE_URL` |
| Rate limits | Redis (local) / Upstash (prod) | `backend/app/core/rate_limit.py` |
| Auth | JWT HttpOnly cookies (`ff_session`) | `backend/app/core/security.py` |
| Hosting | Vercel (Next.js + Python serverless) | `vercel.json` |

## Request flow

### Production

```
Browser → Vercel
  /dashboard/*, /f/*, /       →  Next.js (frontend/)
  /api/*                      →  FastAPI (api/index.py → backend/app/main.py)
                                    ↓
                               Neon Postgres
                               Upstash Redis (rate limits)
```

### Local development

```
Browser → localhost:3000 (Next.js)
  /api/*  →  rewrite to localhost:8000 (FastAPI via next.config.ts)
                ↓
           Docker Postgres (:5433)
           Docker Redis (:6379)
```

## Layer boundaries

| Concern | Where | Rule |
|---------|-------|------|
| Pages & UI | `frontend/src/` | No business logic; call APIs via `fetch` or `serverFetch` |
| API endpoints | `backend/app/api/v1/endpoints/` | Thin HTTP layer; delegate to services |
| Business logic | `backend/app/services/` | No HTTP or raw SQL |
| Data model | `backend/app/models/` | SQLAlchemy ORM; no API serialization |
| Shared types | Per layer | `frontend/src/types/` for UI; Pydantic schemas in backend |
| Migrations | `backend/alembic/` | Never run on serverless cold start |

## API domains

| Domain | Router | Auth | Docs |
|--------|--------|------|------|
| Health | `/api/health` | No | [API Reference](./api-reference.md) |
| Auth | `/api/auth/*` | Mixed | [API Reference](./api-reference.md#auth) |
| Forms | `/api/forms/*` | Yes | [API Reference](./api-reference.md#forms) |
| Fields | `/api/forms/{id}/fields/*` | Yes | [API Reference](./api-reference.md#fields) |
| Responses | `/api/forms/{id}/responses/*` | Yes | [API Reference](./api-reference.md#responses) |
| Analytics | `/api/forms/{id}/analytics/*` | Yes | [API Reference](./api-reference.md#analytics) |
| Public | `/api/public/forms/*` | No | [API Reference](./api-reference.md#public-forms) |

## Data model (summary)

5 tables: `users`, `forms`, `form_fields`, `form_responses`, `form_events`.

Full schema with columns, indexes, and JSON shapes: [Database Schema](./database.md).

## Environment variables

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection (Neon pooler in prod) |
| `AUTH_SECRET` | JWT signing (shared frontend middleware + backend) |
| `REDIS_URL` | Local rate limiting |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Prod rate limiting |
| `REDIS_KEY_PREFIX` | Redis namespace (`formforge:`) |
| `API_URL` | Server-side fetch target (default `http://localhost:8000`) |
| `NEXT_PUBLIC_APP_URL` | App base URL |

Full list: [Services & Infrastructure](./services.md#environment-variables-complete-list).

## Documentation index

| Document | Contents |
|----------|----------|
| [Frontend](./frontend.md) | Routes, components, state, API patterns |
| [Backend](./backend.md) | FastAPI structure, auth, services, config |
| [Database](./database.md) | Tables, columns, indexes, JSON shapes |
| [API Reference](./api-reference.md) | All endpoints with methods and bodies |
| [Services](./services.md) | Postgres, Redis, Neon, Upstash, Vercel, JWT |
| [Deployment](./deployment.md) | Production setup on Vercel + Neon |
| [Development](./development.md) | Local dev workflow and troubleshooting |
| [SDLC Handoffs](./handoffs/README.md) | Feature development pipeline |

## Migrations

```bash
cd backend
alembic upgrade head    # Apply to target DB
```

Data migration from legacy SQLite: `python scripts/migrate-sqlite-to-pg.py`
