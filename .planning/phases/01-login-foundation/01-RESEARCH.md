# Phase 1: Login & Foundation - Research

**Researched:** 2026-12-13
**Domain:** Supabase Auth (email+password, single fixed user) on Next.js 16 App Router/Vercel, plus durable Postgres schema + Storage bucket wiring
**Confidence:** HIGH (Supabase official docs confirmed core patterns), MEDIUM (exact Server Action re-check code not published verbatim by Supabase — inferred from stated principles), LOW (API key naming is mid-migration, two valid forms coexist)

## Summary

Phase 1 replaces the original STACK.md recommendation (`iron-session` + env-var credential + Neon/Drizzle/Vercel Blob) with **Supabase Auth + Supabase Postgres + Supabase Storage**, per the locked decision in `01-CONTEXT.md` (D-01) and the project-wide stack override in `PROJECT.md`/`CLAUDE.md`. The old research docs (STACK.md, ARCHITECTURE.md, PITFALLS.md) still carry valid *framework-level* and *pitfall-level* knowledge (Next.js/Vercel limits, EXIF/HEIC/timezone traps for Phase 2, CVE-2025-29927 warning) but their DB/auth/storage package recommendations are superseded — do not install `iron-session`, `bcryptjs`, `drizzle-orm`, `@neondatabase/serverless`, or `@vercel/blob` for this phase.

The standard, current (as of this research pass) pattern is `@supabase/ssr` + `@supabase/supabase-js`: a browser client, a server client (cookie-based, used in Server Components/Actions/Route Handlers), and a session-refresh layer that runs on every request (`middleware.ts` on Next.js 15 and earlier; Next.js 16 renamed this file `proxy.ts`, same `@supabase/ssr` code inside — this repo is on `next@16.5.1`, so **use `proxy.ts`**, not `middleware.ts`). The refresh layer must call `supabase.auth.getClaims()` (or `getUser()`) — never trust `getSession()` server-side, since it does not revalidate against the Auth server. Per CVE-2025-29927 and Supabase's own stated model, this refresh-layer check is a UX fast-path only; every Server Action/Server Component/Route Handler that touches `tasks`/`types` data must independently re-verify the session (AUTH-04) — Supabase's RLS policies on the Postgres tables give you a second, structural enforcement layer for free, on top of the application-level check.

