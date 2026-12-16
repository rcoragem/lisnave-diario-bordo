import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { EntryForm } from "../entry-form";

export default async function NewEntryPage() {
  const supabase = await createClient();
  const [, { data: types }] = await Promise.all([
    requireSession(),
    supabase.from("types").select("id, name, color").is("deleted_at", null).order("name"),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Nova tarefa</h1>
      <EntryForm types={types ?? []} mode="create" />
    </div>
  );
}
