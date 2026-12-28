# Frontend Architecture

FormForge's web UI lives in `frontend/`. It is a **Next.js 15** App Router application using **React 19** and **TypeScript**.

## Tech stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Components | [UI Kit](https://ui-kit.jaisehgal.com) (`@jaisehgal26/ui-kit`), `royal` theme |
| State | Zustand (builder) |
| Drag & drop | @dnd-kit |
| Charts | UI Kit `Chart` |
| Icons | lucide-react |
| Toasts | UI Kit `toast`, through `src/lib/toast.ts` |

## Directory structure

```
frontend/
├── src/
│   ├── app/                 # Routes (App Router)
│   ├── components/          # React components
│   │   ├── analytics/       # Numbers: where people stop, per question
│   │   ├── answers/         # Answers as a pile of sheets or a list
│   │   ├── auth/              # Login/signup shells
│   │   ├── brand/             # Logo assets
│   │   ├── builder/         # Form builder UI
│   │   ├── dashboard/         # The print shop: line, table, archive drawer
│   │   ├── landing/           # Marketing pages
│   │   ├── layout/            # Signed-in user and account menu
│   │   ├── public-form/       # Public form renderer
│   │   ├── shop/              # Shop, Paper and HangingPage scenery
│   │   ├── seo/               # JSON-LD helpers
│   │   ├── theme/             # Dark/light theme provider
│   │   └── ui/                # Shared components on UI Kit classes
│   ├── hooks/                 # Custom React hooks
│   ├── lib/                   # Utilities, API clients, auth
│   ├── stores/                # Zustand stores
│   └── types/                 # Shared TypeScript types
├── next.config.ts
└── package.json
```

Path alias: `@/*` → `frontend/src/*`

## Routing

| Route | File | Auth | Purpose |
|-------|------|------|---------|
| `/` | `app/page.tsx` | Public | Landing page |
| `/login` | `app/(auth)/login/page.tsx` | Public | User login |
| `/signup` | `app/(auth)/signup/page.tsx` | Public | User registration |
| `/dashboard` | `app/dashboard/page.tsx` | Protected | Forms on the line, the table and in the drawer |
| `/dashboard/forms/new` | `app/dashboard/forms/new/page.tsx` | Protected | Create form |
| `/dashboard/forms/[formId]/[view]` | `app/dashboard/forms/[formId]/layout.tsx` | Protected | One form: `builder`, `rules`, `responses`, `analytics` or `settings` |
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

### Look

FormForge is drawn as a print shop. Its colors and shapes are in `app/globals.css` on top of UI Kit's `royal` theme. `components/shop/shop.tsx` has the deep blue areas (`Shop`), printed sheets (`Paper`) and the page with one sheet on a line (`HangingPage`). Public forms never use these: they keep the owner's own colors.

### Builder (`components/builder/`)

| Component | Role |
|-----------|------|
| `builder-shell.tsx` | Loads and saves one form, switches between its parts |
| `builder-header.tsx` | Name, parts, undo, Try it, menu |
| `setting-table.tsx` | Type case, sheet and editor side by side, with drag and drop |
| `type-case.tsx` | The kinds of questions, pressed or dragged onto the sheet |
| `sheet.tsx`, `field-card.tsx` | The form being set, and one question on it |
| `field-editor-panel.tsx` | Question, checks and rules of the chosen question |
| `press.tsx` | Hold to publish |
| `rules-route.tsx`, `logic-editor.tsx` | The way through the form, and one rule |
| `form-preview.tsx` | Try it |
| `settings-panel.tsx` | Settings, access and brand |

### Answers and numbers

| Component | Role |
|-----------|------|
| `answers/answers.tsx` | Loading, search, range, export, delete |
| `answers/answer-pile.tsx` | The pile and the list |
| `analytics/analytics-dashboard.tsx` | Numbers for a date range |
| `analytics/where-people-stop.tsx` | Who opened, started and sent it |

"New" answers are counted in the browser (`lib/seen-answers.ts`), so each device keeps its own count.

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
| `print-shop.tsx` | Forms by status, moved by dragging or from their menu |
| `small-sheet.tsx` | One form as a small printed sheet |
| `delete-form-modal.tsx` | Delete, after typing the name |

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
