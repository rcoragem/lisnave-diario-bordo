# Pitfalls Research

**Domain:** Single-user task-log web app (Next.js on Vercel) with photo uploads, date/time entry, and calendar view
**Researched:** 2026-12-13
**Confidence:** MEDIUM-HIGH (platform limits and library behavior verified against official/primary sources; some library specifics from secondary sources, flagged below)

## Critical Pitfalls

### Pitfall 1: Uploading photos through a Vercel serverless function hits the body-size wall

**What goes wrong:**
A form POST that sends photo bytes (even compressed) through a Next.js API route / Server Action on Vercel gets rejected with a 413 `FUNCTION_PAYLOAD_TOO_LARGE` once the request body crosses the limit. This often only surfaces in production — local dev (`next dev`) does not enforce the same cap, so it "works on my machine" and breaks on Vercel.

**Why it happens:**
Vercel Functions (Node.js runtime) cap request bodies at **4.5 MB by default**. Next.js Server Actions separately default to a 1 MB body limit unless `serverActions.bodySizeLimit` is raised in `next.config.js` — but raising that config value does **not** override Vercel's own infrastructure cap. A 20 MiB opt-in exists but requires Fluid Compute + Performance (4 GB) memory and is (as of this research) still Public Beta — don't design around it as a guarantee. Multiple photos per task, or a single uncompressed phone photo (often 3-8 MB), will exceed 4.5 MB easily if sent directly in the request body.

