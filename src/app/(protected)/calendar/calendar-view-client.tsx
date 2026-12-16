"use client";

import dynamic from "next/dynamic";
import type { EntrySummary } from "../entries/queries";

// react-big-calendar's month grid (which day a point-in-time event lands
// on, which cell is "today") is computed from Date objects read in the
// server's own TZ during SSR. Vercel functions run in UTC; Lisbon is
// UTC+1 for about seven months a year, so an entry logged between
// midnight and 1am local can SSR into a different day cell than the one
// the browser hydrates into, causing a hydration mismatch. Rendering
// client-only sidesteps it entirely -- there is exactly one render, in
// the browser's own local time.
const CalendarView = dynamic(() => import("./calendar-view").then((m) => m.CalendarView), {
  ssr: false,
});

export function CalendarViewClient({ entries }: { entries: EntrySummary[] }) {
  return <CalendarView entries={entries} />;
}
