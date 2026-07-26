# Deployment Guide

Deploy FormForge to **Vercel** with **Neon Postgres** and **Upstash Redis**.

## Prerequisites

- [Vercel](https://vercel.com) account
- [Neon](https://neon.tech) Postgres project
- [Upstash](https://upstash.com) Redis database (for rate limiting)
- Git repository connected to Vercel

## Architecture in production

```
User Browser
    ↓
Vercel Edge
    ├── /* (pages)     → Next.js (frontend/.next)
    └── /api/*         → Python serverless (api/index.py → FastAPI)
                              ↓
                         Neon Postgres (pooler)
                         Upstash Redis (rate limits)
```

## Step-by-step

### 1. Neon Postgres

1. Create a Neon project
2. Copy the **connection pooler** URL (hostname contains `-pooler`)
3. Ensure the URL includes `?sslmode=require`

Example:

```
postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require
```

### 2. Run migrations

Before first deploy, apply schema to Neon:

```bash
cd backend
# Set DATABASE_URL to Neon pooler URL
export DATABASE_URL="postgresql://..."
alembic upgrade head
```

Optional seed:

```bash
python scripts/seed.py
```

### 3. Upstash Redis

1. Create an Upstash Redis database
2. Copy REST URL and token from the Upstash console

### 4. Vercel project

1. Import the Git repository
2. Root directory: `.` (monorepo root)
3. Framework: Next.js (auto-detected via `vercel.json`)

### 5. Environment variables

Set in Vercel project settings:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Neon pooler connection string |
| `AUTH_SECRET` | Random string, min 32 chars |
| `NEXT_PUBLIC_APP_URL` | `https://your-domain.vercel.app` |
| `UPSTASH_REDIS_REST_URL` | Upstash REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash token |
| `REDIS_KEY_PREFIX` | `formforge:` |
| `APP_ENV` | `production` |

`AUTH_SECRET` must match between frontend middleware and backend API (same Vercel project = same env).

### 6. Deploy

Push to main branch or trigger deploy from Vercel dashboard.

```bash
git push origin main
```

### 7. Verify

- `GET https://your-domain.vercel.app/api/health` → `{ "status": "ok" }`
- Visit `https://your-domain.vercel.app` → landing page
- Sign up / log in → dashboard works
- Create and publish a form → `/f/{slug}` loads

## Custom domain

1. Add domain in Vercel project settings
2. Update `NEXT_PUBLIC_APP_URL` to the custom domain
3. Redeploy

## Migrations on schema changes

When deploying schema changes:

```bash
# 1. Create migration locally
cd backend
alembic revision --autogenerate -m "description"
alembic upgrade head   # test locally

# 2. Apply to Neon BEFORE deploying new code
DATABASE_URL="neon-pooler-url" alembic upgrade head

# 3. Deploy code
git push
```

**Never** run Alembic in the Vercel serverless function.

## Migrating from SQLite

If upgrading from the legacy SQLite setup:

```bash
# Set both paths
export SQLITE_PATH=path/to/old.db
export DATABASE_URL=postgresql://...

python scripts/migrate-sqlite-to-pg.py
```

## Monitoring

- **Vercel:** Deployment logs, function invocations, errors
- **Neon:** Query insights, connection count, storage
- **Upstash:** Command count, memory usage

## Rollback

1. Revert Git commit in Vercel (instant rollback to previous deployment)
2. If schema migration was applied, create a down migration or manual SQL fix

## Related docs

- [Services & Infrastructure](./services.md) — service details
- [Development](./development.md) — local setup
- [Database Schema](./database.md) — schema reference
