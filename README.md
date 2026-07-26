# FormForge

A production-grade form builder SaaS — Google Forms / Typeform style.

## Monorepo structure

```
formforge/
├── frontend/          # Next.js 15 — UI (Vercel)
├── backend/           # FastAPI — REST API (Vercel Python)
├── docker-compose.yml # Local Postgres + Redis
├── vercel.json        # Single Vercel project config
└── docs/
```

## Quickstart (local)

Run these from the **project root** (`dynamic-form-builder`). Use **3 separate terminals**.

### Daily start

**Terminal 1 — Docker (Postgres + Redis)**

```powershell
docker compose up -d db redis
```

**Terminal 2 — Backend (port 8000)**

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

**Terminal 3 — Frontend (port 3000)**

```powershell
cd frontend
npm run dev
```

### First-time setup

Run once before the daily start commands above.

**Docker** — same as Terminal 1 above.

**Backend**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
python scripts/seed.py
uvicorn app.main:app --reload --port 8000
```

**Frontend**

```powershell
cd frontend
npm install
npm run dev
```

### Local URLs

| Service  | URL                    |
| -------- | ---------------------- |
| App      | http://localhost:3000  |
| API      | http://localhost:8000  |
| Postgres | localhost:5433         |
| Redis    | localhost:6379         |

Open [http://localhost:3000](http://localhost:3000). API requests proxy to `localhost:8000`.

Demo login after seed: `demo@formforge.app` / `password123`

## Production (Vercel + Neon)

1. Create a **Neon** Postgres project — use the **pooler** connection string as `DATABASE_URL`
2. Create **Upstash Redis** for rate limiting (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`)
3. Deploy the repo to **Vercel** (root directory `.`)
4. Set env vars: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, Upstash vars
5. Run `alembic upgrade head` against Neon once before first deploy
6. Optional: `python scripts/migrate-sqlite-to-pg.py` to migrate existing SQLite data

## Scripts

```bash
# Backend
cd backend && pytest
cd backend && alembic upgrade head
cd backend && python scripts/seed.py

# Frontend
cd frontend && npm run dev
cd frontend && npm run build
cd frontend && npm run typecheck
```

## Documentation

Full project documentation in [`docs/`](docs/README.md):

| Doc | Description |
|-----|-------------|
| [Architecture](docs/architecture.md) | Overview, request flow, stack |
| [Frontend](docs/frontend.md) | Routes, components, state |
| [Backend](docs/backend.md) | FastAPI structure, auth, services |
| [Database](docs/database.md) | Tables, columns, JSON shapes |
| [API Reference](docs/api-reference.md) | All REST endpoints |
| [Services](docs/services.md) | Postgres, Redis, Neon, Upstash, Vercel |
| [Deployment](docs/deployment.md) | Production setup |
| [Development](docs/development.md) | Local dev workflow |
