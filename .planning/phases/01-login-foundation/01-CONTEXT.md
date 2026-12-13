# Phase 1: Login & Foundation - Context

**Gathered:** 2026-12-13
**Status:** Ready for planning

<domain>
## Phase Boundary

User can log into the private app with a fixed email/password, stay logged in across refresh, log out, and every data-mutating action is rejected server-side when there's no valid session — not just hidden by the UI. The data model and photo storage are wired and durable underneath (even though the write/read UI for entries comes in Phases 2-3).

</domain>

<decisions>
## Implementation Decisions

### Auth mechanism
- **D-01:** Use Supabase Auth (email + password) for the fixed login, not a custom env-var credential check. The user (rodrigo.coragem9@gmail.com) is a real Supabase Auth user. Rationale: Supabase is already the stack for DB + storage (per PROJECT.md decision), so reusing its auth avoids a separate custom session/cookie implementation.
- **D-02:** Server-side session checks must exist on every data-mutating Server Action / route, not only in middleware (per PITFALLS.md: middleware-only gating is bypassable — CVE-2025-29927). This applies starting Phase 1 and must be followed by Phases 2-3 as well.

### Session duration
- **D-03:** Use Supabase's default session/refresh-token behavior (long-lived with automatic refresh) rather than a custom short expiry. This is a personal app — the user should not need to re-login frequently.

### Protected route behavior
- **D-04:** Unauthenticated access to any protected route redirects to `/login`. After successful login, the user is returned to the page they originally requested (not always to a fixed default page). If there was no original destination, land on the default view (list).

### Login failure handling
- **D-05:** Show a generic error message on failed login (do not reveal whether the email or the password was wrong). No custom rate-limiting/lockout for this POC — rely on Supabase Auth's built-in protections. Can be revisited if abuse is ever observed (single-user app, low risk).

### Claude's Discretion
- Exact wording of the generic login error message.
- Whether the post-login redirect uses a query param (`?next=`) or another mechanism — implementation detail, not user-facing behavior.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project scope & decisions
- `.planning/PROJECT.md` — Core value, v1 requirements, and the Vercel+Supabase stack decision (overrides research's original Neon/Drizzle/iron-session recommendation)
- `.planning/REQUIREMENTS.md` — AUTH-01..04 definitions, traceability to Phase 1

### Research (stack choice predates the Vercel+Supabase decision — read with that in mind)
- `.planning/research/STACK.md` — Original stack research (Neon/Drizzle/iron-session); superseded on DB/auth/storage choice by the Supabase decision in PROJECT.md, but still useful for framework/form/calendar-library parts relevant to later phases
- `.planning/research/ARCHITECTURE.md` — Server Actions as sole data boundary, auth pattern (session check in Server Components/Actions/Route Handlers, not just middleware), build-order rationale
- `.planning/research/PITFALLS.md` — CVE-2025-29927 (middleware-only auth bypass), weak single-password auth pitfalls, ephemeral filesystem pitfall (use real DB/storage from day one, relevant to "durable" in this phase's goal)
- `.planning/research/SUMMARY.md` — Synthesized roadmap implications and open flags

No external specs/ADRs beyond the project's own planning docs.

</canonical_refs>

<code_context>
## Existing Code Insights

Greenfield project — no existing code, no codebase maps. Nothing to reuse yet; this phase establishes the foundation other phases build on.

</code_context>

<specifics>
## Specific Ideas

- Single real Supabase Auth user, created for rodrigo.coragem9@gmail.com, rather than a hardcoded credential pair in env vars.
- "Durable" in this phase's goal means: real Supabase Postgres DB and real Supabase Storage bucket wired up now (even if entries/types tables and upload UI land in Phase 2), not a temporary/local stand-in that would need to be replaced later.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 1-Login & Foundation*
*Context gathered: 2026-12-13*
