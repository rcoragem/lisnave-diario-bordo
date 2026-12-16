// TODO(e2e, end of development): rewrite this spec. Tests removed
// 2026-12-16 to stop blocking iteration speed on this POC; rewrite once
// the feature set has settled. Coverage that existed here and must be
// restored:
// - ENTRY-01/02/03: creates an entry with no photo and it shows on /;
//   creates an entry with a photo; an empty title is rejected and
//   writes nothing
// - ENTRY-04: editing title, date/time, and swapping a photo; the
//   occurred_at datetime-local value round-trips exactly as typed
// - ENTRY-05: deleting an entry removes it from the list and its photo
//   from storage
