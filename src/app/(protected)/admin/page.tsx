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
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const claims = await requireSession();
  const [profile, { as, type, view }] = await Promise.all([
    getProfile(claims.sub as string),
    searchParams,
  ]);
  if (profile?.role !== "admin") redirect("/");

  const selectedUserId = typeof as === "string" ? as : undefined;
  const typeId = typeof type === "string" ? type : undefined;
  const calendarView = view === "calendar";

  const supabase = await createClient();
  const [{ data: users }, { data: types }, entries] = await Promise.all([
    supabase.from("profiles").select("user_id, email, role").order("email"),
    supabase.from("types").select("id, name").order("name"),
    selectedUserId ? getEntries({ userId: selectedUserId, typeId }) : Promise.resolve([]),
  ]);

  const baseParams = new URLSearchParams();
  if (selectedUserId) baseParams.set("as", selectedUserId);
  if (typeId) baseParams.set("type", typeId);
  const listHref = `/admin?${baseParams.toString()}`;
  baseParams.set("view", "calendar");
  const calendarHref = `/admin?${baseParams.toString()}`;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tarefas por pessoa</h1>
          <p className="text-sm text-muted-foreground">
            Consulte as tarefas registadas por qualquer utilizador.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <UserPicker users={users ?? []} selected={selectedUserId} />
          {selectedUserId ? <TypeFilter types={types ?? []} selected={typeId} /> : null}
        </div>

        {selectedUserId ? (
          <>
            <div className="inline-flex w-fit items-center gap-1 rounded-lg border bg-muted p-1">
              <Button asChild size="sm" variant={!calendarView ? "secondary" : "ghost"}>
                <Link href={listHref}>Lista</Link>
              </Button>
              <Button asChild size="sm" variant={calendarView ? "secondary" : "ghost"}>
                <Link href={calendarHref}>Calendário</Link>
              </Button>
            </div>

            {entries.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sem tarefas neste período.</p>
            ) : calendarView ? (
              <CalendarViewClient entries={entries} />
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>
                          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: entry.types?.color }}
                            />
                            {entry.types?.name}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Link href={`/entries/${entry.id}`} className="font-medium hover:underline">
                            {entry.title}
                          </Link>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatOccurredAt(entry.occurred_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Escolha uma pessoa para ver as tarefas.</p>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Utilizadores</h2>
          <p className="text-sm text-muted-foreground">Gira o papel de cada utilizador.</p>
        </div>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(users ?? []).map((user) => (
                <TableRow key={user.user_id}>
                  <TableCell className="font-medium">{user.email}</TableCell>
                  <TableCell>
                    <RoleForm
                      userId={user.user_id}
                      role={user.role}
                      disabled={user.user_id === claims.sub}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
