# Phase 2 Design: Record a Task

**Status:** Approved by user (routing approach B), 2026-12-14
**Builds on:** Phase 1 (`.planning/phases/01-login-foundation/01-SKELETON.md`) — do not re-decide anything already locked there (Server Action + `useActionState` + zod pattern, `requireSession()` on every protected page/action, RLS, private `photos` bucket, `check:auth-guard` gate).

## Intent

User can manage their own types and record a completed task — title, type, description, date/time, photos — in seconds, then edit or delete it later. Requirements: TYPE-01, TYPE-02, TYPE-03, ENTRY-01..05.

## Goals

- Create/edit a type (name + color); TYPE-03 edits must reflect on already-tagged entries with zero extra work (they reference `type_id`, never denormalize name/color).
- Seed a handful of default types so the entry form isn't empty on first use (TYPE-01).
- Create, edit, delete a task entry; photos are optional (0 or more), compressed client-side when present (REQUIREMENTS.md ENTRY-02 says "pode anexar" — may attach, not must).
- Photos never pass through a Server Action body — upload straight from the browser to Supabase Storage.

## Non-goals / anti-goals

- No styled/sortable/filterable entries list yet — that's Phase 3 (LIST-01/CAL/FILTER). Phase 2's entries list is bare (just enough to reach edit/delete).
- No deleting a type (explicitly out of scope per REQUIREMENTS.md).
- No calendar, detail view, or type filter.

## Routing decision (approach B, picked over keeping everything on `/`)

- `src/app/(protected)/types/` — type list + add + edit, moved off `/`.
- `src/app/(protected)/page.tsx` — becomes the bare entries list + "Nova tarefa" link (replaces today's types-list landing page).
- `src/app/(protected)/entries/new/` and `src/app/(protected)/entries/[id]/edit/` — the entry form (shared component), create and edit.
- Rationale: `01-SKELETON.md` already states `/` becomes the list view in Phase 3 — splitting now avoids reshuffling `/` twice.

## Decided (builder's call, consistent with Phase 1 + original stack research)

- **Compression:** `browser-image-compression` (already in original STACK.md research), run client-side before upload.
- **HEIC:** convert to JPEG client-side with `heic2any` before compression (Pitfall 4 option a — iPhone camera roll is the realistic default source).
- **EXIF orientation:** bake rotation into pixels during compression (don't rely on EXIF surviving); manually test with a real portrait phone photo before calling ENTRY-03 done (Pitfall 3).
- **Upload path:** client uploads directly to the private `photos` bucket via `src/lib/supabase/client.ts`'s browser client (already authenticated via the session cookie) — never through a Server Action, so the 4.5MB function body cap never applies. Filenames are flat, unguessable: `${crypto.randomUUID()}.${ext}`.
- **Server Actions only receive the resulting storage paths** (small strings), not file bytes — insert/update `tasks.photo_paths text[]`.
- **Deleting an entry** also removes its storage objects (server-side, in the same Server Action, after the row delete succeeds).
- **Editing an entry's photos:** existing photos are shown via signed URLs (`createSignedUrl`, generated server-side in the edit page); user can mark existing ones for removal and add new ones in the same submit. The action reconciles: final `photo_paths` = kept existing + newly uploaded; removed ones are deleted from storage.
- **Type seed (TYPE-01):** a new migration inserts a small fixed set of default types (name + color), not app-logic-on-first-load — simpler, deterministic, no race condition.
- **Entry form fields:** title (text, required), type (`<select>` from `types`, required), description (textarea, optional), date/time (`datetime-local`, prefilled to now, editable, required), photos (`<input type="file" multiple accept="image/*">`, optional).
- **Timezone (`occurred_at`):** the `datetime-local` input has no offset, and the Server Action runs on a server in UTC — converting it server-side would silently shift the stored time. Fix: the client converts the field to an absolute instant itself (`new Date(value).toISOString()`, correct because the browser's own local timezone is what the user meant) and submits that ISO string in a hidden field; the Server Action stores it as-is, never re-interpreting the raw `datetime-local` string. Single fixed user, no per-user timezone setting needed.
- **Orphaned storage objects:** accepted as a known POC limitation. Because photos upload to Storage before the row exists, an abandoned form or a rejected submission can leave an unreferenced file in the `photos` bucket. No cleanup/reconciliation job in Phase 2 — the bucket is private and the cost is negligible at single-user scale.
- **Mutation pattern:** identical to Phase 1's `createType` — `'use server'`, `requireSession()` as the first statement, zod validation, fixed pt-PT error strings, `revalidatePath` after writes. New files: `createEntry`, `updateEntry`, `deleteEntry` (entries), `editType` (types).
- **UI tokens:** reuse Phase 1's `01-UI-SPEC.md` contract as-is (shadcn new-york/slate, Inter, pt-PT copy, `h-11` touch targets, blue-600 reserved for primary CTA + focus rings). No new design system work.

## What's left to the builder (plan-writing time)

- Exact zod schemas and error copy strings for entry create/update.
- Exact default types seeded (names + colors) — pick something sensible for a task log (e.g. Manutenção, Inspeção, Limpeza, Reparação, Outro), user can rename/recolor anytime.
- Exact file/component breakdown within the routing decision above.
- `check:auth-guard` already covers nested `(protected)/**` paths — confirmed in `scripts/check-auth-guard.mjs` (`posixPath.startsWith("src/app/(protected)/")`), no script change needed.
