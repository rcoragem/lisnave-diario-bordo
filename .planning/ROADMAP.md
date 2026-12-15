# Roadmap: Diário de Bordo (Lisnave)

## Overview

A single-user task log: login, record a completed task with a photo in seconds, then review it as a list or a calendar. Three phases carry this end to end: first the private login + data/storage foundation everything else sits on, then the full write loop (manage types, create/edit/delete entries with compressed photos), then the read side (list, calendar, detail, filter) that turns logged entries into something reviewable.

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Login & Foundation** - User can securely log into the private app; data model and photo storage are wired and durable
- [x] **Phase 2: Record a Task** - User can manage types and create/edit/delete entries with compressed photos, in seconds
- [ ] **Phase 3: Review Tasks** - User can review entries as a list or calendar, open full details, and filter by type

## Phase Details

### Phase 1: Login & Foundation

**Goal**: User can securely access their private task log, and the app has a durable data model + photo storage ready underneath
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04
**Success Criteria** (what must be TRUE):

  1. User can log in with the fixed email (rodrigo.coragem9@gmail.com) + password and reach the app
  2. Session persists after refreshing the page (no re-login needed)
  3. User can log out, ending the session
  4. A data action attempted without a valid session is rejected server-side, not just hidden by the UI

**Plans**: 4 plans (all complete)

Plans:
**Wave 1**

- [x] 01-01-PLAN.md — Package gate, Next 16 + shadcn scaffold, failing Playwright e2e contract (RED), real Supabase project + fixed user

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 01-02-PLAN.md — Login slice: form, Server Action, Supabase Auth, protected page; logout, proxy.ts refresh/return-to, requireSession()

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 01-03-PLAN.md — types/tasks schema + RLS + private photos bucket, [BLOCKING] supabase db push, types read/write slice, AUTH-04 replay tests, check:auth-guard

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 01-04-PLAN.md — Vercel production deploy, full e2e against deployed URL, README, human sign-off (deployed: https://lisnave-diario-bordo.vercel.app)

**UI hint**: yes

### Phase 2: Record a Task

**Goal**: User can manage their own types and record a completed task — title, type, description, date/time, photos — in seconds
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: TYPE-01, TYPE-02, TYPE-03, ENTRY-01, ENTRY-02, ENTRY-03, ENTRY-04, ENTRY-05
**Success Criteria** (what must be TRUE):

  1. On first use, the entry form already offers a set of pre-defined types to choose from
  2. User can create a new type (name + color) and it's immediately available when logging an entry
  3. User can edit an existing type's name/color, and every entry already tagged with that type reflects the change
  4. User can create an entry with title, type, description, and date/time (prefilled to now, editable), attaching one or more photos that are compressed in the browser before upload
  5. User can edit or delete an existing entry afterward

**Plans**: 2 plans (all complete)

Plans:
**Wave 1**

- [x] 02-01-PLAN.md — Types: seed defaults, editType, move to /types

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 02-02-PLAN.md — Entry create/edit/delete, client-side compress/HEIC/upload, entries list, prod deploy + human sign-off

**UI hint**: yes

### Phase 3: Review Tasks

**Goal**: User can review logged tasks as a list or calendar, open any one for full detail, and filter by type
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: LIST-01, CAL-01, CAL-02, DETAIL-01, FILTER-01
**Success Criteria** (what must be TRUE):

  1. User sees entries in a reverse-chronological list, each colored by its type
  2. User sees entries on a monthly calendar, placed on their date and colored by type
  3. The list and calendar always show the same entries (one data source, two views — e.g. an entry added once appears in both)
  4. User can open an entry from either view and see its full description and photos
  5. User can filter the list/calendar down to a single type

**Plans**: 1 plan (not started)

Plans:
**Wave 1**

- [ ] 03-01-PLAN.md — Shared getEntries query, restyled list, calendar view, detail page, type filter

**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Login & Foundation | 4/4 | Complete | 2026-12-14 |
| 2. Record a Task | 2/2 | Complete | 2026-12-15 |
| 3. Review Tasks | 0/1 | Planned | - |