**How to avoid:**
Do not pipe file bytes through the API route at all. Use **direct client-to-storage upload** (e.g., Vercel Blob's client upload flow: `@vercel/blob/client` `upload()` on the client + a `handleUpload` token-granting route on the server). The file goes browser → Blob storage directly; your function only issues a short-lived signed token and receives metadata afterward. This sidesteps the body-size limit entirely because the large payload never hits your function. Compress client-side first (see Pitfall 2) to keep uploads fast, but treat compression as a UX/speed optimization, not as what makes uploads "fit" the function.

**Warning signs:**
- Upload works locally, fails only on Vercel preview/prod.
- Error response is 413 or `FUNCTION_PAYLOAD_TOO_LARGE`.
- Works for 1 small photo but fails when user attaches 3-4 photos in one submission.

**Phase to address:**
Architecture/infra setup phase, before the task-form phase is built — the upload mechanism (direct-to-Blob vs. through-function) is a foundational decision that the form's photo field depends on. Retrofitting later means rewriting the upload path and any already-stored file references.

---

### Pitfall 2: Files written to disk in a serverless function vanish

**What goes wrong:**
Code that writes an uploaded photo to `/tmp` (or to a local `public/uploads` folder, or to any in-memory array/global) "succeeds" in the same request, then the file is gone on the next request — or the app crashes trying to read it back for the list/calendar view.

**Why it happens:**
Vercel Functions have a read-only filesystem except for a scratch `/tmp` directory, and the entire execution environment (including `/tmp` and any in-memory globals) is discarded when the function instance is recycled. There is no durable local disk between invocations, and nothing guarantees the same instance handles the next request. This is a common mistake carried over from traditional server experience (Express app with a local `uploads/` folder) that silently stops working in serverless.

**How to avoid:**
Persist uploaded photos to real storage (Vercel Blob, or S3-compatible storage) on every write; use `/tmp` only as transient scratch space within a single request (e.g., while compressing before re-upload), never as the system of record. Same rule applies to the task data itself — don't default to a JSON file on disk for "POC simplicity"; use a real database (even an embedded/managed one like Vercel Postgres or SQLite via Turso/LibSQL) from day one, since a local-file "database" will not survive redeploys or scale past one request.

**Warning signs:**
- Photos/tasks disappear after a redeploy.
- Data is present in one request but missing in the next.
- Local dev "works great" with a `data.json` file; this is often the actual warning sign, not a false positive.

**Phase to address:**
Data/storage architecture phase (early, alongside Pitfall 1) — choose durable storage for both files and structured task data before building the form.

---

### Pitfall 3: Compression strips or mishandles EXIF orientation, photos display sideways

**What goes wrong:**
A photo taken in portrait on a phone (which stores the image landscape-oriented in the pixel buffer plus an EXIF `Orientation` tag telling viewers to rotate it) gets compressed client-side, the compressor re-encodes the canvas without honoring/re-applying that tag, and the photo displays sideways or upside-down in the list/calendar view — with no way to recover correct orientation after the fact, because the original EXIF data is gone.

**Why it happens:**
Canvas-based compression (what virtually all browser image-compression libraries use under the hood) draws the decoded bitmap to a `<canvas>` and re-exports it; the canvas has no inherent concept of EXIF orientation, so unless the library explicitly reads the `Orientation` tag and rotates pixels before drawing, the output loses correct orientation. This is a known, recurring issue across compression libraries (documented in `browser-image-compression` and `compressor.js` issue trackers). Some libraries only auto-detect orientation for JPEG, not PNG, so behavior differs by source file type. EXIF metadata preservation is typically **opt-in and off by default** in these libraries.

**How to avoid:**
- Pick a compression library and verify (read its current README, not assumptions) whether it auto-rotates based on EXIF before/while compressing. `browser-image-compression` supports this but it is not automatic for all formats — confirm the `exifOrientation`/orientation-handling option for your target formats.
- Test with real phone photos taken in portrait orientation (not just desktop screenshots or already-square test images) — this bug does not show up with typical "test" images.
- Consider normalizing orientation (bake the rotation into pixels) as an explicit step rather than relying on EXIF survival, since EXIF is fragile across compress → store → display pipelines anyway.

**Warning signs:**
- Photos look fine on your dev machine (desktop camera / already-correct images) but sideways when testers upload real phone photos.
- Portrait photos consistently rotate 90° in one direction.

**Phase to address:**
Photo upload/compression implementation phase. Add "upload a portrait phone photo" as an explicit manual test case in that phase's acceptance criteria — this bug will not be caught by generic testing.

---

### Pitfall 4: HEIC photos from iPhone silently fail to compress/preview

**What goes wrong:**
iPhone cameras default to saving photos as HEIC. When such a file is fed to canvas-based compression (`<img>` → `drawImage` → canvas), the browser cannot decode HEIC in `<img>`/`createImageBitmap`/canvas in Chrome, Firefox, or Edge — the image element errors or the canvas stays blank, and the "compressed" output is blank/broken, often with no visible error surfaced to the user.

**Why it happens:**
HEIC decoding support in web `<img>`/canvas APIs is inconsistent; Safari has partial native support, but Chromium-based and Firefox browsers generally do not decode HEIC client-side. Since the user described in context will likely upload directly from a phone camera roll, HEIC is the realistic default format to plan for, not an edge case.

**How to avoid:**
- Decide explicitly: either (a) convert HEIC to JPEG/WebP client-side using a WASM decoder (e.g., `heic2any`, built on libheif) before compression, accepting the extra bundle weight, or (b) detect HEIC and reject/prompt the user to pick a JPEG, or (c) rely on iOS's own "Automatically" HEIC-to-JPEG setting for some upload paths (unreliable — anecdotal, varies by how the file is selected). For a personal POC, (a) gives the smoothest experience since the user doesn't control camera settings on every device they might use.
- Test with an actual unconverted HEIC file from an iPhone, not just HEIC-named test fixtures that are secretly JPEG.

**Warning signs:**
- Photo preview shows blank/broken image icon after selecting a file.
- Works with every test image except ones fresh off an iPhone.

**Phase to address:**
Photo upload/compression implementation phase, same phase as Pitfall 3.

---

### Pitfall 5: Prefilled datetime-local value silently drifts from what the user expects

**What goes wrong:**
The form prefills "now" into a date/time field. Depending on how "now" is captured and serialized, the value shown, the value submitted, and the value later displayed in the list/calendar can each land in a different timezone interpretation — e.g., the field shows local wall-clock time correctly, but on save the code converts via `new Date(value)` assuming UTC, shifting the stored timestamp by the user's UTC offset; or the calendar view later renders using the server's timezone instead of the user's.

**Why it happens:**
`<input type="datetime-local">` intentionally has no timezone concept — MDN is explicit that it provides no way to set timezone/locale, and its value is a timezone-less string (`YYYY-MM-DDTHH:mm`). Bugs arise when that string is later parsed with `new Date(stringWithoutOffset)`, because JS's `Date` constructor treats a date-only string as UTC but a date+time string without an explicit offset as **local** time to the environment running the code — which differs between browser (user's local tz) and server (Vercel function's tz, typically UTC). A value "round-tripped" through the server can come back shifted.

**How to avoid:**
- Decide once, explicitly, what a task's stored timestamp means: treat it as the user's intended wall-clock moment, not an absolute instant tied to a timezone, since this is single-user/personal-use and timezone travel is not a stated requirement. Store it as an ISO string with an explicit offset captured at creation time (or just store the local wall-clock string plus offset), rather than relying on implicit `Date` coercion.
- Only ever construct the prefill value and parse the submitted value using the same explicit method (e.g., a small helper that formats local time without relying on `Date`'s ambiguous parsing), and keep that logic in one shared utility rather than duplicated inline in form and display code.
- When rendering on the calendar and list, format using the same stored offset/local value — don't re-derive "local" from the server's clock.

**Warning signs:**
- A task logged at 14:30 shows as 14:30 in the form but a different hour in the list or calendar.
- Times are off by a consistent fixed number of hours (classic offset-shift symptom).
- Bug only appears for some users/browsers/times of year (DST transition weeks are a common trigger if any UTC-offset math is involved).

**Phase to address:**
Task-form implementation phase (where the datetime field and its submit handling are built) — write the date-handling utility once, reuse everywhere (form, list, calendar) rather than letting each view invent its own date parsing.

---

### Pitfall 6: Calendar library's automatic per-event coloring overrides your type colors

**What goes wrong:**
Developer wires up a calendar library, sets each event's `color`/`backgroundColor` prop based on the task's type, and it works for isolated events — but when two tasks fall on the same day/time slot, the library's built-in overlap-layout logic (which auto-assigns distinguishing colors to visually separate overlapping events) overrides the intended type color, so the calendar stops reflecting type at a glance.

**Why it happens:**
Calendar libraries like `react-big-calendar` have built-in logic to make overlapping events visually distinguishable, which can compete with or override custom coloring unless you hook into the library's specific per-event style API rather than a generic `color` prop. Different libraries expose this differently: `react-big-calendar` uses an `eventPropGetter`/`dayPropGetter`-style callback to set per-event style objects; FullCalendar exposes `backgroundColor`/`borderColor`/`textColor` as event-level properties or via an `eventContent` render callback. Treating "set a color field on the event object" as sufficient — without checking the specific prop the chosen library actually reads for background vs. text color — is the recurring mistake.

**How to avoid:**
- Pick the calendar library early, and verify (against its current docs, not assumption) the exact API for per-event background coloring (not just text color) before building the type-color feature around it.
- Test the "two tasks same day" and "two tasks same date different types" cases explicitly, since single-event testing won't reveal overlap-styling conflicts.
- Keep the type → color mapping as a single lookup function, and feed it into whatever the chosen library's per-event style hook is, rather than setting a `color` field and hoping the library default-renders it as background.

**Warning signs:**
- Colors look right in a demo with 1-2 events but become inconsistent once more tasks are logged on overlapping days.
- Colors apply to event text but the background stays the library's default.

**Phase to address:**
Calendar view implementation phase. Pick and spike the calendar library (with real type-colored sample data including same-day entries) before committing to it, since library choice is hard to change later without rewriting the calendar view.

---

### Pitfall 7: Fixed single-password auth skips protections that matter even for a POC

**What goes wrong:**
"Single fixed email/password" gets implemented as a bare `if (email === X && password === Y)` check with no rate limiting, a plaintext or weakly-hashed password constant, or a session mechanism that doesn't actually gate every route (e.g., only the UI hides nav links, but API routes serving task data are unauthenticated). Since this app will be internet-reachable on a public Vercel URL (even if "personal"), it is still exposed to automated scanning/credential-stuffing bots, not just the intended user.

**Why it happens:**
"It's just for me" reasoning leads to skipping checks that feel like overkill for one user, but a public Vercel deployment is reachable by anyone who finds/guesses the URL. Separately, client-side-only auth checks (hiding UI elements) are a common and well-documented mistake — the real enforcement must happen server-side on every data-returning route/action, not just in page rendering.

**How to avoid:**
- Hash the fixed password (even for a constant single credential) rather than comparing plaintext — store the hash in an environment variable, compare with a password-hashing function, not `===`.
- Gate data-access routes/Server Actions server-side by checking the session on every request, not just by hiding UI in pages — middleware alone is not sufficient if API routes can be hit directly.
- Add basic rate limiting / a short delay or temporary lockout on repeated failed logins on the login route itself, since this is cheap to add and prevents trivial brute-forcing of a single known email address.
- Note the Edge-runtime trap: if using `bcrypt` (native module) in Next.js Middleware, it fails to bundle for the Edge runtime. Either use `bcryptjs` (still check it against the current Edge runtime, as even pure-JS libraries have hit Edge bundling issues with Node APIs like `process.nextTick`) or do the actual password check in a Node-runtime route/Server Action and keep Middleware limited to just checking a session cookie's presence/validity.

**Warning signs:**
- Login logic lives only in a page component / client component, not enforced in middleware or server-side data access.
- Password comparison is a plain `===` against an env var.
- No limit on login attempts.
- Build fails or silently misbehaves when middleware imports a hashing library (Edge runtime incompatibility).

**Phase to address:**
Auth implementation phase (first phase, since everything else sits behind it). Treat "auth actually blocks data routes server-side" as an explicit acceptance check, not just "login page redirects correctly."

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|-----------------|------------------|
| Storing task data in a local JSON file instead of a real DB | No DB setup needed | Data loss on every redeploy/cold start; doesn't scale past one concurrent request | Never on Vercel — not even for a POC, since redeploys happen constantly during iteration |
| Writing uploaded photos to `/tmp` or local disk as "storage" | Looks like it works in one request | Files vanish; app appears randomly broken | Never — only acceptable as transient scratch space mid-request |
| Skipping EXIF-orientation handling in compression | Faster to ship | Real phone photos display sideways, hard to notice until real-world testing | Only if you've explicitly tested with real portrait phone photos and confirmed the chosen library handles it |
| Client-only route protection (hide nav link if not logged in) | Fast, simple | Data routes remain accessible to anyone who finds the URL | Never — always pair with server-side session check |
| Treating `<input type="datetime-local">` value as directly `Date`-parseable | Simple to write | Timezone-offset drift bugs that are hard to reproduce/debug later | Only if you build one shared parse/format utility and never call `new Date(rawValue)` ad hoc elsewhere |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|--------------|------------------|---------------------|
| Vercel Blob (or any object storage) | Uploading through the API route/Server Action body | Use client-side direct upload (`@vercel/blob/client`) so large files bypass the function's body-size limit entirely |
| Browser image-compression library | Assuming EXIF orientation and format handling "just works" for all sources | Check the library's current docs for orientation handling per format (JPEG vs PNG) and explicitly test with real phone-camera files |
| HEIC (iPhone) photos | Assuming `<img>`/canvas can decode HEIC like any other image | Detect HEIC and convert via a WASM decoder (e.g., `heic2any`) before any canvas-based processing, or explicitly reject with a clear message |
| `datetime-local` input | Parsing its value with `new Date(value)` and assuming consistent timezone behavior client vs. server | Use one explicit, tested local-time parse/format utility shared across form, list, and calendar |
| Calendar library (FullCalendar / react-big-calendar) | Setting a generic `color` field on event objects and assuming it renders as background in all cases, including overlaps | Use the library's specific per-event style hook (`eventPropGetter` for react-big-calendar; `backgroundColor`/`eventContent` for FullCalendar) and test overlapping-event scenarios |

## Performance Traps

Given this is a single-user POC, classic scale traps (pagination, indexing at volume, etc.) are not the priority. The traps that matter here are reliability traps, not performance-at-scale traps — covered above. One worth flagging:

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Loading full-resolution photos in the list/calendar view instead of compressed thumbnails | List/calendar feels slow once a handful of tasks have photos | Store (or generate) a smaller display-size variant separate from the "original" compressed upload, and use that in list/calendar views | Noticeable after a few dozen photo-bearing entries, even for one user |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Comparing plaintext password against an env var | Trivial credential exposure if env var leaks (logs, error messages, client bundle) | Hash the fixed password; never log credentials; never expose the password env var to the client bundle |
| No rate limiting on the login route | Public URL + fixed known email = brute-forceable | Add attempt throttling/lockout on the login route even though usage is single-user |
| Relying only on client-side route guarding | Data routes/API endpoints remain publicly readable | Enforce the session check server-side on every data-returning route/action |
| Storing uploaded photo URLs/blob access as fully public with guessable paths | Anyone with a URL can view task photos, even without logging in | Use unguessable (random, non-sequential) storage keys at minimum; consider signed/private URLs if photo content is sensitive |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|------------------|
| Datetime field defaults to "now" but silently resets if the form is left open a while before submit | User logs a task, but the saved time doesn't match when they actually did the work | Only prefill once on mount; don't re-trigger the default on every re-render, and make clear editing the field is expected/easy |
| No feedback during photo compression/upload (especially multiple photos) | User unsure if the app is frozen, may double-submit | Show per-photo compression/upload progress or at least a clear "saving..." state before allowing another submit |
| Type color picker allows duplicate/near-duplicate colors across types | Calendar becomes hard to read at a glance, defeating its purpose | Warn (not necessarily block) on very similar colors when creating/editing a type |
| Calendar view with many same-day entries all small and same-colored-cluster | Hard to distinguish individual tasks at a glance | Ensure day-cell click/expand shows the list of that day's tasks with titles, not just colored blocks |

## "Looks Done But Isn't" Checklist

- [ ] **Photo upload:** Works for one small JPEG from a laptop — verify with a multi-photo submission of real, uncompressed phone photos (including at least one HEIC and one portrait-orientation photo) on the actual deployed Vercel URL, not just local dev.
- [ ] **Auth:** Login page redirects when logged out — verify that hitting the task-data API/Server Action directly (e.g., via curl, no session cookie) is also rejected, not just the page.
- [ ] **Date/time:** Form prefill shows correct "now" — verify the value that ends up stored and then displayed in both list and calendar matches, including right after midnight and during a DST transition week if feasible to test.
- [ ] **Calendar colors:** Single event shows correct type color — verify with 2+ tasks of different types on the same day, and 2+ tasks of the same type on the same day.
- [ ] **Data persistence:** Task appears right after creation — verify it's still there after a fresh deploy (not just a page refresh), confirming storage is durable and not an in-memory/local-file artifact.
- [ ] **Type management:** New type with a color can be created — verify editing an existing type's color retroactively updates the color of already-logged tasks of that type in both list and calendar (or confirm/document if that's intentionally not the case).

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|----------------|------------------|
| Photos stored via function body / ephemeral disk, now discovered broken in prod | MEDIUM | Switch to direct-to-Blob client upload; re-upload any photos lost since affected tasks will need re-attachment (likely few, given POC/personal use) |
| Timestamps found to be off by a fixed offset across many entries | LOW-MEDIUM | Write a one-off migration script applying the consistent offset correction once the root cause (UTC vs local mis-parse) is identified and fixed going forward |
| EXIF orientation bug discovered after many photos already uploaded sideways | MEDIUM | Original EXIF is likely already lost post-compression; may require manual rotation fix per affected photo, or accept and fix only going forward |
| Calendar color API chosen turns out not to support needed per-event background styling | MEDIUM-HIGH | Isolated to the calendar view component if color logic was kept in a shared type→color utility; swapping libraries mainly means rewriting the calendar rendering layer, not the data model |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|-------------------|----------------|
| Function body-size limit on uploads | Infra/storage setup phase | Submit a multi-photo task from a real phone against the deployed Vercel URL; confirm no 413 |
| Ephemeral filesystem for photos/data | Infra/storage setup phase | Create a task, trigger a redeploy, confirm task and photo still present |
| EXIF orientation flip | Photo upload/compression phase | Upload a real portrait phone photo; confirm correct orientation in list and calendar |
| HEIC decode failure | Photo upload/compression phase | Upload an unconverted `.heic` file from an iPhone; confirm preview/compression succeeds or fails with a clear message |
| Datetime timezone drift | Task-form implementation phase | Log a task at a known time; confirm identical displayed time in form, list, and calendar |
| Calendar color override on overlap | Calendar view implementation phase | Create 2+ same-day tasks of different types; confirm distinct correct colors persist |
| Weak/incomplete single-password auth | Auth implementation phase | Attempt to access a data route/action without a session; confirm server-side rejection, not just UI hiding |

## Sources

- [Vercel: function_payload_too_large error doc](https://vercel.com/docs/errors/function_payload_too_large) — HIGH confidence, official
- [Vercel: how to bypass the body size limit for serverless functions](https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions) — HIGH confidence, official
- [Vercel: how to upload and store files with Vercel](https://vercel.com/kb/guide/how-to-upload-and-store-files-with-vercel) — HIGH confidence, official
- [Vercel: user-uploaded files — Sandbox and Blob guide](https://vercel.com/kb/guide/user-uploaded-files-vercel-sandbox-and-blob) — HIGH confidence, official
- [GitHub: vercel/community discussion #103 on exceeding size limits](https://github.com/vercel/community/discussions/103) — MEDIUM confidence, community
- [browser-image-compression GitHub issues #187, #153, #148](https://www.github.com/Donaldcwl/browser-image-compression/issues/187) — MEDIUM confidence, maintainer/issue-tracker statements
- [compressor.js GitHub issue #156 — EXIF orientation lost](https://www.github.com/fengyuanchen/compressorjs/issues/156) — MEDIUM confidence, issue tracker
- [WebKit Bugzilla — image-orientation CSS and PNG EXIF](https://bugs.webkit.org/show_bug.cgi?id=210021) — MEDIUM confidence, browser engine bug tracker
- [MDN: `<input type="datetime-local">`](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/datetime-local) — HIGH confidence, official
- [DEV Community: JS Date and datetime-local input handling](https://dev.to/mendyberger/input-and-js-dates-2lhc) — LOW-MEDIUM confidence, community blog, used only for well-known `Date` parsing behavior that's consistent with MDN
- [Bryntum: React FullCalendar vs Big Calendar comparison](https://bryntum.com/blog/react-fullcalendar-vs-big-calendar/) — MEDIUM confidence, vendor comparison (vendor is a competing calendar library, read with that bias in mind)
- [react-big-calendar README (unpkg)](https://unpkg.com/react-big-calendar@1.20.0/README.md) — MEDIUM-HIGH confidence, package docs
- [DEV Community: HEIC photo compression and browser decode failure](https://dev.to/pixsqueeze/i-built-a-js-image-compressor-that-actually-handles-iphone-heic-photos-15bm) — LOW-MEDIUM confidence, individual blog post
- [Prisma: file uploads disappear after redeploy](https://www.prisma.io/compute/file-uploads-disappear-after-redeploy) — MEDIUM confidence, vendor educational content, consistent with Vercel's own docs
- [Vercel Community: trouble fetching files from /tmp during ffmpeg process](https://community.vercel.com/t/trouble-fetching-files-from-tmp-directory-on-during-ffmpeg-process/2646) — MEDIUM confidence, official community forum
- [node.bcrypt.js GitHub issue #1017 / #979 — Edge runtime incompatibility](https://github-redirect.dependabot.com/kelektiv/node.bcrypt.js/issues/1017) — MEDIUM confidence, issue tracker
- [Vercel: Edge Runtime docs](https://vercel.com/docs/functions/runtimes/edge-runtime) — HIGH confidence, official
- [Auth0: Brute Force Protection docs](https://auth0.com/docs/secure/attack-protection/brute-force-protection) — HIGH confidence, official vendor security docs
- [OWASP WSTG: Testing for Weak Lock Out Mechanism](https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/04-Authentication_Testing/03-Testing_for_Weak_Lock_Out_Mechanism) — HIGH confidence, official OWASP
- [wisp.blog: Understanding Authentication Security — Server-side Checks in Next.js](https://www.wisp.blog/blog/understanding-authentication-security-server-side-checks-in-nextjs) — MEDIUM confidence, third-party blog, consistent with general Next.js auth guidance

---
*Pitfalls research for: single-user task-log web app (Next.js on Vercel), photo uploads, calendar view*
*Researched: 2026-12-13*
