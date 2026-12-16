import Link from "next/link";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { deleteEntry } from "./entries/entry-actions";
import { getEntries } from "./entries/queries";
import { TypeFilter } from "./entries/type-filter";
import { Button } from "@/components/ui/button";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const claims = await requireSession();
  const { type } = await searchParams;
  const typeId = typeof type === "string" ? type : undefined;
  const entries = await getEntries({ userId: claims.sub as string, typeId });
  const supabase = await createClient();
  const { data: types } = await supabase.from("types").select("id, name").order("name");

  return (
    <div className="flex flex-col gap-4">
      <p>Sessão iniciada como {claims.email}</p>

      <nav className="flex items-center gap-4">
        <a href="/types" className="text-sm underline">
          Gerir types
        </a>
        <Link
          href="/entries/new"
          className="flex h-11 items-center rounded-md bg-blue-600 px-4 text-sm text-white hover:bg-blue-600/90"
        >
          Nova tarefa
        </Link>
        <TypeFilter types={types ?? []} selected={typeId} />
      </nav>

      <section className="mt-6">
        <h2 className="text-xl font-semibold">Tarefas</h2>

        {entries.length > 0 ? (
          <ul className="mt-4 flex flex-col gap-2">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2">
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.types?.color }}
                />
                <a href={`/entries/${entry.id}`} className="flex-1">
                  {entry.title}
                </a>
                <a href={`/entries/${entry.id}/edit`} className="text-sm underline">
                  Editar
                </a>
                <form action={deleteEntry}>
                  <input type="hidden" name="id" value={entry.id} />
                  <Button type="submit" variant="ghost" size="sm">
                    Apagar
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">Ainda não há tarefas.</p>
        )}
      </section>
    </div>
  );
}
