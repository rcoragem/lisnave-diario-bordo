# Architecture Research

**Domain:** Single-user Next.js POC on Vercel — task log (form + list + calendar)
**Researched:** 2026-12-13
**Confidence:** HIGH (standard Next.js/Vercel patterns, verified against official docs for Blob and auth)

## Standard Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                           Browser (Client)                           │
├──────────────────────────────────────────────────────────────────────┤
│  ┌───────────┐  ┌────────────────┐  ┌───────────┐  ┌───────────┐     │
│  │ Login form│  │ Entry form     │  │ List view │  │ Calendar  │     │
│  │           │  │ (+ img compress│  │           │  │ view      │     │
│  │           │  │  before upload)│  │           │  │           │     │
│  └─────┬─────┘  └────────┬───────┘  └─────┬─────┘  └─────┬─────┘     │
├────────┴─────────────────┴────────────────┴──────────────┴──────────┤
│                     Next.js Middleware (route guard)                 │
├────────────────────────────────────────────────────────────────────┤
│                  Next.js App Router — Server Layer                   │
│  ┌──────────────┐  ┌───────────────────┐  ┌────────────────────┐    │
│  │ Auth route /  │  │ Server Actions:    │  │ Server Actions /   │    │
│  │ session cookie│  │ createEntry,       │  │ route handlers:    │    │
│  │ (jose/iron)   │  │ updateEntry,       │  │ createType,        │    │
│  │               │  │ deleteEntry,       │  │ updateType          │    │
│  │               │  │ listEntries        │  │                     │    │
│  └──────┬───────┘  └─────────┬──────────┘  └──────────┬──────────┘    │
├─────────┴────────────────────┴────────────────────────┴──────────────┤
│                         Data / Storage Layer                          │
│  ┌──────────────────┐        ┌─────────────────────────────────┐     │
│  │ Postgres (Neon /  │        │ Vercel Blob (photo files)        │     │
│  │ Vercel Postgres)  │        │ — entry stores blob URL(s) only  │     │
│  │ tables: entries,  │        │                                   │     │
│  │ types             │        │                                   │     │
│  └──────────────────┘        └─────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| Auth | Verify fixed email/password, issue session, protect routes | Server Action compares input to `AUTH_EMAIL`/`AUTH_PASSWORD_HASH` env vars; `jose` signs a session cookie (httpOnly, secure); `middleware.ts` checks cookie, redirects to `/login` if absent/invalid |
| Entries data model | CRUD for logged tasks; owns title, typeId, description, date/time, photo URLs | Server Actions calling Drizzle/Prisma against `entries` table; one query serves both list and calendar (same source of truth) |
| Types data model | CRUD for user-managed type+color; referenced by entries | Server Actions against `types` table; entries store `typeId` FK, color rendered by joining/looking up type |
| Photo pipeline | Compress image client-side, upload, store reference | Browser-side compression (`browser-image-compression` or `canvas` resize) before `fetch` upload; Vercel Blob `put()` (server action, <4.5MB) or client-upload token flow for larger files; store resulting blob URL string on the entry row |
| List view | Render entries as a scrollable/sortable list, color-tagged by type | Server Component fetches entries+types, renders list; client-side filters optional |
| Calendar view | Render same entries on a month grid, color-tagged by type | Server Component fetches same entries; a lightweight custom month-grid component (date-fns for date math) maps entries to days — avoid a heavy calendar library for this POC's needs |

## Recommended Project Structure

```
src/
├── app/
│   ├── login/
│   │   └── page.tsx            # login form, calls auth action
│   ├── (protected)/             # route group behind middleware
│   │   ├── layout.tsx           # shared nav (list/calendar/types links)
│   │   ├── page.tsx             # list view (default landing)
│   │   ├── calendar/
│   │   │   └── page.tsx         # calendar view
│   │   ├── new/
│   │   │   └── page.tsx         # entry form (create)
│   │   ├── entries/[id]/
│   │   │   └── edit/page.tsx    # entry form (edit) — optional for POC
│   │   └── types/
│   │       └── page.tsx         # manage types (create/edit + color)
│   └── api/
│       └── blob-upload/route.ts # only if using client-upload token flow
├── middleware.ts                # session check, redirect to /login
├── actions/
│   ├── auth.ts                  # login/logout server actions
│   ├── entries.ts                # createEntry, updateEntry, deleteEntry, listEntries
│   └── types.ts                  # createType, updateType, listTypes
├── lib/
│   ├── db.ts                    # Drizzle/Prisma client singleton
│   ├── schema.ts                 # entries + types table definitions
│   ├── session.ts                 # jose sign/verify helpers
│   └── blob.ts                    # put()/upload() wrapper
├── components/
│   ├── entry-form.tsx            # title, type select, photo input, description, date/time
│   ├── photo-input.tsx            # client component: pick, compress, preview
│   ├── entry-list.tsx
│   ├── calendar-grid.tsx
│   └── type-badge.tsx             # renders type name/color pill
└── types.ts                       # shared TS types (Entry, TaskType)
```

