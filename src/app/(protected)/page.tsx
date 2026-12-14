import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { deleteEntry } from "./entries/entry-actions";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const claims = await requireSession();
  const supabase = await createClient();
  const { data: entries } = await supabase
    .from("tasks")
    .select("id, title, occurred_at, types(name, color)")
    .order("occurred_at", { ascending: false });

  return (
    <div className="flex flex-col gap-4">
      <p>Sessão iniciada como {claims.email}</p>

      <nav className="flex items-center gap-4">
        <a href="/types" className="text-sm underline">
          Gerir types
        </a>
        <a
          href="/entries/new"
          className="flex h-11 items-center rounded-md bg-blue-600 px-4 text-sm text-white hover:bg-blue-600/90"
        >
          Nova tarefa
        </a>
      </nav>

      <section className="mt-6">
        <h2 className="text-xl font-semibold">Tarefas</h2>

        {entries && entries.length > 0 ? (
          <ul className="mt-4 flex flex-col gap-2">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2">
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.types?.color }}
                />
                <span className="flex-1">{entry.title}</span>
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
