import { redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { isSuperadmin } from "@/lib/superadmin";
import { displayName } from "@/lib/display-name";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { TableFilter } from "./table-filter";
import { tableLabel } from "./tables";
import { diffRows, summarize } from "./diff";

const ACTION_STYLES: Record<string, string> = {
  INSERT: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  UPDATE: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  DELETE: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
};

export default async function AuditoriaPage({ searchParams }: PageProps<"/admin/auditoria">) {
  const claims = await requireSession();
  if (!isSuperadmin(claims.email as string)) redirect("/");

  const { table } = await searchParams;
  const tableName = typeof table === "string" ? table : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("audit_log")
    .select("id, table_name, record_id, action, changed_by, changed_at, old_data, new_data")
    .order("changed_at", { ascending: false })
    .limit(200);
  if (tableName) query = query.eq("table_name", tableName);

  const [{ data: logs }, { data: profiles }] = await Promise.all([
    query,
    supabase.from("profiles").select("user_id, email, name"),
  ]);

  const nameByUserId = new Map((profiles ?? []).map((p) => [p.user_id, displayName(p)]));

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Auditoria</h1>
        <p className="text-sm text-muted-foreground">
          Histórico de todas as alterações (quem, quando, o quê). Visível só para ti.
        </p>
      </div>

      <TableFilter selected={tableName} />

      {logs && logs.length > 0 ? (
        <div className="rounded-lg border">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead className="w-36">Data/Hora</TableHead>
                <TableHead className="w-44">Tabela</TableHead>
                <TableHead className="w-24">Ação</TableHead>
                <TableHead className="w-48">Quem</TableHead>
                <TableHead>Alteração</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => {
                const changes = diffRows(
                  log.old_data as Record<string, unknown> | null,
                  log.new_data as Record<string, unknown> | null,
                );
                return (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(log.changed_at).toLocaleString("pt-PT")}
                    </TableCell>
                    <TableCell className="truncate text-sm">
                      {tableLabel(log.table_name)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={ACTION_STYLES[log.action] ?? ""}>
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="truncate text-sm">
                      {log.changed_by ? (nameByUserId.get(log.changed_by) || log.changed_by) : "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      <p className="text-muted-foreground">
                        {summarize(
                          log.action,
                          log.old_data as Record<string, unknown> | null,
                          log.new_data as Record<string, unknown> | null,
                        )}
                      </p>
                      {changes.length > 0 ? (
                        <ul className="mt-1 flex flex-col gap-0.5">
                          {changes.map((change) => (
                            <li key={change.key} className="text-xs text-muted-foreground">
                              <span className="font-medium">{change.key}</span>: {change.from} →{" "}
                              {change.to}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-16 text-center">
          <p className="text-sm text-muted-foreground">Sem alterações registadas.</p>
        </div>
      )}
    </section>
  );
}