### Structure Rationale

- **`actions/` as the sole data-mutation boundary:** list/calendar/form components never touch the DB or Blob directly — they call Server Actions. Keeps the data model swappable (e.g., Prisma → Drizzle) without touching UI.
- **`(protected)` route group + `middleware.ts`:** single choke point for the auth boundary; every page under it is guarded without per-page checks.
- **List and calendar both read from `actions/entries.ts#listEntries`:** one query, two renderers — this is the core "same data, two views" requirement, so it must not fork into separate fetch paths.
- **`photo-input.tsx` isolated as its own client component:** compression must run in the browser (before upload); isolating it keeps `entry-form.tsx` server-renderable except for this one interactive piece.

## Architectural Patterns

### Pattern 1: Server Actions as the only data boundary

**What:** All reads/writes to Postgres and Blob happen inside `actions/*.ts`, called directly from Server/Client Components (no separate REST API layer).
**When to use:** Single-app, single-deployment-target projects (exactly this case) — Next.js App Router + Vercel.
**Trade-offs:** Fast to build, no API versioning overhead; downside is actions are tightly coupled to Next.js (fine for a POC, would need an API layer if a second client — e.g., mobile — appeared later).

**Example:**
```typescript
// actions/entries.ts
'use server';
export async function createEntry(data: NewEntryInput) {
  await requireSession(); // throws/redirects if not logged in
  const [entry] = await db.insert(entries).values(data).returning();
  return entry;
}
```

### Pattern 2: Compress-then-upload, store URL not blob

**What:** Image compression happens client-side before the network call; the server only ever receives an already-small file and stores the resulting Blob URL as a string column on `entries`.
**When to use:** Any photo-upload feature where raw phone photos (often 3-10MB) would blow past Server Action body limits (~1MB default, configurable) or Vercel Function limits (4.5MB for server-side `put()`).
**Trade-offs:** Client compression adds a dependency and a brief UI wait; it avoids ever sending huge payloads to serverless functions and keeps the DB schema simple (string/string[] column, no BLOB in Postgres).

**Example:**
```typescript
// components/photo-input.tsx (client)
const compressed = await imageCompression(file, { maxSizeMB: 0.8, maxWidthOrHeight: 1600 });
const { url } = await upload(compressed.name, compressed, { access: 'public', handleUploadUrl: '/api/blob-upload' });
// url saved into form state, submitted alongside other entry fields
```

### Pattern 3: Single source of truth for list/calendar

**What:** Both views call the same `listEntries()` action (optionally with date-range params) and render the result differently — list renders chronologically, calendar groups by day-of-month.
**When to use:** Whenever two views present the same underlying records (explicit requirement here: "calendar is an alternative display of the same data").
**Trade-offs:** None meaningful at this scale; the alternative (separate queries per view) risks drift and is strictly worse.

## Data Flow

### Entry creation flow

```
User fills form (title, type, photo, description, date/time)
    ↓
photo-input.tsx: compress image client-side (browser-image-compression)
    ↓
Upload compressed file → Vercel Blob (put() via Server Action, or client-upload token flow if >4.5MB)
    ↓ (blob URL returned)
Form submit → actions/entries.ts#createEntry({ title, typeId, photoUrls, description, occurredAt })
    ↓
requireSession() check → Drizzle/Prisma insert into `entries` table (Postgres)
    ↓
revalidatePath('/') and revalidatePath('/calendar')
    ↓
List view and Calendar view both re-fetch via listEntries() → render updated data
```

### Auth flow

```
Login form submit (email + password)
    ↓
actions/auth.ts#login: compare against AUTH_EMAIL / AUTH_PASSWORD_HASH env vars (bcrypt compare)
    ↓
On match: jose signs a session token → set httpOnly, secure, sameSite cookie
    ↓
middleware.ts (runs on every request to (protected) routes): verify cookie signature/expiry
    ↓
Valid → request proceeds; Invalid/missing → redirect to /login
```

### Types management flow

```
User creates/edits a type (name + color picker) in /types
    ↓
actions/types.ts#createType / updateType → insert/update `types` table
    ↓
revalidatePath affecting entry-form (type select) and list/calendar (color lookup)
    ↓
Entries reference types by typeId (FK) — color is always resolved live from `types`,
never duplicated onto the entry row (so editing a type's color repaints all its entries)
```

## Scaling Considerations

This is explicitly a single-user POC — scaling to "users" isn't the axis that matters. The realistic growth axis is **data volume for one user** (years of daily entries + photos).

