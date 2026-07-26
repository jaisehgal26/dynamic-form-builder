# Database Schema

FormForge uses **PostgreSQL 16** with **SQLAlchemy 2** ORM and **Alembic** migrations.

## Overview

| Table | Purpose |
|-------|---------|
| `users` | Account holders |
| `forms` | Form definitions and metadata |
| `form_fields` | Individual fields within a form |
| `form_responses` | Submitted responses |
| `form_events` | Analytics/interaction events |

**ER diagram:**

```
users (1) ──< forms (1) ──< form_fields
                      ├──< form_responses
                      └──< form_events
```

## Source of truth

| Artifact | Path |
|----------|------|
| ORM models | `backend/app/models/__init__.py` |
| Initial migration | `backend/alembic/versions/0001_initial_schema.py` |
| Seed script | `backend/scripts/seed.py` |

When schema changes, update the ORM model **and** create a new Alembic migration. Update this document in the same PR.

---

## `users`

Account holders who create and manage forms.

| Column | Type | Nullable | Default | Notes |
|--------|------|----------|---------|-------|
| `id` | `VARCHAR` | NO | — | Primary key (nanoid) |
| `name` | `VARCHAR` | NO | — | Display name |
| `email` | `VARCHAR` | NO | — | Unique |
| `password_hash` | `VARCHAR` | NO | — | bcrypt hash |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NO | `now()` | Auto-updated on change |

**Indexes:**

| Name | Columns | Unique |
|------|---------|--------|
| `users_email_idx` | `email` | Yes |

**Relationships:** One user has many `forms` (cascade delete).

---

## `forms`

A form owned by a user. Stores metadata and JSON blobs for schema, theme, and settings.

| Column | Type | Nullable | Default | Notes |
|--------|------|----------|---------|-------|
| `id` | `VARCHAR` | NO | — | Primary key |
| `user_id` | `VARCHAR` | NO | — | FK → `users.id` ON DELETE CASCADE |
| `title` | `VARCHAR` | NO | — | |
| `description` | `TEXT` | YES | — | |
| `slug` | `VARCHAR` | NO | — | URL slug for `/f/{slug}` |
| `status` | `VARCHAR` | NO | `'draft'` | `draft`, `published`, `archived` |
| `schema_json` | `JSONB` | NO | `{}` | Legacy/backup schema blob |
| `theme_json` | `JSONB` | NO | `{}` | Colors, font |
| `settings_json` | `JSONB` | NO | `{}` | Multi-step, thank-you message, etc. |
| `password_hash` | `VARCHAR` | YES | — | Optional form password (bcrypt) |
| `expires_at` | `TIMESTAMPTZ` | YES | — | Auto-close form after date |
| `response_limit` | `INTEGER` | YES | — | Max submissions |
| `collect_email` | `BOOLEAN` | NO | `false` | Require respondent email |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NO | `now()` | |
| `published_at` | `TIMESTAMPTZ` | YES | — | Set on publish |

**Indexes:**

| Name | Columns | Unique |
|------|---------|--------|
| `forms_slug_idx` | `slug` | Yes |
| `forms_user_idx` | `user_id` | No |
| `forms_status_idx` | `status` | No |

**Relationships:** Belongs to `user`. Has many `form_fields`, `form_responses`, `form_events` (all cascade delete).

### JSON column shapes

**`theme_json`** (see `frontend/src/types/form.ts` → `FormTheme`):

```json
{
  "primaryColor": "#0a0a0a",
  "backgroundColor": "#ffffff",
  "font": "Inter"
}
```

**`settings_json`** (see `FormSettings`):

```json
{
  "multiStep": false,
  "showProgressBar": true,
  "showQuestionNumbers": false,
  "allowMultipleSubmissions": true,
  "thankYouMessage": "Thanks for submitting!",
  "closedMessage": "This form is no longer accepting responses.",
  "submitButtonText": "Submit"
}
```

---

## `form_fields`

Individual fields within a form. Normalized from `schema_json` for querying and ordering.

| Column | Type | Nullable | Default | Notes |
|--------|------|----------|---------|-------|
| `id` | `VARCHAR` | NO | — | Primary key |
| `form_id` | `VARCHAR` | NO | — | FK → `forms.id` ON DELETE CASCADE |
| `type` | `VARCHAR` | NO | — | See field types below |
| `label` | `VARCHAR` | NO | — | |
| `description` | `TEXT` | YES | — | |
| `placeholder` | `VARCHAR` | YES | — | |
| `required` | `BOOLEAN` | NO | `false` | |
| `position` | `INTEGER` | NO | `0` | Sort order within form |
| `step` | `INTEGER` | NO | `1` | Multi-step page number |
| `config_json` | `JSONB` | NO | `{}` | Options, rating config, etc. |
| `validation_json` | `JSONB` | NO | `{}` | min/max length, pattern |
| `logic_json` | `JSONB` | NO | `[]` | Conditional logic rules |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NO | `now()` | |

