"use client";

import "react-big-calendar/lib/css/react-big-calendar.css";
import { Calendar, dateFnsLocalizer } from "react-big-calendar";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { pt } from "date-fns/locale";
import { useRouter } from "next/navigation";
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
  const events = entries.map((entry) => ({
    id: entry.id,
    title: entry.title,
    start: new Date(entry.occurred_at),
    end: new Date(entry.occurred_at),
    allDay: true,
    color: entry.types?.color ?? "#64748b",
  }));

  return (
    <Calendar
      localizer={localizer}
      culture="pt"
      events={events}
      views={["month"]}
      defaultView="month"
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
        noEventsInRange: "Sem tarefas neste período.",
      }}
    />
  );
}
