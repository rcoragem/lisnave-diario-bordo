# Phase 3 Design: Review Tasks

**Status:** Draft — builder's-call design, consistent with Phase 1/2 decisions and original stack research (react-big-calendar + date-fns)
**Builds on:** Phase 1 (`01-SKELETON.md`) and Phase 2 (`02-DESIGN.md`) — do not re-decide anything already locked there (Server Action + `useActionState` + zod pattern, `requireSession()` on every protected page, RLS, signed-URL photo access, `occurred_at` stored as an absolute ISO instant, `check:auth-guard` gate).

## Intent

User can review logged tasks as a list or calendar, open any one for full detail, and filter by type. Requirements: LIST-01, CAL-01, CAL-02, DETAIL-01, FILTER-01.

## Goals

- `/` (already the bare entries list from Phase 2) becomes the styled reverse-chronological list, colored by type (LIST-01).
- A new `/calendar` route shows the same entries on a monthly calendar, placed on `occurred_at`'s date, colored by type (CAL-01).
- List and calendar read from the exact same query function — no separate/duplicated fetch logic that could drift (CAL-02).
- Clicking an entry in either view opens `/entries/[id]`, a read-only detail page with full description and photos (DETAIL-01).
- A type filter (`?type=<type_id>` query param) narrows both the list and the calendar to one type; it is carried across navigation between the two views (FILTER-01).

## Non-goals / anti-goals

- No week/day calendar view, density indicators, analytics, or export — all v2 (CAL-V2-01/02, ANLY-01, EXPT-01 in `REQUIREMENTS.md`).
- No multi-type filter (select one type or "Todos", not a multi-select) — REQUIREMENTS.md FILTER-01 says "filtrar... por type," singular.
- Editing/deleting an entry's content is already built (Phase 2, ENTRY-04/05) and is NOT re-decided here — the existing `/` list row keeps its "Editar" link and "Apagar" button exactly as `e2e/entries.spec.ts` already asserts (`li:has-text(title) >> role=link[name=Editar]`, `role=button[name=Apagar]`). The new detail page is an additional read-only view reached by clicking the entry's title, not a replacement for those controls.

## Routing decision

- `src/app/(protected)/page.tsx` (exists) — restyled list view at `/`, stays the default landing page per `01-SKELETON.md`.
- `src/app/(protected)/calendar/page.tsx` (new) — calendar view at `/calendar`.
- `src/app/(protected)/entries/[id]/page.tsx` (new) — detail view at `/entries/[id]`, sibling to the existing `/entries/[id]/edit`.
- `src/app/(protected)/entries/queries.ts` (new) — `getEntries({ typeId }?)` shared by list and calendar pages (CAL-02's "one data source").
- A small `ViewTabs` client component (new, `src/app/(protected)/view-tabs.tsx`) rendered in `(protected)/layout.tsx`'s header: two links, "Lista" (`/`) and "Calendário" (`/calendar`), active tab highlighted via `usePathname()`. Both links preserve the current `?type=` query param so the filter survives switching views.

## Decided (builder's call, consistent with Phase 1/2 + original stack research)

- **Calendar library:** `react-big-calendar` + `dateFnsLocalizer` (`date-fns`), per `STACK.md` — month view only (`views={["month"]}`, `defaultView="month"`), `toolbar` kept for month navigation (prev/next/today), no week/day/agenda views.
- **Event color:** `eventPropGetter` returning `{ style: { backgroundColor: entry.types.color } }` per event — never a generic `color` field (Pitfall: generic `color` doesn't reliably render as background across overlapping events).
- **Event shape:** each entry maps to `{ id, title, start: new Date(occurred_at), end: new Date(occurred_at), allDay: true }` — tasks are point-in-time, not ranges; `allDay: true` keeps them in the all-day slot at the top of each day cell instead of needing a time-grid view.
- **Timezone:** `occurred_at` is already an absolute ISO instant (Phase 2 decision). `new Date(occurred_at)` and `date-fns`'s formatters render it in the browser's local timezone automatically — the same approach the list and the entry form already use, so form/list/calendar stay consistent (Pitfall: datetime timezone drift — tested by reusing the existing display path, not a new one).
- **Clicking a calendar event:** `onSelectEvent` → `router.push('/entries/' + event.id + (typeFilter ? '?type=' + typeFilter : ''))`. Calendar is a client component (`"use client"`) because `react-big-calendar` and `onSelectEvent` need it; it receives entries as a prop from the server-rendered page.
- **Detail page (`/entries/[id]`):** server component, same signed-URL pattern already used in `/entries/[id]/edit/page.tsx` (`createSignedUrl(path, 3600)` per photo). Shows title, type name + color dot, formatted date/time (`date-fns format`, pt-PT-ish `dd/MM/yyyy HH:mm`), full description, photo grid. Has a "Editar" link to `/entries/[id]/edit` and a "Voltar" link back to `/` (or `/calendar` if that's where the user came from — pass via `?from=calendar` only if trivial; otherwise a static "Voltar à lista" link to `/` is enough for a POC and avoids over-engineering back-navigation).
- **List view restyle:** keep the existing `<li>` structure (color dot, title, Editar, Apagar) so `e2e/entries.spec.ts` keeps passing unmodified; wrap the title in a `<a href="/entries/{id}">` link (DETAIL-01 entry point) instead of plain text — `getByText(title)` still matches link text, no test change needed.
- **Type filter control:** a single `<select>` (native, no library — same philosophy as the color picker/date input decisions in `STACK.md`) with an "Todos" option plus one `<option>` per type, submitting via `onChange` → `router.push` with `?type=` set/cleared. Rendered once as a small client component (`src/app/(protected)/entries/type-filter.tsx`) reused by both `/` and `/calendar`.
- **Filtering query:** `getEntries({ typeId })` adds `.eq("type_id", typeId)` only when `typeId` is present and not the "Todos" sentinel (empty string / absent param) — same Supabase client, same RLS, no new tables or denormalization.
- **No new dependencies beyond the ones already named in `STACK.md`:** `react-big-calendar`, `date-fns`. No `moment`, no FullCalendar.
- **UI tokens:** reuse Phase 1's `01-UI-SPEC.md` contract as-is (shadcn new-york/slate, Inter, pt-PT copy, `h-11` touch targets, blue-600 reserved for primary CTA + focus rings, active-tab state also blue-600). No new design system work. `react-big-calendar`'s default CSS (`react-big-calendar/lib/css/react-big-calendar.css`) is imported once in `src/app/layout.tsx` and visually reconciled with Tailwind only where it clashes (e.g. font family) — not restyled wholesale.

## What's left to the builder (plan-writing time)

- Exact `getEntries` return shape/select columns and the `type_id` sentinel-vs-absent handling for "Todos".
- Exact Playwright selectors for the new calendar page, detail page, and filter control (e.g. `getByRole("link", { name: "Calendário" })`, `getByRole("combobox")` for the filter, event click target).
- Exact file/component breakdown within the routing decision above (e.g. whether `ViewTabs` and `TypeFilter` need to be two components or can combine into one small client toolbar).
- Confirm `check:auth-guard` already covers `/calendar` and `/entries/[id]` (both land under `src/app/(protected)/**`, same as Phase 2 — no script change expected, confirm during planning).
