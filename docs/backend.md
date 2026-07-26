# Backend Architecture

FormForge's REST API lives in `backend/`. It is a **FastAPI** application using **SQLAlchemy 2**, **Pydantic v2**, and **Alembic** for migrations.

## Tech stack

| Category | Technology |
|----------|------------|
| Framework | FastAPI |
| ORM | SQLAlchemy 2 |
| Migrations | Alembic |
| Validation | Pydantic v2 |
| Auth | JWT (python-jose) + bcrypt |
| Rate limiting | In-memory → Redis → Upstash (fallback chain) |
| Server | Uvicorn (local), Vercel Python (prod) |

## Directory structure

```
backend/
├── app/
│   ├── main.py              # FastAPI app, CORS, exception handlers
│   ├── api/v1/
│   │   ├── router.py        # Aggregates all endpoint routers
│   │   └── endpoints/       # HTTP handlers (thin layer)
│   │       ├── auth.py
│   │       ├── forms.py
│   │       ├── fields.py
│   │       ├── responses.py
│   │       ├── analytics.py
│   │       ├── public.py
│   │       └── health.py
│   ├── core/
│   │   ├── config.py        # pydantic-settings (env vars)
│   │   ├── database.py      # SQLAlchemy engine + session
│   │   ├── deps.py          # FastAPI dependencies (auth, DB)
│   │   ├── security.py      # Password hashing, JWT tokens
│   │   ├── rate_limit.py    # Rate limiting (memory/Redis/Upstash)
│   │   ├── constants.py     # Session TTL, cookie names
│   │   └── exceptions.py    # AppError, AuthError
│   ├── models/
│   │   └── __init__.py      # SQLAlchemy ORM models (5 tables)
│   ├── services/
│   │   ├── forms.py         # Schema serialization, settings
│   │   ├── analytics.py     # Analytics aggregation
│   │   └── export.py        # CSV export
│   └── utils/
│       └── ids.py           # ID and slug generation
├── alembic/
│   └── versions/            # Migration files
├── scripts/
│   └── seed.py              # Demo data seeder
├── tests/
│   └── test_api.py
├── alembic.ini
└── requirements.txt
```

Vercel entrypoint: `api/index.py` (imports and exposes the FastAPI app).

## Layered design

```
HTTP Request
    ↓
Endpoint (api/v1/endpoints/)   — parse input, call service, return response
    ↓
Service (services/)            — business logic
    ↓
Model (models/)                — SQLAlchemy ORM queries
    ↓
PostgreSQL
```

Endpoints stay thin. Business rules belong in services. ORM models do not contain API serialization logic.

> **Note:** There is no separate `repositories/` layer yet. Services query ORM models directly. Add a repository layer only when query complexity warrants it.

## Application entry (`main.py`)

- Mounts `api_router` at `/api`
- CORS middleware (allows all origins)
- Exception handlers for `AppError`, `AuthError`, and validation errors
- Health check at `/api/health`

## Configuration (`core/config.py`)

Settings loaded via `pydantic-settings` from `.env` / `.env.local`:

| Setting | Env var | Default |
|---------|---------|---------|
| `database_url` | `DATABASE_URL` | `postgresql://formforge:formforge@127.0.0.1:5433/formforge` |
| `auth_secret` | `AUTH_SECRET` | `dev-secret-min-16-chars` |
| `redis_url` | `REDIS_URL` | `None` |
| `upstash_redis_rest_url` | `UPSTASH_REDIS_REST_URL` | `None` |
| `upstash_redis_rest_token` | `UPSTASH_REDIS_REST_TOKEN` | `None` |
| `redis_key_prefix` | `REDIS_KEY_PREFIX` | `formforge:` |
| `app_env` | `APP_ENV` | `development` |

## Authentication

### User sessions

- **Cookie:** `ff_session` (HttpOnly)
- **Algorithm:** HS256 JWT
- **Payload:** `userId`, `email`, `name`, `exp`
- **Duration:** 30 days (`SESSION_DURATION_DAYS` in `core/constants.py`)
- **Password hashing:** bcrypt (10 rounds)

Endpoints:

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/signup` | Register user |
| POST | `/api/auth/login` | Login, set session cookie |
| POST | `/api/auth/logout` | Clear session cookie |
| GET | `/api/auth/me` | Current user (requires session) |

Protected routes use `require_session` / `get_current_user` from `core/deps.py`.

### Public form access tokens

Password-protected forms issue short-lived JWT access tokens:

- **Cookie pattern:** `ff_pf_{slug}` (slug-sanitized)
- Verified by `verify_access_token()` in `core/security.py`
- Used by public endpoints after password verification

## Rate limiting (`core/rate_limit.py`)

Sliding window counter with fallback chain:

1. **Upstash Redis REST** (production) — if `UPSTASH_REDIS_REST_URL` + token set
2. **Local Redis** — if `REDIS_URL` set
3. **In-memory** — fallback for dev or Redis failures

All keys prefixed with `REDIS_KEY_PREFIX` (default `formforge:`) to avoid collisions when sharing Upstash with other apps.

## Services

### `services/forms.py`

- Serialize/deserialize form schema JSON
- Merge `schema_json`, `theme_json`, `settings_json` with `form_fields` rows
- Field ordering and step assignment

### `services/analytics.py`

- Aggregate response counts, completion rates
- Funnel step drop-off
- Per-question answer distributions
- Interaction events from `form_events`

### `services/export.py`

- Generate CSV from `form_responses.answers_json`

## Database access (`core/database.py`)

- SQLAlchemy engine from `DATABASE_URL`
- `get_db()` dependency yields a session per request
- Sessions auto-close after request

## Migrations

```bash
cd backend
alembic upgrade head          # Apply migrations
alembic revision --autogenerate -m "description"  # New migration
```

**Never** run migrations on Vercel serverless cold start. Run against target DB before deploy.

See [Database Schema](./database.md) for table definitions.

## Testing

```bash
cd backend
pytest                        # Run API tests
```

Tests in `backend/tests/test_api.py` cover auth, forms CRUD, and public submission.

## Scripts

| Script | Purpose |
|--------|---------|
| `scripts/seed.py` | Create demo user `demo@formforge.app` / `password123` |
| `../scripts/migrate-sqlite-to-pg.py` | One-time SQLite → Postgres migration |

## Related docs

- [API Reference](./api-reference.md) — full endpoint list
- [Database Schema](./database.md) — tables and relationships
- [Services & Infrastructure](./services.md) — Postgres, Redis, deployment
- [Development](./development.md) — local setup