**Primary recommendation:** Use `@supabase/ssr` (browser + server clients) + `@supabase/supabase-js`, a single real Supabase Auth user (rodrigo.coragem9@gmail.com) created via the Supabase dashboard, `proxy.ts` for session-refresh-and-redirect, RLS policies on every table/bucket scoped to `auth.role() = 'authenticated'` (single-user app — no need for per-`user_id` row scoping since there is exactly one possible authenticated identity), and plain Supabase-JS (PostgREST) queries for the `tasks`/`types` tables rather than adding Drizzle/Prisma — a second ORM layer on top of Supabase duplicates what PostgREST + generated types already give a 2-table POC.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Login form + credential submission | Browser / Client | Frontend Server (SSR) | Form is a Client Component (needs interactivity/error state); submission goes through a Server Action, which is the actual auth boundary |
| Session issuance & cookie storage | Frontend Server (SSR) | — | `@supabase/ssr` writes the `sb-<ref>-auth-token` cookie via the Server Action/Route Handler response; Supabase Auth (hosted) issues the JWT |
| Session refresh on navigation | Frontend Server (SSR) | — | `proxy.ts` (Next.js 16's `middleware.ts` equivalent) calls `getClaims()`/`getUser()` on every matched request, rotates the refresh token, fast-path redirects to `/login` |
| Server-side re-check before data access (AUTH-04) | API / Backend (Server Actions) | Database (RLS) | Every Server Action/Server Component that reads/writes `tasks`/`types` must call `getClaims()`/`getUser()` itself — proxy-only gating is bypassable (CVE-2025-29927); RLS is the structural backstop |
| `tasks`/`types` schema + durability | Database / Storage | — | Supabase-hosted Postgres; schema defined via Supabase CLI migrations, not a separate ORM's migration system |
| Photo storage bucket wiring | Database / Storage | API / Backend | Supabase Storage bucket + RLS policy on `storage.objects`; upload call itself (Phase 2) goes through a Server Action or client-side `upload()` using the authenticated Supabase client |
| Logout | Browser / Client | Frontend Server (SSR) | Button triggers a Server Action calling `supabase.auth.signOut()`, which clears the cookie server-side, then redirects |

## Project Constraints (from CLAUDE.md)

CLAUDE.md's own "Constraints" section explicitly states the Supabase override: *"Stack: Vercel (hosting) + Supabase (DB, auth, storage de fotos) — substitui a recomendação inicial de research (Neon/Drizzle/iron-session/Vercel Blob)."* Note: CLAUDE.md also contains a large pasted "Technology Stack" block that is the **stale pre-override STACK.md content** (Neon/Drizzle/iron-session/Vercel Blob) — this contradicts CLAUDE.md's own Constraints line immediately above it. The Constraints line, `PROJECT.md`'s Key Decisions table, and `01-CONTEXT.md` D-01 are the three independent, mutually-consistent, more specific sources — this research treats **Supabase as locked** and the pasted old stack table inside CLAUDE.md as superseded leftover text, not a live directive. Other CLAUDE.md directives that remain binding:

- Single fixed user, email `rodrigo.coragem9@gmail.com` — no multi-account.
- POC scope — keep simple; list/form/calendar are the only required pieces overall (Phase 1 only touches auth + foundation).
- GSD workflow enforcement: file edits must happen inside a GSD command context (already satisfied — this is phase-plan research feeding `/gsd:plan-phase`).
- No project-local coding conventions or architecture doc exists yet — this phase establishes the first ones.

## User Constraints (from CONTEXT.md)

<user_constraints>

### Locked Decisions

- **D-01:** Use Supabase Auth (email + password) for the fixed login, not a custom env-var credential check. The user (rodrigo.coragem9@gmail.com) is a real Supabase Auth user. Rationale: Supabase is already the stack for DB + storage, so reusing its auth avoids a separate custom session/cookie implementation.
- **D-02:** Server-side session checks must exist on every data-mutating Server Action / route, not only in middleware (CVE-2025-29927 — middleware-only gating is bypassable). Applies starting Phase 1, must be followed by Phases 2-3 too.
- **D-03:** Use Supabase's default session/refresh-token behavior (long-lived with automatic refresh) rather than a custom short expiry. Personal app — user should not need to re-login frequently.
- **D-04:** Unauthenticated access to any protected route redirects to `/login`. After successful login, user is returned to the page they originally requested (not always a fixed default page). If no original destination, land on the default view (list).
- **D-05:** Show a generic error message on failed login (do not reveal whether email or password was wrong). No custom rate-limiting/lockout for this POC — rely on Supabase Auth's built-in protections. Can be revisited if abuse is ever observed.

### Claude's Discretion

- Exact wording of the generic login error message.
- Whether the post-login redirect uses a query param (`?next=`) or another mechanism.

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | Utilizador faz login com email + password fixos (rodrigo.coragem9@gmail.com) | Supabase Auth `signInWithPassword()` in a Server Action; see Code Examples — Login Server Action |
| AUTH-02 | Sessão mantém-se após refresh da página | `@supabase/ssr` cookie-based session + `proxy.ts` refresh-on-every-request pattern; see Architecture Patterns — Pattern 1 |
| AUTH-03 | Utilizador pode fazer logout | `supabase.auth.signOut()` Server Action clearing the cookie; see Code Examples — Logout Server Action |
| AUTH-04 | Qualquer rota/ação de dados está protegida mesmo sem a UI (não só o middleware) | Per-action `getClaims()`/`getUser()` re-check (Pattern 2) + RLS policies on `tasks`/`types`/`storage.objects` as a structural backstop (Don't Hand-Roll, Common Pitfalls — CVE-2025-29927) |

</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|---------------|
| `@supabase/supabase-js` | 2.120.0 [VERIFIED: npm registry + supabase.com/docs] | Supabase client SDK (Auth, Postgres/PostgREST, Storage) | Official vendor SDK; one package covers all three Supabase services this phase needs |
| `@supabase/ssr` | 0.12.7 [VERIFIED: npm registry + supabase.com/docs] | Cookie-based session handling for Next.js SSR (browser/server/proxy clients) | Official replacement for the deprecated `@supabase/auth-helpers-nextjs`; required for App Router Server Components/Actions to read the auth cookie |
| Next.js | 16.5.1 [VERIFIED: npm registry] | Framework (already scaffolding decision, carried from STACK.md) | Unchanged by the Supabase override — only DB/auth/storage packages changed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `zod` | ^4.x [ASSUMED — carried from STACK.md, not re-verified this pass] | Validate login form input server-side inside the Server Action | Re-validate email/password shape before calling `signInWithPassword()`; client checks are not security |
| `supabase` (CLI, dev-only, not a runtime dependency) | current | Local dev DB, migrations, type generation (`supabase gen types typescript`) | Install globally or via `npx supabase`; use for `supabase init`, `supabase db diff`, `supabase db push` workflow |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Supabase Auth (hosted, real user) | Custom `iron-session` + env-var credential (original STACK.md recommendation) | Locked out by D-01 — user explicitly chose to reuse Supabase Auth since DB/storage already live there; revisit only if Supabase is ever dropped entirely |
| Plain `@supabase/supabase-js` (PostgREST) queries for `tasks`/`types` | Drizzle ORM against the Supabase Postgres connection string | Drizzle is viable (Supabase Postgres is just Postgres), but adds a second query layer/migration system on top of Supabase's own CLI-migration + generated-types workflow, for only 2 tables — not justified for this POC. Revisit if the schema grows complex enough to want Drizzle's typed query builder. |
| `proxy.ts` (Next.js 16 naming) | `middleware.ts` | Only relevant if the project were on Next.js ≤15; this repo scaffolds on 16.5.1, so `proxy.ts` is the correct file name — using `middleware.ts` would not run |

**Installation:**
```bash
npm install @supabase/supabase-js @supabase/ssr
npm install -D supabase  # CLI, optional if using the global/npx binary instead
```

**Version verification:** Confirmed via `npm view @supabase/supabase-js version` → 2.120.0, `npm view @supabase/ssr version` → 0.12.7, `npm view next version` → 16.5.1 (run 2026-12-13). `@supabase/ssr` is pre-1.0 (0.x) — treat its API as more likely to shift between minors than a 1.0+ package; pin exactly rather than with `^` if build stability matters more than picking up fixes automatically.

## Package Legitimacy Audit

> slopcheck could not be installed in this research session (environment denied the `pip install` step). Per the graceful-degradation protocol, **every package below is tagged `[ASSUMED]`** regardless of npm-registry/official-docs confirmation, and the planner must gate each install behind a `checkpoint:human-verify` task.

| Package | Registry | Age | Downloads | Source Repo | slopcheck | Disposition |
|---------|----------|-----|-----------|-------------|-----------|-------------|
| `@supabase/supabase-js` | npm | multi-year, official Supabase org package | very high (foundational SDK for the Supabase platform) | github.com/supabase/supabase-js | not run (unavailable) | `[ASSUMED]` — approved pending human verify |
| `@supabase/ssr` | npm | official Supabase org package, active | high (standard Next.js/SvelteKit/Remix SSR auth helper) | github.com/supabase/ssr | not run (unavailable) | `[ASSUMED]` — approved pending human verify |
| `zod` | npm | carried from prior STACK.md research, not re-verified this pass | — | github.com/colinhacks/zod | not run (unavailable) | `[ASSUMED]` — approved pending human verify |

**Packages removed due to slopcheck [SLOP] verdict:** none (slopcheck did not run).
**Packages flagged as suspicious [SUS]:** none identified by name/registry inspection, but see disposition note above — all three require the planner's `checkpoint:human-verify` gate before `npm install`.

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────── Browser ───────────────────────────────┐
│  Login form (Client Component)        Logout button (Server Action)    │
└──────────────┬───────────────────────────────────┬────────────────────┘
               │ POST (Server Action)               │ POST (Server Action)
               ▼                                     ▼
┌──────────────────────────── proxy.ts (every matched request) ─────────┐
│  createServerClient() → supabase.auth.getClaims()                      │
│  valid → continue, refresh cookie if needed                            │
│  invalid/missing → redirect to /login?next=<original path>             │
└──────────────┬───────────────────────────────────────────────────────┘
               ▼
┌────────────────────── Next.js App Router — Server Layer ───────────────┐
│  actions/auth.ts: login()        actions/auth.ts: logout()             │
│    signInWithPassword()            signOut()                           │
│    → sets sb-<ref>-auth-token      → clears cookie                     │
│  Server Components / other Server Actions (Phase 2+):                  │
│    MUST independently call getClaims()/getUser() before any            │
│    tasks/types read or write — proxy check is UX-only, not the gate    │
└──────────────┬───────────────────────────────────────────────────────┘
               ▼
┌──────────────────────── Supabase (hosted) ─────────────────────────────┐
│  Auth: validates credentials, issues/refreshes JWT                      │
│  Postgres: tasks, types tables — RLS: authenticated role only           │
│  Storage: photos bucket — RLS on storage.objects: authenticated only    │
└─────────────────────────────────────────────────────────────────────┘
```

### Recommended Project Structure
```
src/
├── app/
│   ├── login/
│   │   └── page.tsx              # login form (Client Component) per 01-UI-SPEC.md
│   ├── (protected)/               # route group behind proxy.ts gating
│   │   ├── layout.tsx             # minimal shell + logout control (Phase 1 scope)
│   │   └── page.tsx               # placeholder landing (real list view lands Phase 3)
│   └── auth/
│       └── actions.ts             # 'use server' — login(), logout()
├── proxy.ts                        # Next.js 16 session-refresh + redirect gate (was middleware.ts pre-16)
├── lib/
│   └── supabase/
│       ├── client.ts               # createBrowserClient() — Client Components
│       ├── server.ts               # createServerClient() — Server Components/Actions/Route Handlers
│       └── proxy.ts                 # helper used by root proxy.ts (createServerClient bound to request/response)
└── db/
    └── migrations/                 # Supabase CLI migrations (tasks, types tables — schema only, no UI yet)
```

### Pattern 1: Three-client-file split (`@supabase/ssr`)
**What:** Separate `createBrowserClient()` (Client Components), `createServerClient()` (Server Components/Actions/Route Handlers, reads/writes cookies via Next's `cookies()`), and a proxy-bound client (reads/writes via `NextRequest`/`NextResponse`).
**When to use:** Always, for any Next.js App Router + Supabase SSR auth setup — this is the vendor's own required split, not a stylistic choice, because each context has a different cookie API.
**Example:**
```typescript
// lib/supabase/server.ts — Source: supabase.com/docs/guides/auth/server-side/nextjs
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component can't write cookies — proxy.ts refresh covers this
          }
        },
      },
    }
  )
}
```

### Pattern 2: Per-action session re-check (AUTH-04 / CVE-2025-29927)
**What:** Every Server Action or Server Component that reads/writes `tasks`/`types`/Storage calls `getClaims()` (or `getUser()`) itself, independent of the proxy check.
**When to use:** Always, on every data-touching entry point — this is the direct mitigation for AUTH-04 and the documented CVE.
**Example:**
```typescript
// lib/supabase/require-session.ts — pattern inferred from Supabase's stated
// getClaims()-over-getSession() guidance (supabase.com/docs/guides/auth/server-side/nextjs);
// exact helper name/shape not published verbatim by Supabase — write once, reuse everywhere.
import { createClient } from './server'
import { redirect } from 'next/navigation'

