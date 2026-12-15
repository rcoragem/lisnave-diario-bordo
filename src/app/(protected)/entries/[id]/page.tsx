import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";

export default async function EntryDetailPage({
  params,
}: PageProps<"/entries/[id]">) {
  await requireSession();
  const { id } = await params;
  const supabase = await createClient();

  const { data: entry } = await supabase
    .from("tasks")
    .select("id, title, description, occurred_at, photo_paths, types(name, color)")
    .eq("id", id)
    .single();

  if (!entry) notFound();

  const photos = await Promise.all(
    entry.photo_paths.map(async (path) => {
      const { data } = await supabase.storage.from("photos").createSignedUrl(path, 3600);
      return { path, url: data?.signedUrl ?? "" };
    }),
  );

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
        <span>{format(new Date(entry.occurred_at), "dd/MM/yyyy HH:mm")}</span>
      </div>

      {entry.description ? (
        <p className="whitespace-pre-wrap">{entry.description}</p>
      ) : null}

      {photos.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {photos.map((photo) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={photo.path}
              src={photo.url}
              alt=""
              className="h-32 w-32 rounded-md object-cover"
            />
          ))}
        </div>
      ) : null}

      <div className="flex items-center gap-4">
        <a href={`/entries/${entry.id}/edit`} className="text-sm underline">
          Editar
        </a>
        <Link href="/" className="text-sm underline">
          Voltar à lista
        </Link>
      </div>
    </div>
  );
}
