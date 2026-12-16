import { test } from "node:test";
import assert from "node:assert/strict";
import { formatOccurredAt, toLisbonWallClockDate } from "./format-date.ts";

test("formats an instant in Europe/Lisbon wall-clock time regardless of the server process's own TZ", () => {
  // 2026-07-15T23:30:00Z is 2026-07-16T00:30 in Lisbon (WEST, UTC+1 in
  // summer) -- a server that formats in its own TZ (UTC on Vercel) would
  // show 23:30 on the 15th, a full day off from what the user who logged
  // this entry at 00:30 local time actually meant.
  const result = formatOccurredAt("2026-07-15T23:30:00.000Z");
  assert.equal(result, "16/07/2026, 00:30");
});

test("Portugal is on WET (UTC+0) in winter, so a UTC instant matches wall-clock time", () => {
  const result = formatOccurredAt("2026-12-15T23:30:00.000Z");
  assert.equal(result, "15/12/2026, 23:30");
});

test("toLisbonWallClockDate's local getters report Lisbon's wall-clock fields regardless of the process's own TZ", () => {
  // Same instant as the first test above: 2026-07-15T23:30:00Z is
  // 2026-07-16T00:30 in Lisbon. A calendar widget (react-big-calendar)
  // buckets events onto a day using a Date's own LOCAL getters -- so to
  // make it bucket by Lisbon's day regardless of which TZ the browser
  // viewing the page happens to be in, the Date object itself must carry
  // Lisbon's wall-clock fields as its local fields.
  const date = toLisbonWallClockDate("2026-07-15T23:30:00.000Z");
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 6); // 0-indexed: July
  assert.equal(date.getDate(), 16);
  assert.equal(date.getHours(), 0);
  assert.equal(date.getMinutes(), 30);
});
