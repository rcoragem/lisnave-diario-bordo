// Always formats in Europe/Lisbon wall-clock time, independent of the
// process's own TZ -- Vercel functions run in UTC, and Lisbon is UTC+1
// for about seven months a year (WEST), so formatting with the server's
// local time (as date-fns's `format` does) silently shows the wrong
// hour, and sometimes the wrong day, whenever the process TZ isn't
// already Europe/Lisbon.
const formatter = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatOccurredAt(iso: string): string {
  return formatter.format(new Date(iso));
}

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Lisbon",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

// Returns a Date whose LOCAL getters (getFullYear/getMonth/getDate/...)
// report Lisbon's wall-clock fields for this instant, regardless of the
// runtime's own TZ. react-big-calendar buckets an event onto a day using
// those local getters, so this is how the calendar is made to place an
// entry on the day the single fixed (Lisbon-based) user actually meant,
// independent of the viewing browser's or server's own TZ.
export function toLisbonWallClockDate(iso: string): Date {
  const parts = partsFormatter.formatToParts(new Date(iso));
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const hour = get("hour");
  return new Date(
    get("year"),
    get("month") - 1,
    get("day"),
    hour === 24 ? 0 : hour,
    get("minute"),
    get("second"),
  );
}
