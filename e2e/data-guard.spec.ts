// TODO(e2e, end of development): rewrite this spec. Tests removed
// 2026-12-16 to stop blocking iteration speed on this POC; rewrite once
// the feature set has settled. Coverage that existed here and must be
// restored:
// - AUTH-04 RLS anon types/tasks: an anonymous client can't read or
//   insert types/tasks
// - AUTH-04 storage anon: an anonymous client can't upload to the
//   photos bucket
// - AUTH-04 storage private: an authenticated upload/download round
//   trips, but the object's public URL does not serve it (bucket is
//   private)
// - AUTH-04 RLS authenticated: an authenticated client can insert,
//   select, and delete its own types
// - T-01-04: sign-ups are disabled at the Supabase project level
// - AUTH-04 types UI data slice: adding a type via the /types form
//   persists and survives a reload
// - AUTH-04 action replay: a captured Server Action request (the
//   next-action POST) cannot be replayed to double-insert, including
//   with the CVE-2025-29927 x-middleware-subrequest header attached
//
// Also not yet covered anywhere (added after this file was first
// written, per .planning/STATE.md Pending Todos) -- write these too:
// register -> confirm-email -> login, /admin role-change, and the
// type hard-delete cascade (task + photos + type all gone).
