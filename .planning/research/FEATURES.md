# Feature Research

**Domain:** Personal task-log / journal app with list + calendar views (single-user POC)
**Researched:** 2026-12-13
**Confidence:** MEDIUM (training knowledge of journal/work-log app patterns, cross-checked against current App Store listings for work-log and journaling apps; no official UX guideline source found, see Sources)

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist in any list+calendar logging tool. Missing these makes the POC feel broken, not just minimal.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Add entry form (title, type, date/time, description) | Core loop of any log app — this is the "write" half of read/write | LOW | Already scoped in PROJECT.md |
| Date/time defaults to now, editable | Users log after the fact (end of day, next morning) and need to backdate; apps across the category (Dot Log, TimeLog, Hourly Journal) all default-to-now with override | LOW | Simple editable field, not a complex date picker needed for POC |
| List view, reverse-chronological | Baseline "see what I logged" — every work-log and journal app reviewed has a list/feed as the primary view | LOW | Sort by date desc is the expected default |
| Calendar view with entries on their date | Explicitly requested; also the single most common "alternative view" across work-log apps (Work Log, Calflow, atWork all pair list + calendar) | MEDIUM | Month view minimum; day/week not required for POC |
| Color-coding entries by type/category | Common in work-log apps (WorkLog: Time Tracker colors by job, TimeLogger Plus colors by task/folder, atWork uses colored dots) — lets users scan a calendar at a glance | LOW–MEDIUM | Needs type→color mapping maintained consistently between list and calendar |
| Photo attachment on entry | Standard in journal apps (DiaryVibez, WordSmith, Diarium) as proof/memory of what was done | MEDIUM | Compression before upload already scoped — important for mobile photos (multi-MB) hitting a POC backend/storage quota |
| User-managed categories/types (create, edit, assign color) | Fixed hardcoded categories feel limiting once a user has real-world varied work; explicitly requested here and common in journaling apps that support custom tags/categories (Dot Log collections, My Work Diary tags) | MEDIUM | CRUD on a small "types" table; color picker UI |
| View single entry detail (title, full description, photos, date, type) | List/calendar rows are necessarily truncated; user needs a detail view to see the full photo(s) and description | LOW | Can be a modal/drawer rather than separate page for POC |
| Edit / delete existing entry | Users mis-type dates, pick wrong type, or want to remove a mistake — without this the log becomes write-only and errors are permanent | LOW–MEDIUM | Not explicitly in PROJECT.md active requirements — flag as likely missing gap, see Gaps |
| Login gate | Explicitly scoped (fixed email/password) | LOW | Single hardcoded credential check, no user table needed |

### Differentiators (Competitive Advantage)

