# Development Guide

Local development setup for FormForge.

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 18+ | Frontend |
| Python | 3.11+ | Backend |
| Docker Desktop | Latest | Postgres + Redis |
| Git | Latest | Version control |

## First-time setup

### 1. Clone and configure env

```bash
git clone <repo-url>
cd dynamic-form-builder
cp .env.example .env
```

Edit `.env` if needed. Defaults work for local Docker.

### 2. Start infrastructure

```bash
docker compose up -d db redis
```

Verify:

```bash
docker compose ps
# db and redis should be "healthy" / "running"
```

### 3. Backend setup

```bash
cd backend
python -m venv .venv

# Windows
.\.venv\Scripts\Activate.ps1

# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
alembic upgrade head
python scripts/seed.py
```

### 4. Frontend setup

```bash
cd frontend
npm install
```

## Daily development

Use **3 terminals** from the project root:

**Terminal 1 — Docker**

```bash
docker compose up -d db redis
```

**Terminal 2 — Backend (port 8000)**

```bash
cd backend
.\.venv\Scripts\Activate.ps1    # Windows
uvicorn app.main:app --reload --port 8000
```

**Terminal 3 — Frontend (port 3000)**

```bash
cd frontend
npm run dev
```

### Local URLs

| Service | URL |
|---------|-----|
| App | http://localhost:3000 |
| API | http://localhost:8000 |
| API docs (Swagger) | http://localhost:8000/docs |
| Postgres | localhost:5433 |
| Redis | localhost:6379 |

### Demo account

After running `seed.py`:

- Email: `demo@formforge.app`
- Password: `password123`

## Alternative: Vercel dev

Runs frontend + API together (closer to production):

```bash
vercel dev
```

Requires Vercel CLI (`npm i -g vercel`).

## Common tasks

### Create a new migration

```bash
cd backend
# Edit backend/app/models/__init__.py first
alembic revision --autogenerate -m "add_xyz_column"
alembic upgrade head
# Update docs/database.md
```

### Reset local database

```bash
docker compose down -v
docker compose up -d db redis
cd backend
alembic upgrade head
python scripts/seed.py
```

### Run tests

```bash
# Backend
cd backend && pytest

# Frontend
cd frontend && npm run typecheck
cd frontend && npm run lint
cd frontend && npm run build
```

### API exploration

FastAPI auto-generates interactive docs:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Project conventions

### Where to put code

| Change type | Location |
|-------------|----------|
| New page/route | `frontend/src/app/` |
| UI component | `frontend/src/components/` |
| Client utility | `frontend/src/lib/` |
| Shared types | `frontend/src/types/` |
| Zustand store | `frontend/src/stores/` |
| API endpoint | `backend/app/api/v1/endpoints/` |
| Business logic | `backend/app/services/` |
| DB model | `backend/app/models/__init__.py` |
| Migration | `backend/alembic/versions/` |

### Documentation

When you change schema, API, architecture, or services — update the matching doc in `docs/`. See `.cursor/rules/documentation.mdc`.

### SDLC pipeline

For large features (new endpoints, schema changes, cross-layer work), use the SDLC agent pipeline. See `docs/handoffs/README.md` and `.cursor/rules/sdlc-routing.mdc`.

For small fixes (UI tweak, single-file bug), work directly.

## Troubleshooting

### Port 5433 already in use

Another Postgres instance may be running. Either stop it or change the port in `docker-compose.yml` and `DATABASE_URL`.

### API calls return 401

- Check `AUTH_SECRET` is set in `.env` (min 16 chars)
- Ensure backend and frontend both read the same `.env`
- Clear cookies and log in again

### `alembic upgrade head` fails

- Verify Docker Postgres is running: `docker compose ps`
- Check `DATABASE_URL` in `.env` matches Docker credentials

### Frontend can't reach API

- Backend must be running on port 8000
- Check `frontend/next.config.ts` rewrite (only applies when `VERCEL` is not set)
- Try `curl http://localhost:8000/api/health`

### Redis connection errors

Rate limiting falls back to in-memory if Redis is unavailable. Start Redis with `docker compose up -d redis` or ignore for basic dev.

## Related docs

- [Frontend Architecture](./frontend.md)
- [Backend Architecture](./backend.md)
- [API Reference](./api-reference.md)
- [Database Schema](./database.md)
- [Services & Infrastructure](./services.md)
