import { notFound } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { EntryForm } from "../../entry-form";

export default async function EditEntryPage({
  params,
}: PageProps<"/entries/[id]/edit">) {
  await requireSession();
  const { id } = await params;
  const supabase = await createClient();

  const { data: entry } = await supabase
    .from("tasks")
    .select("id, title, type_id, description, occurred_at, photo_paths")
    .eq("id", id)
    .single();

  if (!entry) notFound();

  const { data: types } = await supabase.from("types").select("id, name, color").order("name");

  const existingPhotos = await Promise.all(
    entry.photo_paths.map(async (path) => {
      const { data } = await supabase.storage.from("photos").createSignedUrl(path, 3600);
      return { path, url: data?.signedUrl ?? "" };
    }),
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Editar tarefa</h1>
      <EntryForm types={types ?? []} mode="edit" entry={entry} existingPhotos={existingPhotos} />
    </div>
  );
}