Not required for the POC to feel complete, but these are where it could stand out if validated and extended. None should block the POC ship.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Calendar as true alternate view of same dataset (not a separate feature) | Many competing apps bolt calendar on as a secondary, lesser view (fewer details shown); keeping list and calendar as two renderings of one data model keeps the app coherent and cheap to extend | LOW (if architected right from the start) | This is as much an architecture decision as a feature — model data once, render twice |
| Fast single-tap "log it now" flow (title + type + photo, everything else optional/defaulted) | The core value proposition in PROJECT.md is logging "em segundos" — minimizing required fields before save is the actual differentiator vs generic note apps | LOW | Only title and type should be required; date/hour prefilled; description and photo optional |
| Type color visible everywhere (list row, calendar day, detail view) consistently | Reinforces at-a-glance scanning promised by the color-coding idea; most competitor apps only color one of the two views | LOW | Just discipline in reusing one color token per type across both views |
| Filter list/calendar by type | Lets user later answer "how many X did I do this month" — natural next question once types+colors exist | LOW–MEDIUM | Good v1.x candidate, not needed for POC validation |
| Month-at-a-glance type density (e.g., count/dot per type per day) | Gives a navio-style overview of a busy vs quiet period without opening entries | MEDIUM | Nice but not needed to validate core value; defer |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem natural to add but would blow up scope for a single-user POC meant to validate a simple idea.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|------------------|-------------|
| Multi-user / sharing / teams | "Someone else might want to use it too" | Explicitly out of scope in PROJECT.md; adds auth complexity, permissions, data isolation — the opposite of a lean POC | Single fixed login; revisit only if POC validates and real multi-user need appears |
| OAuth / magic link / password reset flows | Feels "more proper" than a fixed password | Already explicitly rejected in PROJECT.md; needs email sending infra, token storage, extra UI — pure overhead for one person who already knows their password | Fixed email/password check; if password ever needs to change, update it directly in env/config |
| Rich text / WYSIWYG editor for description | Journaling apps often have this | Adds a dependency, sanitization concerns, and editing complexity disproportionate to a "what did I do" description field | Plain multiline textarea |
| Tagging system separate from "type" | Some journal apps (Dot Log, My Work Diary) support freeform tags in addition to categories | Two overlapping classification systems (type vs tags) adds decision fatigue for a single user and doubles the filter/color UI | One classification axis (type+color) is enough; tags can be a later addition if types prove insufficient |
| Mood tracking / weather / location metadata | Common in journal apps (Diarium, Apple Journal) | Irrelevant to "tasks completed at work" domain; adds fields nobody asked for | Skip entirely — not aligned with Core Value |
| Offline-first / PWA sync | "What if I lose signal on site" | Significant engineering (service workers, conflict resolution, local DB) for a POC whose job is to validate the concept, not be bulletproof | Plain online web app; revisit if real field-connectivity problems surface after validation |
| Native mobile app | Photos are taken on a phone, so "should be an app" is tempting | Doubles the build (web + native), when a responsive web app with a file/camera input covers the same need for one user | Mobile-responsive web app; `<input type="file" capture>` for camera access from the browser |
| Analytics/reporting dashboards (charts, totals per type over time) | Natural extension once data + types exist | Pure speculation before the core logging habit is even validated — classic premature feature | Defer entirely to post-validation; a filtered list is enough to eyeball patterns for now |
| Bulk import / export (CSV, PDF reports) | "What if I want to back up or share my log" | Not requested, no current consumer of exported data, speculative need | Defer; a direct DB export is good enough if ever needed for one user |

## Feature Dependencies

```
Login gate
    └──required-before──> Add entry form, List view, Calendar view (everything is behind auth)

Types CRUD (create/edit type + color)
    └──requires──> none (can ship with 1-2 seeded default types, then CRUD)
    └──required-by──> Add entry form (type picker needs at least one type to select)
    └──required-by──> Color-coding in List view
    └──required-by──> Color-coding in Calendar view

Add entry form
    └──produces data consumed by──> List view
    └──produces data consumed by──> Calendar view

Photo upload + compression
    └──enhances──> Add entry form (optional field, not a hard blocker)

Edit / delete entry
    └──requires──> Add entry form fields/validation (reused for edit)
    └──enhances──> List view, Calendar view (lets user fix mistakes seen there)

Entry detail view
    └──requires──> List view and/or Calendar view (entry point to open a single entry)
```

### Dependency Notes

- **Types CRUD must exist before (or alongside) the entry form**: the form's type picker has nothing to select without at least a default type. Simplest sequencing: ship Types CRUD with 1-2 seeded defaults, so the form is usable on day one, then let the user add/edit types.
- **Color-coding in both List and Calendar depends on Types having a color field**: this is one data dependency feeding two UI surfaces — model it once (type → hex color) and reuse in both renderers.
- **List view and Calendar view are two renderers of one entry dataset**: neither depends on the other, but both depend on the Add entry form existing first to have anything to display. Treat them as parallel/interchangeable work once data model + form are in place.
- **Edit/delete is not in PROJECT.md's Active requirements but is a dependency of a usable log**: flagging this now so it's addressed explicitly (either added to scope or consciously deferred) rather than discovered as a gap mid-build.
- **Photo compression enhances rather than blocks the form**: the form should work (and be testable) even before compression is wired in; compression is a quality addition on top of the upload field, not a prerequisite for it.

## MVP Definition

### Launch With (v1)

Minimum to validate "can I log a completed task in seconds and see it in both a list and a calendar."

- [ ] Login (fixed email/password) — gates everything else
- [ ] Types: seeded defaults + create/edit (name + color) — needed before the form is useful
- [ ] Add entry form: title, type, date/hour (prefilled, editable), description, photo upload with compression — the core "write" action
- [ ] List view of entries, reverse-chronological, color-coded by type — the core "read" action
- [ ] Calendar view (month), entries on their date, color-coded by type — the alternate "read" action explicitly requested
- [ ] Entry detail view (open an entry from list or calendar to see full description/photos) — without it, truncated list/calendar rows are a dead end

