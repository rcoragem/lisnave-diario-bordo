import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { getProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";
import { getEntries } from "../entries/queries";
import { TypeFilter } from "../entries/type-filter";
import { CalendarViewClient } from "../calendar/calendar-view-client";
import { formatOccurredAt } from "@/lib/format-date";
import { UserPicker } from "./user-picker";
import { RoleForm } from "./role-form";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const claims = await requireSession();
  const profile = await getProfile(claims.sub as string);
  if (profile?.role !== "admin") redirect("/");

  const supabase = await createClient();
  const { data: users } = await supabase
    .from("profiles")
    .select("user_id, email, role")
    .order("email");

  const { as, type, view } = await searchParams;
  const selectedUserId = typeof as === "string" ? as : undefined;
  const typeId = typeof type === "string" ? type : undefined;
  const calendarView = view === "calendar";

  const entries = selectedUserId
    ? await getEntries({ userId: selectedUserId, typeId })
    : [];
  const { data: types } = await supabase.from("types").select("id, name").order("name");

  const baseParams = new URLSearchParams();
  if (selectedUserId) baseParams.set("as", selectedUserId);
  if (typeId) baseParams.set("type", typeId);
  const listHref = `/admin?${baseParams.toString()}`;
  baseParams.set("view", "calendar");
  const calendarHref = `/admin?${baseParams.toString()}`;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold">Tarefas por pessoa</h1>
        <div className="flex flex-wrap items-center gap-2">
          <UserPicker users={users ?? []} selected={selectedUserId} />
          {selectedUserId ? <TypeFilter types={types ?? []} selected={typeId} /> : null}
        </div>

        {selectedUserId ? (
          <>
            <nav className="flex gap-4 text-sm">
              <Link
                href={listHref}
                className={!calendarView ? "font-semibold text-blue-600" : "underline"}
              >
                Lista
              </Link>
              <Link
                href={calendarHref}
                className={calendarView ? "font-semibold text-blue-600" : "underline"}
              >
                Calendário
              </Link>
            </nav>

            {entries.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sem tarefas neste período.</p>
            ) : calendarView ? (
              <CalendarViewClient entries={entries} />
            ) : (
              <ul className="flex flex-col gap-2">
                {entries.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-2">
                    <span
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: entry.types?.color }}
                    />
                    <a href={`/entries/${entry.id}`} className="flex-1">
                      {entry.title}
                    </a>
                    <span className="text-sm text-muted-foreground">
                      {formatOccurredAt(entry.occurred_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Escolha uma pessoa para ver as tarefas.</p>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Utilizadores</h2>
        <ul className="flex flex-col gap-2">
          {(users ?? []).map((user) => (
            <li key={user.user_id} className="flex items-center gap-3">
              <span className="flex-1">{user.email}</span>
              <RoleForm
                userId={user.user_id}
                role={user.role}
                disabled={user.user_id === claims.sub}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
