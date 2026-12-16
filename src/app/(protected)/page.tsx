import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { deleteEntry } from "./entries/entry-actions";
import { getEntries } from "./entries/queries";
import { TypeFilter } from "./entries/type-filter";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatOccurredAt } from "@/lib/format-date";

export default async function HomePage({ searchParams }: PageProps<"/">) {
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
          <h1 className="text-2xl font-semibold tracking-tight">Tarefas</h1>
          <p className="text-sm text-muted-foreground">Sessão iniciada como {claims.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <TypeFilter types={types ?? []} selected={typeId} />
          <Button asChild>
            <Link href="/entries/new">
              <Plus />
              Nova tarefa
            </Link>
          </Button>
        </div>
      </div>

      {entries.length > 0 ? (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Ações</span>
                </TableHead>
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
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="ghost" size="icon-sm">
                        <Link href={`/entries/${entry.id}/edit`} aria-label="Editar">
                          <Pencil />
                        </Link>
                      </Button>
                      <form action={deleteEntry}>
                        <input type="hidden" name="id" value={entry.id} />
                        <SubmitButton
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Apagar"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 />
                        </SubmitButton>
                      </form>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-16 text-center">
          <p className="text-sm text-muted-foreground">Ainda não há tarefas.</p>
        </div>
      )}
    </div>
  );
}
