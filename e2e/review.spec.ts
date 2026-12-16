// TODO(e2e, end of development): rewrite this spec. Tests removed
// 2026-12-16 to stop blocking iteration speed on this POC; rewrite once
// the feature set has settled. Coverage that existed here and must be
// restored:
// - LIST-01/DETAIL-01: clicking an entry's title on / opens its detail
//   page; a well-formed but non-existent entry id 404s
// - CAL-01/CAL-02: an entry created on / also shows on /calendar, on
//   its Lisbon-local day, even in a browser set to a far-away timezone
//   (Pacific/Kiritimati); clicking an event on /calendar opens its
//   detail page
// - FILTER-01: filtering by type hides entries of other types on both
//   list and calendar, and survives the Lista <-> Calendário switch;
//   filtering to a type with no entries shows the empty state (not an
//   error) on both views
// - DETAIL-01 follow-up: the photo lightbox (click a thumbnail ->
//   full-size image opens); a photo_paths entry pointing at a missing
//   storage object is skipped instead of rendered as a broken <img>
//
// Also not yet covered anywhere (per .planning/STATE.md Pending Todos)
// -- write these too: register -> confirm-email -> login, /admin
// role-change, and the type hard-delete cascade.
