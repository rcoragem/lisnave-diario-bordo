import { notFound } from "next/navigation";
import Link from "next/link";
import { formatOccurredAt } from "@/lib/format-date";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { PhotoGallery } from "@/components/photo-gallery";

export default async function EntryDetailPage({
  params,
}: PageProps<"/entries/[id]">) {
  const { id } = await params;
  const supabase = await createClient();

  const [claims, { data: entry }] = await Promise.all([
    requireSession(),
    supabase
      .from("tasks")
      .select("id, title, description, occurred_at, photo_paths, user_id, types(name, color)")
      .eq("id", id)
      .is("deleted_at", null)
      .single(),
  ]);

  if (!entry) notFound();

  const signedPhotos = await Promise.all(
    entry.photo_paths.map(async (path) => {
      const { data } = await supabase.storage.from("photos").createSignedUrl(path, 3600);
      return data ? { path, url: data.signedUrl } : null;
    }),
  );
  // A path can point at a storage object that no longer exists (an
  // interrupted upload from before this one's Server Action existed, or
  // manual test data) -- createSignedUrl then returns no data. Skip it
  // rather than rendering a broken/blank <img>.
  const photos = signedPhotos.filter((photo) => photo !== null);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">{entry.title}</h1>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span
          className="size-3 shrink-0 rounded-full"
          style={{ backgroundColor: entry.types?.color }}
        />
        <span>{entry.types?.name}</span>
        <span>·</span>
        <span>{formatOccurredAt(entry.occurred_at)}</span>
      </div>

      {entry.description ? (
        <p className="whitespace-pre-wrap">{entry.description}</p>
      ) : null}

      <PhotoGallery photos={photos} />

      <div className="flex items-center gap-4">
        {entry.user_id === claims.sub ? (
          <a href={`/entries/${entry.id}/edit`} className="text-sm underline">
            Editar
          </a>
        ) : null}
        <Link href="/" className="text-sm underline">
          Voltar à lista
        </Link>
      </div>
    </div>
  );
}