export async function requireSession() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims) {
    redirect('/login')
  }
  return data.claims
}
```
**Confidence note:** MEDIUM — Supabase's docs state the *principle* (don't trust `getSession()` server-side; proxy/middleware alone isn't sufficient; re-check in code that touches data) but did not publish an exact "here is the Server Action helper" snippet in the pages fetched this session. Validate `getClaims()` vs `getUser()` return shape against the installed `@supabase/ssr`/`@supabase/supabase-js` version before finalizing the helper.

### Pattern 3: RLS as structural backstop, not the only gate
**What:** Every table (`tasks`, `types`) and the Storage bucket carry RLS policies scoped to `auth.role() = 'authenticated'` (single real user — no need for per-`user_id` row filtering since there is exactly one possible identity). Application-level `requireSession()` checks remain mandatory — RLS is a second independent layer, not a replacement for Pattern 2.
**When to use:** From the first migration — RLS must be enabled before any table is queried through the anon/publishable key, or Supabase denies all access by default (which is itself the safe failure mode).
**Example:**
```sql
-- Source: supabase.com/docs/guides/storage/security/access-control (adapted — single-user, no per-folder scoping needed)
alter table public.tasks enable row level security;

create policy "authenticated users can do everything"
on public.tasks for all
to authenticated
using (true)
with check (true);
```

### Anti-Patterns to Avoid
- **Trusting `proxy.ts`/`middleware.ts` alone as the auth gate:** CVE-2025-29927 showed middleware-only gating is bypassable. Always re-check in the Server Action/Server Component itself (Pattern 2) — this is D-02, non-negotiable.
- **Calling `getSession()` server-side to decide access:** Supabase's own docs state `getSession()` does not revalidate against the Auth server and should not be trusted server-side. Use `getClaims()` or `getUser()`.
- **Writing a custom credential-comparison function:** D-01 explicitly rejects this (the old STACK.md `iron-session` + `bcryptjs` pattern) in favor of a real Supabase Auth user. Do not install `bcryptjs` or `iron-session` this phase.
- **Public Storage bucket for photos:** A public bucket serves every file to anyone with the URL, bypassing RLS entirely. Keep the photos bucket private even though this is a single-user POC — "durable and wired" per the phase goal implies the correct security posture from day one, not a shortcut to fix later.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|--------------|-----|
| Password hashing/storage for the fixed credential | A bcrypt-based env-var comparison (old STACK.md pattern) | Supabase Auth's built-in `signInWithPassword()` | D-01 locks this; Supabase Auth already hashes/stores/rotates securely — reimplementing it is pure risk with no benefit now that Supabase is the DB/storage vendor too |
| Session cookie signing/encryption | `iron-session`/`jose` custom cookie | `@supabase/ssr`'s cookie handling | Supabase's SDK already manages JWT issuance, refresh-token rotation, and secure cookie attributes; a parallel custom session would be a second, redundant auth system |
| Login rate-limiting/brute-force protection | Custom attempt counter/lockout | Supabase Auth's built-in protections (per D-05) | User explicitly deferred custom rate-limiting to Supabase's own protections for this POC; revisit only if abuse observed |
| Access control on `tasks`/`types`/photos | Only application-layer `if` checks | Postgres RLS policies (Pattern 3) | RLS fails closed by default (denies all access until a policy grants it) — a structurally safer default than remembering to add a check in every new Server Action later |

**Key insight:** Supabase was chosen specifically because it bundles Auth + Postgres + Storage under one RLS-governed security model — building any parallel custom mechanism (credential check, session cookie, or access gate) duplicates what the platform already provides and reintroduces the exact risks (CVE-2025-29927-style bypass, plaintext/weak credential handling) the original PITFALLS.md research warned against.

## Runtime State Inventory

Not applicable — this is a greenfield phase (no existing code, no prior auth/DB/storage system to migrate away from). Skipping per the greenfield omission rule.

## Common Pitfalls

### Pitfall 1: `proxy.ts` named `middleware.ts` (or vice versa) for the installed Next.js version
**What goes wrong:** Session-refresh code is written but never runs — pages render with stale/missing sessions, or the file is silently ignored.
**Why it happens:** Next.js 16 renamed the root gating file from `middleware.ts` to `proxy.ts`; most existing Supabase+Next.js tutorials online predate this rename and still show `middleware.ts`. This repo scaffolds on `next@16.5.1`.
**How to avoid:** Confirm the installed `create-next-app` output uses `proxy.ts` at the project root (same level as `app/`), not `middleware.ts`. If `create-next-app@latest` still scaffolds `middleware.ts` for 16.5.1 at execution time, re-verify against the live `nextjs.org` upgrade notes before trusting either filename blindly.
**Warning signs:** Session never persists after navigation; the refresh file appears correctly written but has no effect.

### Pitfall 2: Trusting `getSession()` instead of `getClaims()`/`getUser()` server-side
**What goes wrong:** A Server Component/Action treats a stale or locally-decoded session as valid without the Auth server actually re-validating it.
**Why it happens:** `getSession()` reads the JWT from the cookie without a round-trip revalidation; Supabase's own docs state it should not be trusted for authorization decisions on the server.
**How to avoid:** Use `getClaims()` (preferred in current Supabase guidance) or `getUser()` everywhere a Server Action/Component needs to gate access — never `getSession()` for this purpose.
**Warning signs:** Access "works" with an expired/tampered cookie in a quick manual test with curl/no-cookie request.

### Pitfall 3: Middleware/proxy-only gating (CVE-2025-29927)
**What goes wrong:** A crafted request header bypasses Next.js middleware's auth check entirely, reaching a Server Action/Route Handler that assumed the gate already ran.
**Why it happens:** The documented 2025 Next.js vulnerability class allowed middleware to be skipped under specific conditions.
**How to avoid:** D-02 mandates independent re-checks in every data-touching Server Action/Component (Pattern 2) plus RLS (Pattern 3) as a second, structural layer — never rely on the proxy/middleware check alone, regardless of whether the specific CVE is patched in the installed Next.js version.
**Warning signs:** A direct `curl` POST to a Server Action endpoint without a session cookie still returns data.

### Pitfall 4: API key naming mismatch (`anon` vs `publishable`)
**What goes wrong:** Code copy-pasted from an older tutorial references `NEXT_PUBLIC_SUPABASE_ANON_KEY`, but a newly-created Supabase project's dashboard may present the key as a "publishable key" (`sb_publishable_...`); using the wrong env var name breaks client init with a confusing error.
**Why it happens:** Supabase is mid-migration (through end of 2026) from legacy `anon`/`service_role` keys to new `publishable`/`secret` keys — both work during the transition, but naming conventions in docs/dashboards vary by when the project was created and which guide is followed.
**How to avoid:** Check the actual key type shown in the live Supabase project dashboard (Settings → API) at setup time, and name the env var to match what's actually in use (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for new-style keys). Do not assume `ANON_KEY` is still the current name without checking the project directly.
**Warning signs:** `createBrowserClient`/`createServerClient` throws on init, or auth silently fails with a 401 referencing an invalid API key.

### Pitfall 5: RLS denies by default — "nothing works" until a policy exists
**What goes wrong:** Tables/bucket created, RLS enabled (correctly), but no policy added yet — every query returns empty/403, looking like a connection bug.
**Why it happens:** This is RLS's correct, safe default (deny-all until a policy grants access) — not a bug, but it's a common point of confusion when wiring up the schema for the first time.
**How to avoid:** Immediately pair `enable row level security` with at least the `authenticated`-role policy from Pattern 3 in the same migration — never leave a table RLS-enabled with zero policies as a "finish later" step.
**Warning signs:** Supabase Studio's SQL editor returns rows (runs as privileged role) but the app's authenticated client gets nothing — classic symptom of "RLS enabled, no policy."

## Code Examples

### Login Server Action (AUTH-01, D-05 generic error)
```typescript
// app/login/actions.ts — pattern per supabase.com/docs/guides/auth/server-side/nextjs
'use server'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function login(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    // D-05: generic message, never reveal which field was wrong
    return { error: 'Email ou password incorretos.' }
  }

  redirect('/') // or the ?next= target per D-04
}
```

### Logout Server Action (AUTH-03)
```typescript
// app/auth/actions.ts
'use server'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| `@supabase/auth-helpers-nextjs` | `@supabase/ssr` | Deprecated per current Supabase guidance (exact date not pinned this pass) | Install `@supabase/ssr`, not the old helpers package — tutorials referencing `auth-helpers-nextjs` are stale |
| `middleware.ts` | `proxy.ts` | Next.js 16 (this repo's version, 16.5.1) | File must be renamed/created as `proxy.ts`; `middleware.ts` content/behavior is unchanged, only the filename and export convention per Next.js 16 docs |
| `getSession()` for server-side gating | `getClaims()` / `getUser()` | Current Supabase guidance (this research pass) | Any code checking `getSession()` server-side to allow/deny access needs to switch |
| `anon`/`service_role` keys | `publishable`/`secret` keys | Rolling migration through end of 2026; both forms valid now | New Supabase projects may show publishable/secret key names in the dashboard — match env var names to what's actually shown, don't assume |

**Deprecated/outdated:**
- `@supabase/auth-helpers-nextjs`: superseded by `@supabase/ssr`.
- Pre-16 `middleware.ts` Supabase tutorials: filename changed to `proxy.ts` on Next.js 16; underlying `@supabase/ssr` code pattern is the same.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `zod` version `^4.x` and its use for login-form validation | Standard Stack / Supporting | Low — carried forward from prior STACK.md research, not re-verified against npm this pass; worst case is pinning a slightly stale version, easily corrected at install time |
| A2 | All three packages (`@supabase/supabase-js`, `@supabase/ssr`, `zod`) tagged `[ASSUMED]` in the Package Legitimacy Audit | Package Legitimacy Audit | Low for `@supabase/*` (official vendor packages, cross-confirmed via npm registry + official docs in this session) — the `[ASSUMED]` tag here reflects slopcheck's unavailability, not genuine doubt about legitimacy. Planner should still add the `checkpoint:human-verify` gate per protocol, but can resolve it quickly given the strong corroboration already gathered. |
| A3 | Exact `requireSession()`/per-action re-check helper shape (Pattern 2 code example) | Architecture Patterns — Pattern 2 | Medium — Supabase states the *principle* but the exact helper was not found verbatim in the pages fetched this session; verify `getClaims()` return shape against the installed SDK version before finalizing, and write one integration test exercising "no cookie → rejected" per AUTH-04's acceptance criterion |
| A4 | `create-next-app@latest` at execution time will scaffold `proxy.ts` (not `middleware.ts`) given `next@16.5.1` | Common Pitfalls — Pitfall 1 | Medium — based on Supabase's docs stating the Next.js 16 rename, not independently confirmed by scaffolding a fresh project in this research session; executor should confirm the actual scaffolded filename during setup and adjust if `create-next-app`'s template hasn't caught up to the rename yet |

## Open Questions

1. **Exact shape of `getClaims()`'s return value and error cases** (RESOLVED)
   - **Resolution:** `01-02-PLAN.md` Task 1 — `read_first` directs the executor to check the installed SDK's `.d.ts` for `getClaims()` directly, with `getUser()` as the documented fallback inside the shared `requireSession()` helper.
   - What we know: Supabase's docs recommend `getClaims()` over `getSession()`/`getUser()` for server-side gating in some current templates, and describe it as validating via the JWKS/Auth server.
   - What's unclear: The precise TypeScript return shape (`data.claims` vs another field) and whether `getUser()` remains equally valid/simpler for this single-user POC's needs.
   - Recommendation: During implementation, read the installed `@supabase/supabase-js`/`@supabase/ssr` version's TypeScript types directly (editor autocomplete/`.d.ts`) rather than trusting any single tutorial's snippet — both `getClaims()` and `getUser()` are documented as valid for this purpose; pick one and use it consistently in the shared `requireSession()` helper.

2. **Will `create-next-app@latest` actually scaffold `proxy.ts` for Next 16.5.1 at build time?** (RESOLVED)
   - **Resolution:** `01-01-PLAN.md` Task 2 checks the installed `next` version before trusting the `proxy.ts` naming; `01-02-PLAN.md` Task 2 `read_first` points at the live Next.js docs for the file convention.
   - What we know: Supabase's own docs state Next.js 16 uses `proxy.ts`.
   - What's unclear: Whether the scaffolding tool itself has caught up, or whether the executor needs to manually create/rename the file.
   - Recommendation: Treat this as a first-task verification step — run the scaffold, check what file (if any) is generated, and create `proxy.ts` manually if needed.

3. **Should the Storage bucket already be created in Phase 1, or just configured/documented for Phase 2 to use?** (RESOLVED)
   - **Resolution:** Created in Phase 1 — `01-03-PLAN.md` adds migration `20261213120100_photos_bucket.sql` (private bucket + `authenticated`-only RLS policy).
   - What we know: The phase goal says storage should be "wired" (durable) even though upload UI lands in Phase 2; `01-CONTEXT.md` specifics confirm a real Supabase Storage bucket, not a placeholder.
   - What's unclear: Whether Phase 1's definition of done includes actually creating the bucket + RLS policy via migration, or just documenting the plan for Phase 2 to execute.
   - Recommendation: Planner should create the bucket + RLS policy in Phase 1 (cheap, declarative, and matches "durable... underneath" framing in the phase description) even though no UI uses it yet — this avoids a Phase 2 task silently depending on undocumented manual dashboard setup.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js dev/build | ✓ | v24.19.0 | — |
| npm | Package install | ✓ | 11.17.0 | — |
| git | Version control | ✓ | 2.56.0 | — |
| Supabase CLI | Local dev DB, migrations, type generation | ✗ | — | Use `npx supabase <cmd>` instead of a global install; or manage schema directly via the Supabase dashboard SQL editor and capture it into a migration file afterward (`supabase db pull`) once the CLI is installed |
| Supabase project (hosted) | Auth/DB/Storage backend itself | Unknown — not verifiable from this machine | — | Planner must confirm a Supabase project exists/has been created for this app before Phase 1 execution starts; this is a one-time manual dashboard step (create project, create the fixed user, grab API keys) that no research tool can do on the user's behalf |

**Missing dependencies with no fallback:**
- None — Supabase CLI has a viable `npx` fallback; actual Supabase project creation is a manual one-time step, not a missing *tool*.

**Missing dependencies with fallback:**
- Supabase CLI: use `npx supabase` rather than a global install.

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|----------------|---------|-------------------|
| V2 Authentication | yes | Supabase Auth `signInWithPassword()` — hosted credential verification, no custom hashing |
| V3 Session Management | yes | `@supabase/ssr` cookie-based session (`sb-<ref>-auth-token`), refresh via `proxy.ts` + `getClaims()`/`getUser()` |
| V4 Access Control | yes | Per-action re-check (Pattern 2) + Postgres RLS (Pattern 3) — defense in depth per D-02/AUTH-04 |
| V5 Input Validation | yes | `zod` schema for login form fields, re-validated server-side inside the Server Action |
| V6 Cryptography | yes | Delegated entirely to Supabase Auth (JWT signing, password hashing) — no custom crypto in this phase |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|----------------------|
| Middleware/proxy bypass (CVE-2025-29927-class) | Elevation of Privilege | Independent per-action session re-check (Pattern 2); never gate solely in `proxy.ts` |
| Stale/unrevalidated session trusted server-side | Spoofing | Use `getClaims()`/`getUser()`, never `getSession()`, for authorization decisions |
| RLS misconfiguration (enabled but no policy, or policy too permissive) | Information Disclosure / Tampering | Pair `enable row level security` with an explicit `authenticated`-only policy in the same migration (Pitfall 5); never leave a table/bucket with RLS enabled and zero policies, and never make the photos bucket public |
| Public Storage bucket with guessable paths | Information Disclosure | Keep the photos bucket private; rely on RLS + the authenticated client, not public URLs |
| Login error message revealing which credential was wrong | Information Disclosure (minor) | D-05: single generic error message for any login failure |

## Sources

### Primary (HIGH confidence)
- [Supabase: Setting up Server-Side Auth for Next.js](https://supabase.co/docs/guides/auth/server-side/nextjs) — install steps, env var names, `proxy.ts`/`middleware.ts` naming by Next.js version, `getClaims()` vs `getSession()` guidance
- [Supabase: Storage Access Control](https://supabase.com/docs/guides/storage/security/access-control) — RLS policy structure for `storage.objects`, public vs private bucket behavior, signed URLs
- [Supabase: Migrating to publishable and secret API keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys.md) — key naming migration timeline and mapping
- [Supabase: Local development workflow / Database migrations](https://supabase.com/docs/guides/local-development/cli-workflows) — `supabase db pull`/`db diff`/`db push` loop
- npm registry direct queries (`npm view @supabase/supabase-js version`, `npm view @supabase/ssr version`, `npm view next version`) — exact current versions, 2026-12-13

### Secondary (MEDIUM confidence)
- `01-CONTEXT.md`, `PROJECT.md`, `CLAUDE.md` — locked project decisions overriding the original Neon/Drizzle/iron-session research (internal project docs, not external, but treated as authoritative per the user/discuss-phase process)
- Prior `.planning/research/ARCHITECTURE.md` and `.planning/research/PITFALLS.md` — framework-level Vercel/Next.js limits and Phase-2-relevant pitfalls (EXIF, HEIC, datetime-local) still valid; their DB/auth/storage package choices are superseded

### Tertiary (LOW confidence)
- WebSearch aggregation of community Supabase+Next.js guides (DEV Community, Auth0 blog, various tutorials) — used only to triangulate that `getClaims()`/`getUser()` and per-action re-checks are the converging community pattern; the exact `requireSession()` helper shape (Pattern 2) is this research's own synthesis, not a verbatim vendor snippet — flagged as A3 in the Assumptions Log

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — `@supabase/supabase-js`/`@supabase/ssr` versions and install steps confirmed via both npm registry and official Supabase docs
- Architecture: MEDIUM-HIGH — client-split pattern and RLS structure are official-docs-confirmed; the exact per-action `requireSession()` helper code is this research's inferred synthesis (A3), not a copy-pasted vendor example
- Pitfalls: HIGH for CVE-2025-29927/middleware bypass and RLS deny-by-default (both independently corroborated); MEDIUM for the `proxy.ts` vs `middleware.ts` Next.js 16 rename (single-source, Supabase's own docs, not independently re-confirmed by scaffolding a fresh project)

**Research date:** 2026-12-13
**Valid until:** 2026-12-27 (14 days) — Supabase's API-key migration and `@supabase/ssr`'s pre-1.0 status make this a fast-moving area; re-verify package versions and the `getClaims()` pattern if planning is delayed past this window

---
*Phase: 1-Login & Foundation*
*Researched: 2026-12-13*
