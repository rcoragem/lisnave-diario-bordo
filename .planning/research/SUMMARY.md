# Project Research Summary

**Project:** Diario de Bordo (Lisnave)
**Domain:** Single-user task-log web app (form entry + list view + calendar view, color-coded by user-managed type, with photo uploads, behind fixed-credential login)
**Researched:** 2026-12-13
**Confidence:** MEDIUM-HIGH

## Executive Summary

This is a single-user POC built to validate one habit: logging a completed task with a photo in seconds, then reviewing it as either a list or a calendar. The category this falls into -- personal work-log / journal apps -- has a well-established feature shape (add-entry form, reverse-chronological list, color-coded calendar, user-managed categories), so the expected feature set is clear even though no formal UX standard exists for it; research here leaned on App Store listings for corroboration (MEDIUM confidence). The recommended approach is a standard modern Next.js 16 (App Router) + Vercel stack: Neon Postgres via Drizzle for the two core tables (`entries`, `types`), Vercel Blob for photos, `iron-session` + env-var credential check for the single fixed login (deliberately skipping a full auth library, which would solve a multi-user problem this app doesn't have), and either `react-big-calendar` or a hand-rolled month grid for the calendar view.

The single biggest technical risk is photo upload on Vercel's serverless platform: Vercel Functions cap request bodies at 4.5MB, and routing photo bytes through a Server Action risks a 413 error that only appears in production, not local dev. PITFALLS research (HIGH confidence, official Vercel docs) recommends the direct client-to-Blob upload flow (`@vercel/blob/client` + `handleUpload` token route) as the robust fix -- this is a stronger recommendation than STACK.md's suggestion that server-side `put()` is "sufficient" after client compression; the roadmap should default to the client-upload-token pattern to avoid retrofitting later. Secondary risks cluster around real-world phone photos: EXIF orientation flips, HEIC decode failures on iPhone, and timezone drift from `<input type="datetime-local">` -- all are easy to miss in generic testing and need explicit test cases with real phone photos.

The architecture itself is low-risk and well-documented: Server Actions as the sole data-mutation boundary (no separate REST layer), one `listEntries()` query feeding both list and calendar renderers (never fork into two queries), `types` as a real CRUD-managed table (never a hardcoded enum, which is explicitly out of scope), and photos stored as Blob URLs on the entry row (never as DB binaries or ephemeral local/`/tmp` files, which vanish on Vercel). Auth must be enforced server-side on every data route/action, not just hidden in the UI, since CVE-2025-29927 showed Next.js middleware-only gating is bypassable.

## Key Findings

### Recommended Stack

See [STACK.md](./STACK.md) for full detail. Core choice: Next.js 16 (App Router) + React 19 + TypeScript on Vercel, Neon Postgres (Vercel's own Postgres product is retired) via Drizzle ORM, `iron-session` + bcrypt-hashed env-var credentials for the single fixed login (not Auth.js -- still beta years in, now maintenance-only -- and not Lucia, fully deprecated), Vercel Blob + `browser-image-compression` for photos, and `react-big-calendar` + `date-fns` for the calendar view.

**Core technologies:**
- Next.js 16 (App Router) + React 19 -- full-stack framework, zero-config Vercel deploy, Server Actions replace a hand-rolled API layer
- Neon Postgres + Drizzle ORM -- current Vercel-native Postgres (successor to the retired Vercel Postgres product), lightweight ORM pairing natively with Neon's serverless HTTP driver
- `iron-session` + bcrypt -- stable, App-Router-compatible session cookie for the one fixed user; avoids an auth library sized for a multi-user problem this app doesn't have
- Vercel Blob (`@vercel/blob`) + `browser-image-compression` -- object storage for photos with client-side compression before upload
- `react-big-calendar` + `date-fns` -- scoped, free calendar library matching "entries on their date, colored by type"; FullCalendar is the fallback if richer interaction (drag/drop, recurrence) is ever needed

### Expected Features

See [FEATURES.md](./FEATURES.md) for full detail. The feature set is standard for the work-log/journal category; confidence is MEDIUM since no formal UX guideline source exists, only competitor-pattern inference cross-checked against PROJECT.md.

**Must have (table stakes):**
- Login gate (fixed credential)
- Types CRUD with color (seeded defaults, user-editable -- explicitly requested, not hardcoded)
- Add-entry form: title, type, date/time (prefilled, editable), description, photo upload with compression
- List view, reverse-chronological, color-coded by type
- Calendar view (month), entries on their date, color-coded by type
- Entry detail view (open from list/calendar to see full description/photos)

**Should have (competitive, not blocking POC):**
- Fast single-tap "log it now" flow -- only title + type required, everything else optional/defaulted
- Type color shown consistently everywhere (list, calendar, detail)
- Filter list/calendar by type (good v1.x candidate)

**Defer (v2+):**
- Edit/delete entry -- flagged as a likely gap: not in PROJECT.md's Active requirements but needed for a usable log; FEATURES.md recommends addressing explicitly rather than discovering it mid-build
- Reporting/analytics, export (CSV/PDF), separate tagging system, multi-user, OAuth, offline/PWA, native app -- all explicitly anti-features for this POC's scope

### Architecture Approach

See [ARCHITECTURE.md](./ARCHITECTURE.md) for full detail. Standard Next.js App Router + Vercel architecture: a `(protected)` route group behind `middleware.ts` for the auth boundary, Server Actions in `actions/*.ts` as the only data-mutation boundary (no separate REST API), and a single `listEntries()` query feeding both list and calendar views so they can never drift apart.

**Major components:**
1. Auth -- fixed-credential check + signed session cookie, enforced server-side in every Server Action (not just middleware, per CVE-2025-29927)
2. Entries + Types data model -- two Postgres tables (`entries`, `types`), `entries.typeId` as FK, color always resolved live from `types` (never denormalized) so editing a type's color repaints all its past entries
3. Photo pipeline -- client-side compression, then upload (direct-to-Blob recommended, see Pitfalls), store only the resulting URL string on the entry row
4. List/Calendar views -- two renderers, one shared query, both scoped by requireSession()

### Critical Pitfalls

See [PITFALLS.md](./PITFALLS.md) for full detail (7 pitfalls documented; top 5 below).

1. **Photo upload through a Server Action hits Vercel's 4.5MB body-size wall** -- fails only in production, not local dev. Avoid by using direct client-to-Blob upload (`@vercel/blob/client` + `handleUpload` token route), not a server-side `put()` call fed by the request body.
2. **Ephemeral filesystem / in-memory storage loses data between invocations** -- never use `/tmp`, a local `uploads/` folder, or a JSON file as "the database"; use real durable storage (Postgres + Blob) from day one.
3. **EXIF orientation lost during client-side compression** -- canvas-based compression can silently rotate portrait phone photos sideways with no way to recover the original orientation. Must explicitly test with real portrait phone photos, not desktop test images.
4. **HEIC photos from iPhone fail to decode in-browser** -- Chromium/Firefox can't decode HEIC via `<img>`/canvas. Needs an explicit decision: convert via WASM (`heic2any`) or reject with a clear message.
5. **`datetime-local` timezone drift** -- the input has no timezone concept; naive `new Date(value)` parsing shifts stored timestamps depending on whether it runs client- or server-side. Needs one shared, explicit parse/format utility used everywhere (form, list, calendar).

A sixth worth carrying forward: weak single-password auth (plaintext comparison, no rate limiting, client-only route hiding) is a real risk even for a "just for me" app, since the Vercel URL is still publicly reachable.

## Implications for Roadmap

Based on combined research, suggested phase structure:

### Phase 1: Foundation -- Auth, Data Model, Storage Wiring
**Rationale:** Everything else sits behind auth and on top of the data model; PITFALLS.md explicitly flags the upload mechanism (direct-to-Blob vs. through-function) and durable storage choice as foundational decisions that are expensive to retrofit later.
**Delivers:** Project scaffold (Next.js 16 + Vercel), Neon Postgres + Drizzle schema (`entries`, `types` tables), `iron-session` login against bcrypt-hashed env-var credentials enforced server-side (not just middleware), Vercel Blob wired for direct client-to-Blob upload (token route), seeded default types.
**Addresses:** Login gate (FEATURES.md table stakes); Types table existing before the form needs it (FEATURES.md dependency note).
**Avoids:** Pitfall 1 (body-size wall), Pitfall 2 (ephemeral storage), Pitfall 7 (weak auth).

### Phase 2: Core Loop -- Add Entry Form + Types Management
**Rationale:** The "write" half of the app; Types CRUD must exist alongside the form since the type picker needs at least one option (FEATURES.md dependency graph).
**Delivers:** Add-entry form (title, type select, date/time prefilled+editable, description, photo upload with client-side compression), Types CRUD UI (name + native color picker), one shared datetime parse/format utility.
**Uses:** `react-hook-form` + `zod`, `browser-image-compression`, native `<input type="color">` / `<input type="datetime-local">` (STACK.md).
**Implements:** Server Actions as sole data boundary (ARCHITECTURE.md Pattern 1); compress-then-upload pattern (ARCHITECTURE.md Pattern 2).
**Avoids:** Pitfall 3 (EXIF orientation), Pitfall 4 (HEIC decode), Pitfall 5 (datetime drift) -- each needs an explicit real-phone-photo / real-timestamp test case in this phase's acceptance criteria.

### Phase 3: Read Views -- List + Calendar
**Rationale:** Both views are read-only renderers of the same dataset produced in Phase 2; FEATURES.md and ARCHITECTURE.md agree these are parallel, interchangeable work once the form + data model exist, not a dependency chain between each other.
**Delivers:** List view (reverse-chronological, color-coded), Calendar view (month grid, color-coded), Entry detail view (modal/drawer from either).
**Addresses:** List view, Calendar view, Entry detail view, color-coding consistency (FEATURES.md table stakes).
**Implements:** Single `listEntries()` source of truth for both renderers (ARCHITECTURE.md Pattern 3 / Anti-Pattern 3).
**Avoids:** Pitfall 6 (calendar library's overlap-coloring overriding type colors) -- test 2+ same-day entries of different types explicitly before committing to a calendar library.

### Phase 4 (if scoped in): Edit/Delete + Polish
**Rationale:** FEATURES.md flags edit/delete as a likely-missing gap not in PROJECT.md's Active requirements but necessary for a usable log -- recommend either adding it to scope now or consciously deferring with the user's sign-off.
**Delivers:** Edit/delete entry actions reusing Phase 2's form/validation; UX polish items from PITFALLS.md (upload progress feedback, duplicate-color warning on type creation).

### Phase Ordering Rationale

- Auth and storage come first because every other phase's data flows through them, and PITFALLS.md marks the upload mechanism specifically as something that's expensive to rewrite once entries already reference the wrong kind of file URL.
- Types-before-or-with-the-form ordering follows directly from FEATURES.md's dependency graph (the form's type picker has nothing to select without it).
- List and Calendar are grouped into one phase because they're explicitly "two renderers, one dataset" per both FEATURES.md and ARCHITECTURE.md -- building them together enforces that they share `listEntries()` rather than drifting into separate queries (ARCHITECTURE.md Anti-Pattern 3).
- Edit/delete is pushed to its own phase (or flagged for explicit scope decision) because it is a genuine gap between PROJECT.md's stated requirements and what FEATURES.md identifies as necessary for the log to not be "write-only."

### Research Flags

Needs research during planning:
- **Phase 1 (storage/auth wiring):** STACK.md and ARCHITECTURE.md suggest server-side `put()` may be "sufficient" for compressed photos, while PITFALLS.md (citing official Vercel docs) recommends the direct client-to-Blob token flow as the robust default. This conflict should be resolved explicitly during phase planning -- default to the client-upload-token pattern given PITFALLS.md's higher-confidence sourcing, but confirm current `@vercel/blob` client-upload API shape at implementation time.
- **Phase 2 (photo compression):** HEIC handling strategy (convert vs. reject) needs a concrete decision verified against the current `browser-image-compression`/`heic2any` docs, not assumption -- library behavior here is known to shift and is under-specified by a single README read.
- **Phase 3 (calendar library):** Verify react-big-calendar's current `eventPropGetter` API against the exact installed version before building type-color logic around it, and spike with same-day multi-entry test data first.

Phases with standard, well-documented patterns (skip research-phase):
- **Phase 1 (Next.js/Vercel/Postgres/Drizzle scaffold, auth pattern):** Confirmed against official docs, HIGH confidence.
- **Phase 2 (form handling with react-hook-form + zod + Server Actions):** Standard, well-established 2025/2026 pattern.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH (core: Next.js/Vercel/Neon/Drizzle); MEDIUM (auth pattern, image pipeline, calendar library) | Core framework/hosting/DB verified via npm registry + official Vercel/Next.js docs; auth and calendar choices are community-consensus judgment calls, not single-canonical-source facts |
| Features | MEDIUM | No official UX-guideline source exists for this niche category; findings are pattern inference from App Store listings for work-log/journal apps, cross-checked against PROJECT.md |
| Architecture | HIGH | Standard Next.js App Router/Vercel patterns, verified against official docs for Blob upload and auth guide |
| Pitfalls | MEDIUM-HIGH | Platform limits (body-size, filesystem) verified against official Vercel docs; library-specific behaviors (EXIF, HEIC, calendar overlap styling) sourced from issue trackers and secondary blogs, flagged accordingly |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **Photo upload pattern conflict:** STACK.md/ARCHITECTURE.md lean toward "server Action `put()` is fine after compression," PITFALLS.md says use the direct client-to-Blob token flow. Resolve during Phase 1 planning -- recommend defaulting to the client-upload-token flow since it's the higher-confidence, officially-documented path and avoids a late rewrite if photo sizes/counts grow.
- **Edit/delete entry:** Not in PROJECT.md's Active requirements, but FEATURES.md flags it as a near-certain real-world need. Needs an explicit scope decision (add to v1, or consciously defer with the user) before roadmap finalization.
- **HEIC handling strategy:** Needs a concrete decision (convert vs. detect-and-reject) verified against current library docs at implementation time, not locked in during roadmap creation.
- **Timestamp storage model:** PITFALLS.md recommends deciding once whether entries store a timezone-less "wall clock" moment or an explicit offset -- this is a data-model decision that should be made explicit in Phase 1's schema design, not left implicit.

## Sources

### Primary (HIGH confidence)
- Next.js official docs (`nextjs.org/docs/app/guides/authentication`, `nextjs.org/support-policy`, `nextjs.org/16`) -- auth pattern, Next 16 LTS status
- Vercel official docs -- Blob server-upload and client-upload guides, body-size-limit error docs, Edge Runtime docs, file-upload/storage guides
- npm registry direct version queries (`npm view <pkg> version`) for all core dependencies -- exact current versions as of 2026-12-13
- MDN -- `<input type="datetime-local">` behavior
- OWASP WSTG / Auth0 docs -- brute-force/lockout protection guidance

### Secondary (MEDIUM confidence)
- Neon/Drizzle vendor-authored guides (`neon.com/guides/drizzle-local-vercel`, `orm.drizzle.team`) -- Drizzle + Neon + Vercel pairing
- Auth.js official banner + npm beta-tag version check -- Auth.js maintenance status
- `browser-image-compression` / `compressor.js` GitHub issue trackers -- EXIF orientation handling
- `react-big-calendar` README (unpkg) and Bryntum/LogRocket comparison articles -- calendar library choice and per-event styling API
- App Store listings (Work Log, WorkLog, TimeLogger Plus, atWork, Calflow, Dot Log, Diarium, DiaryVibez, WordSmith, My Work Diary) -- feature-landscape pattern inference

### Tertiary (LOW confidence)
- Individual dev blog posts (HEIC compression write-up, JS Date/datetime-local handling post) -- used only for narrowly-scoped, well-corroborated facts, not standalone claims
- Lucia Auth deprecation community threads -- consistent across multiple sources but not a single canonical announcement

---
*Research completed: 2026-12-13*
*Ready for roadmap: yes*
