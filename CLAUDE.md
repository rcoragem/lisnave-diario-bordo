<!-- GSD:project-start source:PROJECT.md -->
## Project

**Diário de Bordo (Lisnave)**

POC para registar tarefas realizadas. O utilizador adiciona tarefas (título, tipo, fotos, descrição, data/hora) através de um formulário, e vê-las numa lista ou num calendário (cada tarefa colorida pelo seu tipo). Uso pessoal, atrás de login.

**Core Value:** Registar uma tarefa realizada (com fotos) em segundos, e conseguir vê-la depois tanto numa lista como num calendário.

### Constraints

- **Escopo**: É um POC — manter simples, as três peças (lista, formulário, calendário) são o suficiente para validar a ideia.
- **Auth**: Login único, email fixo rodrigo.coragem9@gmail.com — sem necessidade de multi-conta.
- **Stack**: Vercel (hosting) + Supabase (DB, auth, storage de fotos) — substitui a recomendação inicial de research (Neon/Drizzle/iron-session/Vercel Blob). A confirmar em detalhe na fase de planeamento/stack.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Technologies
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 16.5.x (App Router) | Full-stack framework: routing, Server Components, Server Actions, API routes | Vercel's own framework, zero-config deploy on Vercel, Server Actions let the form/list/calendar hit the DB without hand-rolled API layer. Confirmed current stable via npm (`npm view next version` → 16.5.1) and nextjs.org/16. Next 16 is Active LTS per the Next.js support-policy page. |
| React | 19.x | UI runtime | Ships bundled with Next.js 16; Server Components + `useActionState`/`useFormStatus` are the standard pattern for form submission + pending states, which fits the "add task" form well. |
| TypeScript | 5.x | Type safety | Default in `create-next-app`; catches shape mismatches between form, DB schema, and calendar event mapping early — valuable since this app has several hand-rolled data shapes (task, type, color). |
| Vercel (Hosting) | — | Deploy target | Already decided per project context. Next.js + Vercel is the zero-friction pairing: git push → deploy, previews per branch, built-in image optimization, Blob/Postgres available as first-party integrations. |
### Database & ORM
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Neon Postgres (via Vercel Marketplace) | — | Primary datastore for tasks + types | **Vercel Postgres is retired** — Vercel migrated all Vercel Postgres databases to Neon by Q1 2025 and the product page now points new projects to the Neon integration on the Vercel Marketplace. Neon is therefore the current Vercel-native Postgres, with a generous free tier (fits a POC), branching for preview deploys, and scale-to-zero (irrelevant at single-user scale but free). Confidence: HIGH — confirmed via Vercel's own docs/changelog language ("Neon now available on Vercel Marketplace", `vercel.com/docs/storage/vercel-postgres` deprecation notice). |
| `@neondatabase/serverless` | ^1.2.2 | Postgres driver over HTTP/WebSockets | Required because Vercel's serverless/edge functions can't always hold a raw TCP connection open; the Neon serverless driver speaks Postgres over HTTP, which is what Neon's own Next.js guide and the Vercel+Neon template both use. |
| Drizzle ORM | ^0.45.x (+ `drizzle-kit` dev dep) | Schema definition, queries, migrations | Lightest-weight TypeScript ORM that pairs natively with `@neondatabase/serverless` (`drizzle-orm/neon-http`) with no driver adapters or extra config, unlike Prisma which needs a driver-adapter shim for edge/serverless Postgres. For 2 tables (tasks, types) Drizzle's SQL-like schema is easy to reason about and keeps the install small — appropriate for a POC. Confidence: MEDIUM-HIGH — multiple current (2026) community and Neon-authored guides converge on this pairing as the default for "Next.js + Neon + Vercel"; no independent benchmark found, so treat the performance claims as directional, not proven. |
### Auth (single fixed user)
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Custom credential check + `iron-session` | iron-session ^9.1.1 | Login form → compare against env-var credentials → encrypted session cookie | There is exactly one user with one fixed email/password — a full auth library (Auth.js/NextAuth, Better Auth) is solving a multi-user problem this app doesn't have. **Auth.js v5 is still tagged beta after years** (`next-auth@5.0.0-beta.32` on npm as of this research) and, per Auth.js's own current guidance, the project is now maintained by the Better Auth team in security-patch-only mode — not a confidence-inspiring base for a new 2026 project. Lucia (the other lightweight option) was fully deprecated in 2025 and now exists only as a "learn to roll your own" guide. `iron-session` is stable (non-beta, v9), explicitly supports the App Router (`getIronSession(await cookies(), ...)` in Server Actions/Route Handlers/Server Components), and gives you just what's needed: an encrypted, signed cookie holding `{ loggedIn: true }`. Confidence: MEDIUM — pattern (env-var credential comparison in a Server Action, `iron-session` for the cookie) is corroborated by community guides, not an official "do this for single-user apps" doc (because that use case is niche by nature). |
| `bcryptjs` | latest | Hash the fixed password at rest | Even a single fixed password should not sit in `.env` as plaintext if avoidable — store a bcrypt hash in the env var and compare with `bcrypt.compare()` in the login Server Action. Low effort, meaningfully better than plaintext. |
| — | — | — | **Security note carried into architecture, not just auth choice:** CVE-2025-29927 showed Next.js middleware-only auth gates are bypassable. Do not rely solely on `middleware.ts` to protect routes — re-check the session inside Server Components/Server Actions/Route Handlers that touch data, with middleware only as a fast-path redirect for UX. |
### Photo Upload & Compression
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Vercel Blob (`@vercel/blob`) | ^2.9.0 | Object storage for uploaded photos | Vercel-native, zero extra account/integration setup beyond enabling the Blob store in the Vercel dashboard. Vercel's official pattern for this size of app is either a Server Action calling `put()` directly (simplest, fine for photos well under the 4.5MB Server Action body limit once client-compressed) or client-upload tokens for larger files. For a POC with compressed photos, the simpler Server Action `put()` pattern is sufficient — no need for the client-upload-token flow. Confidence: HIGH — Vercel's own docs (`vercel.com/docs/storage/vercel-blob/server-upload`) describe exactly this pattern. |
| `browser-image-compression` | ^2.0.2 | Client-side compression **before** upload | Runs in the browser (via Web Worker) to shrink the photo before it ever leaves the device — reduces upload time and Blob storage cost, and keeps the Server Action payload under Next.js's default body-size limit. This directly satisfies the "compression before upload" requirement. Confidence: MEDIUM — well-established npm package (actively maintained, "donaldcwl/browser-image-compression"), not First-party, but the de facto standard choice found across current tutorials. |
| `next/image` (built-in) | bundled with Next.js | "Compression after upload" / serving optimized sizes | Vercel's built-in Image Optimization API (sharp-based, runs on Vercel's infra automatically) resizes/re-compresses images on the fly whenever they're rendered via `next/image` in the list and calendar views. This satisfies "compression after upload" without adding a server-side `sharp` processing step yourself — register the Blob public hostname in `next.config.js` → `images.remotePatterns` and let Next.js do the rest. Avoids running your own image-processing pipeline for a POC. |
### Calendar UI
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `react-big-calendar` | ^1.20.0 | Month/week/day calendar view, color-coded events | Free, open-source, React-only (no jQuery legacy baggage), and scoped to exactly this app's need: "show entries on their date, colored by type" with a month view as the primary mode. FullCalendar is the more feature-rich/enterprise option (recurring events, resource scheduling, drag-and-drop) but gates some plugins behind a commercial license and is heavier than this POC needs. `react-big-calendar` supports a `date-fns` localizer and per-event `eventPropGetter`/custom `components` for applying the type's color — directly maps to the "colored by type" requirement. Confidence: MEDIUM — converging opinion across multiple 2025/2026 comparison articles (Bryntum, LogRocket, npm-compare), not a single canonical source; no official "Vercel/Next.js recommends X calendar" doc exists since this is a generic React library choice, not Next-specific. |
| `date-fns` | ^4.4.0 | Date localization/formatting for the calendar + form | Pairs directly with `react-big-calendar`'s `dateFnsLocalizer`, and is the lighter, tree-shakeable alternative to `moment` (which `react-big-calendar` also supports but which is in maintenance-only mode upstream). Also useful for formatting dates in the list view. |
### Supporting Libraries
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `react-hook-form` | ^7.93.x | Form state for the "add task" form | Standard pairing with Server Actions in 2025/2026 Next.js apps; handles the title/type/description/date-hour/file inputs without re-render thrash, and integrates with `useActionState` for server-side validation errors. |
| `@hookform/resolvers` + `zod` | ^7.0.x / ^4.6.x | Schema validation for the task form and the type/color form | Define one Zod schema per form, reuse it for both client-side validation (via the resolver) and server-side re-validation inside the Server Action — the latter is required regardless of client validation, since client checks are not security. |
| Tailwind CSS | ^4.3.x | Styling | Ships as the default styling option in `create-next-app`; v4's CSS-based config (no `tailwind.config.js` needed) is simpler to set up for a POC than earlier versions. |
| `shadcn/ui` (CLI, not an npm dependency) | current | Pre-built accessible form/list/dialog components | Optional but recommended: gives you Input, Select, Dialog (for "create/edit type"), and Calendar-adjacent primitives built on Tailwind + Radix without pulling in a full component library dependency — you copy the component source into your repo, so there's no version-lock risk. Skip if you'd rather hand-roll the handful of UI pieces this POC needs. |
| Native `<input type="color">` | — | Color picker for type management | No library needed — every modern browser ships a native color picker. A dedicated color-picker npm package is unjustified complexity for "assign a color to a type" in a POC. |
| Native `<input type="datetime-local">` | — | Date/hour field, pre-filled to "now," editable | Satisfies the requirement without a date-picker library; pre-fill the default value with the current date/time formatted via `date-fns` on the server or client, let the user edit it directly. |
## Installation
# Scaffold (App Router, TypeScript, Tailwind, ESLint — accept npx create-next-app@latest prompts)
# Core: DB
# Core: Auth
# Core: Storage + image compression
# Core: Calendar
# Forms + validation
# Optional: shadcn/ui components (CLI, adds source files, not a runtime dependency)
## Alternatives Considered
| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|--------------------------|
| `iron-session` + env-var credential check | Auth.js (NextAuth) v5 | If this app ever grows beyond one fixed user (e.g., multiple named users, OAuth login) — Auth.js's provider ecosystem becomes worth the extra weight once there's real multi-user/session-management complexity to offload. Not justified while it's still beta and this app has exactly one user. |
| `iron-session` + env-var credential check | Better Auth | Same trigger as above (multi-user growth) — Better Auth is the actively-developed successor project Auth.js itself now points to, so it's the better pick *if* a fuller auth library becomes necessary later. |
| Drizzle ORM | Prisma (with Postgres driver adapter) or Prisma Postgres | If the team prefers Prisma's migration UX/Prisma Studio, or wants a single-vendor bill (Prisma Postgres + Prisma Compute). Needs a driver adapter to work well on Vercel's serverless/edge runtime with Neon, which is an extra moving part Drizzle avoids. |
| `react-big-calendar` | FullCalendar (`@fullcalendar/react`) | If later phases need drag-and-drop rescheduling, recurring events, resource/timeline views, or multi-calendar sync — FullCalendar's plugin ecosystem covers that, at the cost of a commercial license for premium plugins and a heavier API surface than this POC needs. |
| Client-side `put()` from a Server Action | Vercel Blob client-upload tokens | If photos routinely exceed a few MB even after compression, or exceed the Server Action body-size limit — client uploads go straight from the browser to Blob storage, bypassing the function entirely. |
| Neon via Vercel Marketplace | Supabase Postgres, Vercel's own Postgres | Supabase if you also want its auth/storage/realtime features bundled (overkill for this app's single-user, 2-table scope). Vercel's own Postgres product is retired — do not start a new project on it. |
## What NOT to Use
| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Vercel Postgres (`@vercel/postgres`) for a new project | Product retired; Vercel migrated all databases to Neon by Q1 2025 and the SDK is no longer actively maintained going forward. | Neon via the Vercel Marketplace integration + `@neondatabase/serverless`. |
| Auth.js / NextAuth v5 for this app | Still shipping as `beta.32` years into development; the Auth.js project itself is now in security-patch-only maintenance mode under the Better Auth team, and it's built to solve multi-provider/multi-user problems this single-fixed-user app doesn't have. | `iron-session` + a Server Action that checks credentials against env vars. |
| Lucia Auth | Fully deprecated as of 2025; the package is no longer maintained and now exists only as a reference implementation/guide. | `iron-session` (lightweight, maintained) or Better Auth (if full auth library is ever truly needed). |
| Relying on `middleware.ts` as the only auth gate | CVE-2025-29927 demonstrated Next.js middleware-only authorization is bypassable. | Check the session inside every Server Component/Server Action/Route Handler that reads or writes task data; use middleware only for a fast UX redirect, never as the sole guard. |
| Server-side `sharp` preprocessing pipeline for "after upload" compression | Adds a dependency and processing step that Vercel's built-in Image Optimization (used automatically by `next/image`) already provides for free when images are rendered. | `next/image` with the Blob store's hostname added to `images.remotePatterns`. |
| A dedicated color-picker npm package (e.g. `react-color`) | Unjustified complexity for a POC — assigning a color to a "type" is a one-field form. | Native `<input type="color">`. |
| Heavy date-picker libraries (e.g. `react-datepicker`, MUI X Date Pickers) for the entry's date/hour field | Pulls in extra bundle weight and a config surface for a field that's just "prefilled to now, editable." | Native `<input type="datetime-local">`. |
## Stack Patterns by Variant
- Swap `iron-session` + env-var check for Better Auth (or Auth.js once it exits beta/maintenance uncertainty).
- Add a `users` table; the existing `tasks`/`types` tables just need a `userId` foreign key added.
- Switch from Server Action `put()` calls to Vercel Blob's client-upload-token flow so large files go straight from browser to Blob storage without passing through a serverless function.
- Migrate from `react-big-calendar` to `@fullcalendar/react`; the event-color-by-type mapping logic carries over conceptually (both support per-event style/color callbacks).
## Version Compatibility
| Package A | Compatible With | Notes |
|-----------|------------------|-------|
| `next@16.5.x` | `react@19.x` | Bundled together by `create-next-app`; do not manually pin an older React major. |
| `drizzle-orm@0.45.x` | `@neondatabase/serverless@1.2.x` via `drizzle-orm/neon-http` | Use the `neon-http` driver import, not `node-postgres`, since Vercel's function runtime (and especially edge runtime) can't reliably hold raw TCP connections open the way a long-lived server could. |
| `iron-session@9.x` | Next.js App Router (`next@13.4+`) | v8+ of `iron-session` is the App-Router-compatible line; do not use the deprecated `next-iron-session` package, which targets the old Pages Router. |
| `react-big-calendar@1.20.x` | `date-fns@4.x` via `dateFnsLocalizer` | Confirm the exact `date-fns` sub-functions the installed `react-big-calendar` version imports for its localizer match your `date-fns` major (both are current majors as of this research, no known mismatch). |
| `zod@4.x` | `@hookform/resolvers@7.x` | Current resolver major supports current Zod major; if pinning an older `react-hook-form` (6.x), check the matching resolver major, as the two are released somewhat independently. |
## Sources
- `npm view next version` / `npm view next-auth versions` / `npm view drizzle-orm version` / `npm view @neondatabase/serverless version` / `npm view @vercel/blob version` / `npm view browser-image-compression version` / `npm view react-big-calendar version` / `npm view @fullcalendar/react version` / `npm view tailwindcss version` / `npm view zod version` / `npm view date-fns version` / `npm view iron-session version` / `npm view react-hook-form version` / `npm view @hookform/resolvers version` — direct npm registry queries, HIGH confidence for exact current versions (2026-12-13).
- Next.js support policy (`nextjs.org/support-policy`) and `nextjs.org/16` — confirms Next 16 as current Active LTS line. HIGH confidence.
- Vercel docs: `vercel.com/docs/storage/vercel-postgres` (deprecation notice), `vercel.com/docs/storage/vercel-postgres/neon-integration`, Neon's `Vercel Postgres Transition Guide` (neon.com/docs/guides/vercel-postgres-transition-guide) — confirms Vercel Postgres retirement and Neon as the replacement. HIGH confidence.
- Vercel docs: `vercel.com/docs/storage/vercel-blob/server-upload`, Vercel Blob Next.js starter template — confirms the Server Action `put()` pattern for uploads. HIGH confidence.
- Auth.js official docs (`authjs.dev`) banner noting Better Auth team maintenance takeover; community sourcing on `next-auth` beta tag persisting (npm registry: `5.0.0-beta.32`) — MEDIUM confidence (official banner + direct version check, but no single canonical "Auth.js is not recommended for new single-user projects" statement).
- Lucia Auth GitHub repo and deprecation announcement threads (github.com/lucia-auth/lucia, multiple corroborating 2024-2025 community posts) — MEDIUM-HIGH confidence on deprecation status.
- `iron-session` README/npm page (npmjs.com/package/iron-session) — confirms App Router support via `getIronSession(await cookies(), ...)`. MEDIUM confidence (README-level, not deeply cross-verified against a second official source).
- CVE-2025-29927 (Next.js middleware auth bypass) — referenced via multiple 2025 community/security write-ups; treat the vulnerability's existence as well-corroborated, not independently verified against the original CVE record in this research pass. MEDIUM confidence.
- Comparison articles on `react-big-calendar` vs `@fullcalendar/react` (Bryntum, LogRocket, npm-compare.com) — converging but non-canonical opinions; MEDIUM confidence, appropriate given this is an ecosystem/popularity judgment rather than a factual claim.
- Neon/Drizzle guides (neon.com/guides/drizzle-local-vercel, orm.drizzle.team/learn/tutorials/drizzle-nextjs-neon) — confirms the Drizzle + `@neondatabase/serverless` + Vercel pairing as current standard practice. MEDIUM-HIGH confidence (vendor-authored but consistent across Neon's own docs and community tutorials).
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