| Scale | Architecture Adjustments |
|-------|--------------------------|
| POC / first months (dozens–hundreds of entries) | Current design as-is: single Postgres table scan for list/calendar, no pagination needed |
| 1k+ entries, multi-year history | Add pagination/date-range params to `listEntries()`; calendar should already query by visible month only (don't fetch all entries for calendar) |
| Large photo volume | Vercel Blob storage cost grows with retained files — compression at upload time matters most here; consider a periodic re-compression pass only if cost becomes an issue (unlikely at personal-use scale) |

### Scaling Priorities

1. **First likely friction:** calendar view fetching *all* entries instead of the visible month — fix by scoping `listEntries({ from, to })` by the month shown, not hardcoding "fetch everything."
2. **Second, much later:** list view without pagination becoming slow after years of daily use — add `limit`/cursor only if/when it's actually felt; premature for a POC.

## Anti-Patterns

### Anti-Pattern 1: Hardcoding types as an enum/constant list

**What people do:** Define `TaskType = 'maintenance' | 'repair' | ...` as a TS union or DB enum.
**Why it's wrong:** Explicitly out of scope per PROJECT.md — user must create/edit types and colors inside the app without a deploy. An enum/constant requires a code change + redeploy for every new type.
**Instead:** `types` is a normal table (`id`, `name`, `color`) managed via CRUD Server Actions; `entries.typeId` is a FK.

### Anti-Pattern 2: Storing photo binaries in Postgres

**What people do:** Save uploaded image bytes as a `bytea`/base64 column.
**Why it's wrong:** Bloats the DB, slows every query that touches `entries`, and Postgres isn't built for serving large binary blobs over HTTP.
**Instead:** Upload to Vercel Blob, store only the returned URL (string or string[]) on the entry row.

### Anti-Pattern 3: Separate fetch logic per view

**What people do:** Write `getEntriesForList()` and `getEntriesForCalendar()` as two independently-evolving queries.
**Why it's wrong:** Guarantees drift (filters/fields added to one, forgotten in the other) and directly contradicts the stated design ("calendar is an alternative display of the same data").
**Instead:** One `listEntries()` (optionally parameterized by date range), two renderers.

### Anti-Pattern 4: Server-side-only photo compression (or none at all)

**What people do:** Accept the raw phone photo and only compress/resize after it hits the server (e.g., with `sharp` in a Server Action).
**Why it's wrong:** Raw phone photos (3-10MB+) risk exceeding Server Action body-size limits (~1MB default) and Vercel Function payload limits before compression even runs.
**Instead:** Compress client-side first (small, fast library like `browser-image-compression`), then upload the already-small file. Server-side re-compression is optional polish, not the primary mechanism.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Vercel Blob | `put()` in a Server Action (files <4.5MB) or client-upload token flow (`handleUpload()` + `@vercel/blob/client`) for larger files | After client-side compression, images should comfortably fit the simpler server-upload path for this POC — avoids building the token-exchange route unless needed |
| Postgres (Neon or Vercel Postgres) | Drizzle or Prisma as ORM, single connection pool via `lib/db.ts` singleton | Either ORM is fine at this scale; Drizzle has a lighter footprint and SQL-like query builder which maps cleanly to the two simple tables here |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| UI components ↔ data layer | Server Actions only (no client-side fetch to a REST API) | Keeps the POC to one layer of indirection; revisit only if a second client (e.g., mobile app) is ever added |
| Entries ↔ Types | FK reference (`entries.typeId → types.id`), color resolved by join/lookup at render time | Never denormalize color onto the entry — editing a type's color must repaint all its past entries |
| Auth ↔ everything else | `middleware.ts` gate + `requireSession()` guard inside every Server Action that touches data | Belt-and-suspenders: middleware blocks page access, action-level check blocks direct action invocation bypassing a page |

## Sources

- [Vercel Blob — Server Uploads](https://vercel.com/docs/vercel-blob/server-upload) — HIGH confidence, official docs: server-upload suits files <4.5MB (Vercel Function body limit)
- [Vercel Blob — Client Uploads](https://vercel.com/docs/vercel-blob/client-upload) — HIGH confidence, official docs: token-exchange flow (`handleUpload()`) for larger files
- [Next.js official auth guide](https://nextjs.org/docs/app/guides/authentication) — HIGH confidence, official docs: session-cookie pattern, SESSION_SECRET env var, recommends `jose` for Edge-compatible signing
- Community sources (dev.to, multiple) on middleware-based route protection — MEDIUM confidence, cross-checked against official Next.js auth guide; note CVE-2025-29927 (middleware bypass) means action-level `requireSession()` checks are still needed, not middleware alone
- Upstash blog, "Best file storage for Next.js" (2026) — LOW/vendor-biased on its storage recommendation, but its note on Server Action ~1MB default body limit is consistent with Vercel's own docs and used only for that fact

---
*Architecture research for: single-user Next.js/Vercel task-log POC*
*Researched: 2026-12-13*
