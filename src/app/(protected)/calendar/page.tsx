import { requireSession } from "@/lib/supabase/require-session";
import { getEntries } from "../entries/queries";
import { CalendarView } from "./calendar-view";

export default async function CalendarPage({
  searchParams,
}: PageProps<"/calendar">) {
  await requireSession();
  const { type } = await searchParams;
  const entries = await getEntries({ typeId: typeof type === "string" ? type : undefined });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Calendário</h1>
      <CalendarView entries={entries} />
    </div>
  );
}
