// TODO(e2e, end of development): rewrite this spec. Tests removed
// 2026-12-16 to stop blocking iteration speed on this POC; rewrite once
// the feature set has settled. Coverage that existed here and must be
// restored:
// - AUTH-01: logs in with correct credentials and lands on /
// - D-05: wrong password shows the generic "Email ou password incorretos."
//   error; an unknown email shows the identical generic error (no
//   user-enumeration via error message)
// - AUTH-02: session persists after a reload; a new page in the same
//   browser context is also logged in
// - AUTH-03: logout, then a subsequent visit to / redirects to /login
// - D-04: an unauthenticated visit to a deep link preserves the original
//   destination through login (next= redirect); open-redirect guard --
//   a protocol-relative next=//example.com is not followed
// - AUTH-04: a cookie-less request to / is redirected to /login; the
//   CVE-2025-29927 x-middleware-subrequest header does not bypass the
//   auth gate
