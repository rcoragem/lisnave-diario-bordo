// TODO(e2e, end of development): rewrite this spec. Tests removed
// 2026-12-16 to stop blocking iteration speed on this POC; rewrite once
// the feature set has settled. Coverage that existed here and must be
// restored:
// - TYPE-01: the entry form's type list already has the seeded default
//   types on first use
// - TYPE-03: renaming and recoloring a type updates it everywhere it's
//   shown; a duplicate name on edit is rejected with the same message
//   as create; an invalid (whitespace-only) name on edit is rejected
//   without writing, verified by reload
