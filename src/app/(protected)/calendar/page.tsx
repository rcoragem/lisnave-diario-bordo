import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { getEntries } from "../entries/queries";
import { TypeFilter } from "../entries/type-filter";
import { CalendarViewClient } from "./calendar-view-client";

export default async function CalendarPage({
  searchParams,
}: PageProps<"/calendar">) {
  const claims = await requireSession();
  const { type } = await searchParams;
  const typeId = typeof type === "string" ? type : undefined;
  const entries = await getEntries({ userId: claims.sub as string, typeId });
  const supabase = await createClient();
  const { data: types } = await supabase.from("types").select("id, name").order("name");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Calendário</h1>
        <TypeFilter types={types ?? []} selected={typeId} />
      </div>
      {entries.length > 0 ? (
        <CalendarViewClient entries={entries} />
      ) : (
        <p className="text-sm text-muted-foreground">Sem tarefas neste período.</p>
      )}
    </div>
  );
}