### Add After Validation (v1.x)

- [ ] Edit / delete entry — add as soon as real usage surfaces mistakes (likely immediately after first real use)
- [ ] Filter list/calendar by type — add once more than ~3-4 types exist and scanning gets noisy
- [ ] Week/day calendar view — add only if month view proves too coarse in practice

### Future Consideration (v2+)

- [ ] Reporting/analytics (counts per type, trends over time) — defer until the logging habit itself is validated; premature before there's enough data to report on
- [ ] Export (CSV/PDF) — defer until a real need to share or back up the log outside the app appears
- [ ] Tags (separate from type) — defer unless the single type+color axis proves insufficient for real classification needs

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|----------------------|----------|
| Login (fixed credential) | HIGH | LOW | P1 |
| Types CRUD with color | HIGH | MEDIUM | P1 |
| Add entry form | HIGH | MEDIUM | P1 |
| Photo upload + compression | MEDIUM | MEDIUM | P1 |
| List view, color-coded | HIGH | LOW | P1 |
| Calendar view, color-coded | HIGH | MEDIUM | P1 |
| Entry detail view | MEDIUM | LOW | P1 |
| Edit / delete entry | HIGH | LOW–MEDIUM | P2 |
| Filter by type | MEDIUM | LOW–MEDIUM | P2 |
| Month density indicators | LOW | MEDIUM | P3 |
| Reporting/analytics | MEDIUM | HIGH | P3 |
| Export | LOW | MEDIUM | P3 |
| Separate tagging system | LOW | MEDIUM | P3 |

**Priority key:**
- P1: Must have for launch (this POC)
- P2: Should have, add right after first real-world use exposes the gap
- P3: Nice to have, future consideration only if the POC validates

## Competitor Feature Analysis

| Feature | Work-log apps (Work Log, WorkLog, TimeLogger Plus, atWork) | Journal apps (Diarium, Dot Log, WordSmith, Apple Journal) | Our Approach |
|---------|---------------------------------------------------------------|------------------------------------------------------------|--------------|
| List + calendar dual view | Common pairing (Work Log, Calflow) — calendar for overview, list for detail | Less common; most journal apps are list/feed-first, calendar is secondary or absent | Treat both as first-class equal views of the same data, per explicit requirement |
| Color-coding | Tied to job/category (WorkLog, TimeLogger Plus); shown as dots in calendar (atWork) | Rare, usually mood-color not category-color | Color tied to user-managed "type", shown consistently in both list and calendar |
| Custom categories/tags | Jobs/clients, fixed set usually | Tags/collections, user-defined (Dot Log) | User-managed types with CRUD + color, no hardcoded set |
| Photo attachments | Rare (time/hours focus, not narrative) | Standard (DiaryVibez, WordSmith, Diarium) | Included, with compression given mobile photo sizes |
| Mood/weather/location | Absent | Common | Deliberately excluded — not aligned with "completed tasks" domain |
| Multi-device sync / cloud account | Common (Calflow, Habitree sync to native calendar) | Common (iCloud, etc.) | Out of scope — single user, single login, POC |

## Sources

- App Store listings surveyed via web search (MEDIUM confidence — reflects current shipped features, not formal UX research): Work Log - Shift Tracker, WorkLog: Time Tracker, TimeLogger Plus, atWork Timesheet, Calflow, Habitree, Dot Log, Diarium (TagJournal/alternativeto listing), DiaryVibez, WordSmith, My Work Diary, TimeLog - Simple Notes.
- `.planning/PROJECT.md` — project scope, explicit requirements and out-of-scope decisions (primary source of truth for this POC's boundaries).
- No official design-guideline or industry-standard document was found for "work log + calendar" apps specifically; findings are pattern inference from competitor listings, flagged MEDIUM confidence throughout. Recommend re-validating feature cuts directly with the actual user (Rodrigo) after first week of real use, since this is a single-user POC where his personal workflow outweighs generic app-store patterns.

---
*Feature research for: personal task-log / journal app with list + calendar views*
*Researched: 2026-12-13*
