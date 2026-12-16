"use client";

import "react-big-calendar/lib/css/react-big-calendar.css";
import { Calendar, dateFnsLocalizer } from "react-big-calendar";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { pt } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { toLisbonWallClockDate } from "@/lib/format-date";
import type { EntrySummary } from "../entries/queries";

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { locale: pt }),
  getDay,
  locales: { pt },
});

export function CalendarView({ entries }: { entries: EntrySummary[] }) {
  const router = useRouter();
  const events = entries.map((entry) => {
    const start = toLisbonWallClockDate(entry.occurred_at);
    return {
      id: entry.id,
      title: entry.title,
      start,
      end: start,
      allDay: true,
      color: entry.types?.color ?? "#64748b",
    };
  });

  return (
    <Calendar
      localizer={localizer}
      culture="pt"
      events={events}
      views={["month"]}
      defaultView="month"
      getNow={() => toLisbonWallClockDate(new Date().toISOString())}
      style={{ height: 600 }}
      eventPropGetter={(event) => ({
        style: { backgroundColor: event.color, color: "#fff" },
      })}
      onSelectEvent={(event) => router.push(`/entries/${event.id}`)}
      messages={{
        today: "Hoje",
        previous: "Anterior",
        next: "Seguinte",
        month: "Mês",
      }}
    />
  );
}
