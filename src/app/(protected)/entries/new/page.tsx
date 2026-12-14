import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { EntryForm } from "../entry-form";

export default async function NewEntryPage() {
  await requireSession();
  const supabase = await createClient();
  const { data: types } = await supabase.from("types").select("id, name, color").order("name");

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Nova tarefa</h1>
      <EntryForm types={types ?? []} mode="create" />
    </div>
  );
}
