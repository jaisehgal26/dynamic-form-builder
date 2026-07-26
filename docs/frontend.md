# Frontend Architecture

FormForge's web UI lives in `frontend/`. It is a **Next.js 15** App Router application using **React 19** and **TypeScript**.

## Tech stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Components | shadcn/ui (Radix UI primitives) |
| State | Zustand (builder), React Hook Form + Zod (forms) |
| Drag & drop | @dnd-kit |
| Charts | Recharts |
| Icons | lucide-react |
| Toasts | sonner |

## Directory structure

```
frontend/
├── src/
│   ├── app/                 # Routes (App Router)
│   ├── components/          # React components
│   │   ├── analytics/       # Charts, funnel, metrics
│   │   ├── auth/              # Login/signup shells
│   │   ├── brand/             # Logo assets
│   │   ├── builder/         # Form builder UI
│   │   ├── dashboard/         # Dashboard home, responses
│   │   ├── landing/           # Marketing pages
│   │   ├── layout/            # Dashboard chrome, headers
│   │   ├── public-form/       # Public form renderer
│   │   ├── seo/               # JSON-LD helpers
│   │   ├── theme/             # Dark/light theme provider
│   │   └── ui/                # shadcn/ui primitives
│   ├── hooks/                 # Custom React hooks
│   ├── lib/                   # Utilities, API clients, auth
│   ├── stores/                # Zustand stores
│   └── types/                 # Shared TypeScript types
├── components.json            # shadcn/ui config
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

Path alias: `@/*` → `frontend/src/*`

## Routing

| Route | File | Auth | Purpose |
|-------|------|------|---------|
| `/` | `app/page.tsx` | Public | Landing page |
| `/login` | `app/(auth)/login/page.tsx` | Public | User login |
| `/signup` | `app/(auth)/signup/page.tsx` | Public | User registration |
| `/dashboard` | `app/dashboard/page.tsx` | Protected | Form list |
| `/dashboard/forms/new` | `app/dashboard/forms/new/page.tsx` | Protected | Create form |
| `/dashboard/forms/[formId]/builder` | `app/dashboard/forms/[formId]/builder/page.tsx` | Protected | Form builder |
| `/dashboard/forms/[formId]/responses` | `app/dashboard/forms/[formId]/responses/page.tsx` | Protected | Response table |
| `/dashboard/forms/[formId]/analytics` | `app/dashboard/forms/[formId]/analytics/page.tsx` | Protected | Analytics |
| `/f/[slug]` | `app/f/[slug]/page.tsx` | Public | Published form |

### Middleware

`frontend/src/middleware.ts` protects `/dashboard/*`:

- Unauthenticated users → redirect to `/login?redirect=...`
- Authenticated users on `/login` or `/signup` → redirect to `/dashboard`
- Session verified via JWT in `ff_session` cookie (same `AUTH_SECRET` as backend)

## API access patterns

### Client components

Use same-origin `fetch('/api/...')`. In local dev, Next.js rewrites `/api/*` to `http://localhost:8000/api/*`. On Vercel, `vercel.json` routes `/api/*` to the Python serverless function.

```typescript
const res = await fetch("/api/forms", { credentials: "include" });
```

### Server components

Use `serverFetch()` / `serverFetchJson()` from `frontend/src/lib/server-api.ts`:

- Forwards `ff_session` cookie from the incoming request
- Base URL: `API_URL` → `VERCEL_URL` → `http://localhost:8000`

### Shared utilities

| File | Purpose |
|------|---------|
| `lib/api.ts` | Error parsing, fetch helpers |
| `lib/auth.ts` | Client auth helpers |
| `lib/auth-constants.ts` | Cookie name, session constants |
| `lib/public-tokens.ts` | Public form access token handling |
| `lib/form-helpers.ts` | Form schema utilities |
| `lib/analytics.ts` | Analytics event helpers |
| `lib/csv.ts` | CSV export client logic |
| `lib/slug.ts` | Slug generation |
| `lib/validations.ts` | Zod schemas for auth forms |

## State management

### Builder store (`stores/use-builder-store.ts`)

Zustand store for the form builder:

- Form schema (title, fields, settings, theme)
- Selected field, undo/redo history
- Autosave to `/api/forms/{id}/schema`
- Field CRUD, reorder, logic rules

### Theme

`components/theme/theme-provider.tsx` persists light/dark preference in `localStorage`.

## Key component areas

### Builder (`components/builder/`)

| Component | Role |
|-----------|------|
| `builder-shell.tsx` | Main builder layout and tabs |
| `builder-canvas.tsx` | Drag-and-drop field canvas |
| `field-card.tsx` | Individual field in canvas |
| `field-palette.tsx` | Add-field sidebar |
| `field-editor-panel.tsx` | Field property editor |
| `field-advanced-panel.tsx` | Validation and logic editor |
| `floating-field-toolbar.tsx` | Context toolbar on selected field |
| `form-header-card.tsx` | Form title/description editor |
| `form-preview.tsx` | Live preview pane |
| `logic-editor.tsx` | Conditional logic UI |
| `settings-panel.tsx` | Form settings (multi-step, thank-you, etc.) |

### Public form (`components/public-form/`)

| Component | Role |
|-----------|------|
| `public-form-renderer.tsx` | Multi-step form submission flow |
| `field-renderer.tsx` | Renders each field type |
| `password-gate.tsx` | Password-protected form gate |
| `closed-screen.tsx` | Expired/limit-reached state |

### Dashboard (`components/dashboard/`)

| Component | Role |
|-----------|------|
| `dashboard-home.tsx` | Form list with create/delete |
| `create-form-dialog.tsx` | New form modal |
| `responses-client.tsx` | Response table with export |

## Types

Primary types in `frontend/src/types/`:

- **`form.ts`** — `FieldType`, `FormFieldDef`, `FormSchema`, `FormSettings`, `FormTheme`, `LogicRule`, `FormSummary`, `PublicFormPayload`
- **`response.ts`** — Response list/detail types

### Supported field types

`short_text`, `long_text`, `email`, `phone`, `number`, `date`, `single_choice`, `multiple_choice`, `dropdown`, `rating`, `nps`, `file_upload`, `section_heading`, `page_break`

See `FIELD_TYPES` in `types/form.ts` for the canonical list.

## Scripts

```bash
cd frontend
npm run dev        # Dev server (port 3000)
npm run build      # Production build
npm run start      # Start production server
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

## Environment variables (frontend)

| Variable | Purpose |
|----------|---------|
| `AUTH_SECRET` | JWT verification in middleware (min 16 chars) |
| `API_URL` | Server-side API base URL (default `http://localhost:8000`) |
| `NEXT_PUBLIC_APP_URL` | Public app URL for links/SEO |
| `GOOGLE_SITE_VERIFICATION` | Optional SEO meta tag |

## Related docs

- [API Reference](./api-reference.md) — endpoints the frontend calls
- [Architecture](./architecture.md) — request flow and deployment
- [Development](./development.md) — local setup
