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
  const supabase = await createClient();
  const [entries, { data: types }] = await Promise.all([
    getEntries({ userId: claims.sub as string, typeId }),
    supabase.from("types").select("id, name").order("name"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendário</h1>
          <p className="text-sm text-muted-foreground">
            Tarefas organizadas por dia, coloridas pelo seu type.
          </p>
        </div>
        <TypeFilter types={types ?? []} selected={typeId} />
      </div>
      {entries.length > 0 ? (
        <CalendarViewClient entries={entries} />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-16 text-center">
          <p className="text-sm text-muted-foreground">Sem tarefas neste período.</p>
        </div>
      )}
    </div>
  );
}