**Indexes:**

| Name | Columns | Unique |
|------|---------|--------|
| `form_fields_form_idx` | `form_id` | No |
| `form_fields_form_pos_idx` | `form_id`, `position` | No |

### Field types

`short_text`, `long_text`, `email`, `phone`, `number`, `date`, `single_choice`, `multiple_choice`, `dropdown`, `rating`, `nps`, `file_upload`, `section_heading`, `page_break`

### `config_json` examples

Choice field:

```json
{
  "options": [
    { "id": "opt1", "label": "Option A", "value": "a" }
  ]
}
```

Rating field:

```json
{
  "maxRating": 5,
  "ratingIcon": "star"
}
```

### `logic_json` shape

Array of `LogicRule` objects (see `frontend/src/types/form.ts`):

```json
[
  {
    "id": "rule1",
    "sourceFieldId": "field_abc",
    "operator": "equals",
    "value": "yes",
    "action": "show"
  }
]
```

---

## `form_responses`

A single submission to a form.

| Column | Type | Nullable | Default | Notes |
|--------|------|----------|---------|-------|
| `id` | `VARCHAR` | NO | — | Primary key |
| `form_id` | `VARCHAR` | NO | — | FK → `forms.id` ON DELETE CASCADE |
| `respondent_id` | `VARCHAR` | YES | — | Anonymous session ID |
| `respondent_email` | `VARCHAR` | YES | — | If `collect_email` enabled |
| `answers_json` | `JSONB` | NO | `{}` | `{ fieldId: answerValue }` |
| `metadata_json` | `JSONB` | NO | `{}` | User-agent, referrer, device |
| `started_at` | `TIMESTAMPTZ` | YES | — | When respondent opened form |
| `submitted_at` | `TIMESTAMPTZ` | NO | `now()` | |
| `completion_time_seconds` | `INTEGER` | YES | — | `submitted_at - started_at` |

**Indexes:**

| Name | Columns | Unique |
|------|---------|--------|
| `form_responses_form_idx` | `form_id` | No |
| `form_responses_submitted_idx` | `submitted_at` | No |

### `answers_json` example

```json
{
  "field_abc123": "John Doe",
  "field_def456": ["option_a", "option_b"],
  "field_ghi789": 4
}
```

---

## `form_events`

Analytics and interaction tracking for public forms.

| Column | Type | Nullable | Default | Notes |
|--------|------|----------|---------|-------|
| `id` | `VARCHAR` | NO | — | Primary key |
| `form_id` | `VARCHAR` | NO | — | FK → `forms.id` ON DELETE CASCADE |
| `event_type` | `VARCHAR` | NO | — | See event types below |
| `step` | `INTEGER` | YES | — | Multi-step page |
| `field_id` | `VARCHAR` | YES | — | Related field |
| `session_id` | `VARCHAR` | YES | — | Anonymous session |
| `metadata_json` | `JSONB` | NO | `{}` | Extra context |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | |

**Indexes:**

| Name | Columns | Unique |
|------|---------|--------|
| `form_events_form_idx` | `form_id` | No |
| `form_events_type_idx` | `event_type` | No |
| `form_events_session_idx` | `session_id` | No |
| `form_events_field_idx` | `field_id` | No |
| `form_events_created_idx` | `created_at` | No |

### Event types

Common values: `form_view`, `step_view`, `field_focus`, `field_blur`, `form_submit`, `form_abandon`

---

## Migrations workflow

```bash
# 1. Edit ORM model in backend/app/models/__init__.py
# 2. Generate migration
cd backend
alembic revision --autogenerate -m "add_column_xyz"

# 3. Review generated file in alembic/versions/
# 4. Apply locally
alembic upgrade head

# 5. Update this document (database.md)
# 6. Apply to production (Neon) before deploy
```

## Local vs production

| Environment | Host | Connection |
|-------------|------|------------|
| Local (Docker) | `localhost:5433` | `postgresql://formforge:formforge@127.0.0.1:5433/formforge` |
| Production (Neon) | Pooler endpoint | `DATABASE_URL` with `sslmode=require` |

Use Neon's **pooler** URL in production for serverless compatibility.

## Related docs

- [Backend Architecture](./backend.md) — ORM and services
- [Services & Infrastructure](./services.md) — Postgres/Neon setup
- [API Reference](./api-reference.md) — endpoints that read/write these tables
