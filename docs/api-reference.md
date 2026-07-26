# API Reference

Base URL: `/api` (proxied to FastAPI).

All authenticated endpoints require the `ff_session` HttpOnly cookie (set by `/api/auth/login` or `/api/auth/signup`).

## Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/health` | No | Health check |

---

## Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/signup` | No | Register new user. Body: `{ name, email, password }` |
| POST | `/api/auth/login` | No | Login. Body: `{ email, password }`. Sets `ff_session` cookie |
| POST | `/api/auth/logout` | No | Clears `ff_session` cookie |
| GET | `/api/auth/me` | Yes | Returns current user `{ id, name, email }` |

---

## Forms

All require authentication. User can only access their own forms.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/forms` | List user's forms (summary with response/view counts) |
| POST | `/api/forms` | Create form. Body: `{ title?, description? }` |
| GET | `/api/forms/{form_id}` | Get form with full schema |
| PATCH | `/api/forms/{form_id}` | Update metadata (title, description, access settings) |
| DELETE | `/api/forms/{form_id}` | Delete form and all related data |
| PATCH | `/api/forms/{form_id}/schema` | Update full schema (fields, settings, theme) |
| POST | `/api/forms/{form_id}/publish` | Publish form (sets `status=published`, `published_at`) |
| POST | `/api/forms/{form_id}/unpublish` | Unpublish form (sets `status=draft`) |
| POST | `/api/forms/{form_id}/duplicate` | Clone form with new ID and slug |
| GET | `/api/forms/{form_id}/export-schema` | Download form schema as JSON |
| POST | `/api/forms/{form_id}/import-schema` | Import schema from JSON |

### Form status values

`draft` | `published` | `archived`

---

## Fields

Authenticated. Operates on fields within a form.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/forms/{form_id}/fields` | Add field. Body: field definition |
| PATCH | `/api/forms/{form_id}/fields/{field_id}` | Update field properties |
| DELETE | `/api/forms/{form_id}/fields/{field_id}` | Remove field |
| PATCH | `/api/forms/{form_id}/fields/reorder` | Reorder fields. Body: `{ fieldIds: string[] }` |

---

## Responses

Authenticated. Manage form submissions.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/forms/{form_id}/responses` | List responses (paginated) |
| GET | `/api/forms/{form_id}/responses/{response_id}` | Get single response |
| DELETE | `/api/forms/{form_id}/responses/{response_id}` | Delete response |
| GET | `/api/forms/{form_id}/responses/export` | Download responses as CSV |

Query params for list: `page`, `limit`, `sort` (optional).

---

## Analytics

Authenticated. Aggregated metrics for a form.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/forms/{form_id}/analytics` | Overview metrics (views, submissions, completion rate) |
| GET | `/api/forms/{form_id}/analytics/funnel` | Step-by-step drop-off funnel |
| GET | `/api/forms/{form_id}/analytics/interactions` | Field interaction events |
| GET | `/api/forms/{form_id}/analytics/questions` | Per-question answer breakdown |

---

## Public forms

No user session required. Used by `/f/[slug]` public form pages.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/public/forms/{slug}` | Get published form schema (or access state) |
| POST | `/api/public/forms/{slug}/verify-password` | Verify form password. Sets access cookie |
| POST | `/api/public/forms/{slug}/responses` | Submit a response |
| POST | `/api/public/forms/{slug}/events` | Track analytics event |

### Public access states

`GET /api/public/forms/{slug}` may return an access state instead of the full form:

| State | Meaning |
|-------|---------|
| `ok` | Form available |
| `not_found` | Slug does not exist or not published |
| `expired` | Past `expires_at` |
| `limit_reached` | At `response_limit` |
| `password_required` | Password gate active |

### Submit response body

```json
{
  "answers": { "field_id": "value" },
  "respondentEmail": "optional@email.com",
  "startedAt": "2026-01-01T00:00:00Z",
  "metadata": { "referrer": "...", "userAgent": "..." }
}
```

### Track event body

```json
{
  "eventType": "form_view",
  "step": 1,
  "fieldId": "optional",
  "sessionId": "anonymous-session-id",
  "metadata": {}
}
```

---

## Error responses

Standard error shape:

```json
{
  "detail": "Human-readable message"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Validation error |
| 401 | Not authenticated |
| 403 | Forbidden (not form owner) |
| 404 | Resource not found |
| 409 | Conflict (e.g. duplicate email) |
| 429 | Rate limited |
| 500 | Server error |

---

## Rate limiting

Public endpoints (`/api/public/forms/*`) are rate-limited per IP/session. Returns `429` when exceeded.

Default: 30 requests per 60 seconds per key. See [Services & Infrastructure](./services.md#redis--upstash-rate-limiting).

---

## Related docs

- [Backend Architecture](./backend.md) — implementation details
- [Database Schema](./database.md) — data model
- [Frontend Architecture](./frontend.md) — how the UI calls these endpoints
