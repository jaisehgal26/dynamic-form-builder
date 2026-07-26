# Services & Infrastructure

External services and infrastructure used by FormForge.

## Overview

| Service | Purpose | Local | Production |
|---------|---------|-------|------------|
| PostgreSQL | Primary database | Docker (`:5433`) | Neon |
| Redis | Rate limiting | Docker (`:6379`) | Upstash |
| Vercel | Hosting (frontend + API) | `vercel dev` | Vercel project |
| JWT (self-hosted) | User sessions | `AUTH_SECRET` env | Same |

**Not used:** Email/SMTP, object storage (S3), OAuth providers, Render.

---

## PostgreSQL

### Local (Docker)

Defined in `docker-compose.yml`:

```yaml
image: postgres:16-alpine
ports: "5433:5432"    # 5433 avoids conflict with system Postgres on 5432
user: formforge
password: formforge
database: formforge
```

Start:

```bash
docker compose up -d db
```

Connection string:

```
postgresql://formforge:formforge@127.0.0.1:5433/formforge
```

### Production (Neon)

[Neon](https://neon.tech) provides serverless PostgreSQL.

**Setup:**

1. Create a Neon project
2. Copy the **pooler** connection string (not direct)
3. Set as `DATABASE_URL` in Vercel env vars
4. Ensure `?sslmode=require` is in the URL

**Why pooler:** Vercel serverless functions open many short-lived connections. Neon's pooler (PgBouncer) handles connection multiplexing.

**Migrations:** Run `alembic upgrade head` against Neon **before** first production deploy. Do not run migrations on cold start.

See [Database Schema](./database.md) for table definitions.

---

## Redis / Upstash (rate limiting)

Rate limiting protects public form endpoints from abuse. Implementation: `backend/app/core/rate_limit.py`.

### Fallback chain

```
1. Upstash Redis REST  (if UPSTASH_REDIS_REST_URL + TOKEN set)
2. Local Redis         (if REDIS_URL set)
3. In-memory dict      (fallback)
```

### Local (Docker)

```yaml
image: redis:7-alpine
ports: "6379:6379"
```

```bash
docker compose up -d redis
```

Env:

```
REDIS_URL=redis://localhost:6379
```

### Production (Upstash)

[Upstash](https://upstash.com) provides serverless Redis with a REST API (no persistent TCP connections — ideal for Vercel).

Env:

```
UPSTASH_REDIS_REST_URL=https://your-endpoint.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token
REDIS_KEY_PREFIX=formforge:
```

**Shared Upstash:** FormForge can share an Upstash database with other apps (e.g. QuickPad). The `REDIS_KEY_PREFIX` (`formforge:`) namespaces all keys to prevent collisions.

Key format: `{prefix}rl:{identifier}` (e.g. `formforge:rl:submit:192.168.1.1`)

### Algorithm

Sliding window counter:

1. `INCR` key
2. On first increment, `EXPIRE` key with window duration
3. Reject if count > limit

Default: 30 requests per 60 seconds.

---

## Authentication (JWT)

Self-hosted JWT auth — no third-party auth provider.

| Aspect | Detail |
|--------|--------|
| Library (backend) | python-jose + bcrypt |
| Library (frontend middleware) | jose (JWT verify) |
| Cookie name | `ff_session` |
| Algorithm | HS256 |
| Secret | `AUTH_SECRET` (min 16 chars, shared frontend + backend) |
| Session TTL | 30 days |
| Password hashing | bcrypt, 10 rounds |

### Public form access tokens

| Aspect | Detail |
|--------|--------|
| Cookie pattern | `ff_pf_{slug}` |
| Purpose | Short-lived access after password verification |
| TTL | Defined in `backend/app/core/constants.py` |

---

## Vercel (deployment)

Single Vercel project hosts both frontend and API.

### Routing (`vercel.json`)

| Path | Destination |
|------|-------------|
| `/*` (pages) | Next.js (`frontend/.next`) |
| `/api/*` | Python serverless (`api/index.py` → FastAPI) |

Build:

```json
{
  "buildCommand": "cd frontend && npm run build",
  "outputDirectory": "frontend/.next",
  "installCommand": "npm install && cd frontend && npm install"
}
```

API function: `api/index.py` with `maxDuration: 30` seconds.

### Local dev proxy

`frontend/next.config.ts` rewrites `/api/*` → `http://localhost:8000/api/*` when not on Vercel.

---

## Environment variables (complete list)

| Variable | Required | Used by | Purpose |
|----------|----------|---------|---------|
| `DATABASE_URL` | Yes | Backend | Postgres connection string |
| `AUTH_SECRET` | Yes | Backend + Frontend | JWT signing/verification |
| `REDIS_URL` | Local dev | Backend | Local Redis for rate limiting |
| `UPSTASH_REDIS_REST_URL` | Production | Backend | Upstash REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Production | Backend | Upstash auth token |
| `REDIS_KEY_PREFIX` | Recommended | Backend | Redis key namespace (`formforge:`) |
| `NEXT_PUBLIC_APP_URL` | Yes | Frontend | Public app URL |
| `API_URL` | Server-side | Frontend | Backend URL for `serverFetch()` |
| `APP_ENV` | Optional | Backend | `development` or `production` |
| `GOOGLE_SITE_VERIFICATION` | Optional | Frontend | SEO meta tag |
| `VERCEL` | Auto | Frontend | Set by Vercel; toggles API rewrite |
| `VERCEL_URL` | Auto | Frontend | Fallback API URL on Vercel |

Template: `.env.example` at repo root.

---

## Docker Compose services

File: `docker-compose.yml`

| Service | Image | Port | Volume |
|---------|-------|------|--------|
| `db` | `postgres:16-alpine` | 5433→5432 | `pgdata` |
| `redis` | `redis:7-alpine` | 6379→6379 | — |

```bash
docker compose up -d          # Start all
docker compose up -d db redis  # Start only DB + Redis
docker compose down         # Stop
```

---

## Related docs

- [Deployment](./deployment.md) — production setup steps
- [Development](./development.md) — local setup
- [Database Schema](./database.md) — Postgres tables
- [Backend Architecture](./backend.md) — how services connect
