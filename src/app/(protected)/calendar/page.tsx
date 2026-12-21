import { requireSession } from "@/lib/supabase/require-session";
import { getProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";
import { getEntries } from "../entries/queries";
import { TypeFilter } from "../entries/type-filter";
import { UserPicker } from "../user-picker";
import { CalendarViewClient } from "./calendar-view-client";

export default async function CalendarPage({
  searchParams,
}: PageProps<"/calendar">) {
  const claims = await requireSession();
  const { type, as } = await searchParams;
  const typeId = typeof type === "string" ? type : undefined;

  const profile = await getProfile(claims.sub as string);
  const isAdmin = profile?.role === "admin";
  const selectedUserId = isAdmin && typeof as === "string" ? as : (claims.sub as string);

  const supabase = await createClient();
  const [entries, { data: types }, { data: users }] = await Promise.all([
    getEntries({ userId: selectedUserId, typeId }),
    supabase.from("types").select("id, name").is("deleted_at", null).order("name"),
    isAdmin
      ? supabase.from("profiles").select("user_id, email, name").order("email")
      : Promise.resolve({ data: null }),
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
        <div className="flex items-center gap-2">
          {isAdmin ? <UserPicker users={users ?? []} selected={selectedUserId} /> : null}
          <TypeFilter types={types ?? []} selected={typeId} />
        </div>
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
