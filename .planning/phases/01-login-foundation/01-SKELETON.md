# Walking Skeleton — Diário de Bordo (Lisnave)

**Phase:** 1
**Generated:** 2026-12-13

## Capability Proven End-to-End

The fixed user (rodrigo.coragem9@gmail.com) logs in on the deployed Vercel app, stays logged in across reloads, and sees and adds a `type` stored in Supabase Postgres through a session-guarded Server Action. The user can log out, and any cookie-less or proxy-bypassing request is rejected server-side.

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Framework | Next.js 16 (App Router, `src/` dir, TypeScript, Tailwind v4), React 19 | Vercel-native; Server Components + Server Actions remove the need for a hand-rolled API layer |
| Request gate file | `src/proxy.ts` (Next 16 name; NOT `middleware.ts`) delegating to `src/lib/supabase/proxy.ts` `updateSession()` | Refreshes the Supabase auth cookie on every request and gives a UX fast-path redirect to `/login?next=`. It is **not** the security gate |
| Auth | Supabase Auth email+password, one real user, **public sign-ups disabled** (D-01, D-03 default refresh) | Reuses the platform that already holds DB + storage; no custom crypto/session |
| Session check (security gate) | `requireSession()` in `src/lib/supabase/require-session.ts` using `getClaims()` (never `getSession()`), called as the FIRST statement of every Server Action and in every `(protected)` page/layout | D-02 / AUTH-04 / CVE-2025-29927: the proxy can be bypassed. Enforced by `npm run check:auth-guard` |
| Supabase clients | Three files: `lib/supabase/server.ts` (Server Components/Actions), `lib/supabase/client.ts` (Client Components, e.g. Phase 2 uploads), `lib/supabase/proxy.ts` (proxy). All typed with the generated `Database` | Each context has a different cookie API (vendor-required split) |
| Data layer | Supabase Postgres via `@supabase/supabase-js` (PostgREST), no ORM. Schema is managed as SQL migrations in `supabase/migrations/`, applied with `npx supabase db push`; types are generated into `src/lib/supabase/database.types.ts` | 2-table POC; one migration system only |
| Authorization in DB | RLS enabled on every table, with an `authenticated`-only `for all` policy in the SAME migration, and `revoke all ... from anon` | Single user, so no per-row `user_id` scoping is needed. RLS is the structural backstop under `requireSession()` |
| Data model | `types(id, name, color #RRGGBB, created_at)`, unique `lower(name)`; `tasks(id, title, type_id → types on delete restrict, description, occurred_at, photo_paths text[], created_at, updated_at)` | Phase 2/3 build on these names. Change them only through a new migration |
| Photo storage | Private Supabase Storage bucket `photos` (10 MB, jpeg/png/webp), `authenticated`-only policies on `storage.objects`. Paths are stored in `tasks.photo_paths` | Never public; Phase 2/3 render through signed URLs or the authenticated client |
| Mutations pattern | Server Action in `src/app/(protected)/*-actions.ts` with signature `(prevState, formData) => Promise<State>` consumed via `useActionState`; zod 4 validation; fixed pt-PT error strings (never DB messages); `revalidatePath` after writes | Established by `login` and `createType`; Phases 2-3 copy it |
| Return-to | `?next=` query param, sanitised by `safeNextPath()` (`src/lib/safe-next.ts`) | D-04 + open-redirect guard |
| UI system | shadcn (new-york, slate, CSS vars), Inter, pt-PT copy, 44px (`h-11`) min touch targets, blue-600 accent reserved for the primary CTA and focus rings | 01-UI-SPEC.md contract; later UI-SPECs inherit it |
| Testing | Playwright e2e (`e2e/`, chromium, workers 1) against the real Supabase project, with no mocks; `PLAYWRIGHT_BASE_URL` targets a deployed URL; test rows are prefixed `e2e-` and cleaned up | Proves the whole stack, including RLS and proxy-bypass replay |
| Deployment target | Vercel production (`npx vercel deploy --prod`); only the `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` env vars are on Vercel | Locked hosting target; secrets (access token, DB password, E2E password) stay in local `.env.local` |
| Directory layout | `src/app/login/*` (public), `src/app/auth/actions.ts` (logout), `src/app/(protected)/*` (everything behind login; `/` = landing, which becomes the list view in Phase 3), `src/lib/supabase/*`, `src/components/ui/*` (shadcn), `supabase/migrations/*`, `e2e/*`, `scripts/*` | Route group makes "protected" explicit and greppable by the auth-guard script |

## Stack Touched in Phase 1

- [ ] Project scaffold (Next 16, Tailwind, ESLint, shadcn, Playwright): plan 01-01
- [ ] Routing: `/login` (public), `/` (protected), proxy redirect with `?next=`: plans 01-02
- [ ] Database: real read (`types` select on `/`) AND real write (`createType` insert): plan 01-03
- [ ] UI: login form and add-type form wired to Server Actions: plans 01-02, 01-03
- [ ] Deployment: Vercel production URL with the full e2e suite run remotely: plan 01-04

## Out of Scope (Deferred to Later Slices)

- Seeded default types (TYPE-01), editing types (TYPE-03), and types inside the entry form: Phase 2
- Entry create/edit/delete, photo upload and browser compression (ENTRY-01..05): Phase 2 (the `photos` bucket and `tasks` table already exist)
- List view, calendar, detail view, type filter (LIST-01, CAL-01/02, DETAIL-01, FILTER-01): Phase 3
- Password reset, magic link, OAuth, multi-user, custom rate limiting (D-05), deleting types: out of scope for v1
- Dark mode, branding pass

## Subsequent Slice Plan

Each later phase adds one vertical slice on top of this skeleton without altering its architectural decisions:

- Phase 2: Record a Task. Seed and edit types, then create/edit/delete entries with compressed photos uploaded to the `photos` bucket, using the Server Action + `requireSession()` pattern above
- Phase 3: Review Tasks. `/` becomes the reverse-chronological list; add a calendar view, entry detail with signed photo URLs, and a type filter, all from the same `tasks` query
