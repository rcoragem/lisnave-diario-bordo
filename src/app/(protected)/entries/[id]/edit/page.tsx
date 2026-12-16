import { notFound, redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { EntryForm } from "../../entry-form";

export default async function EditEntryPage({
  params,
}: PageProps<"/entries/[id]/edit">) {
  const { id } = await params;
  const supabase = await createClient();

  const [claims, { data: entry }, { data: types }] = await Promise.all([
    requireSession(),
    supabase
      .from("tasks")
      .select("id, title, type_id, description, occurred_at, photo_paths, user_id")
      .eq("id", id)
      .is("deleted_at", null)
      .single(),
    supabase.from("types").select("id, name, color").is("deleted_at", null).order("name"),
  ]);

  if (!entry) notFound();
  // RLS lets an admin read any tecnico's task (so the admin view can show
  // it), but editing stays owner-only -- send a non-owner straight back to
  // the read-only detail page instead of a form whose save would silently
  // affect zero rows under RLS.
  if (entry.user_id !== claims.sub) redirect(`/entries/${id}`);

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
