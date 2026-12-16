import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { requireSession } from "@/lib/supabase/require-session";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { isKind, KINDS } from "../../shared";
import { getEntry, getSignedPhotoUrls, getUpdates } from "../../queries";
import { deleteEntry } from "../../actions";
import { StatusBadge } from "../../status-badge";
import { AddUpdateForm } from "../../add-update-form";
import { PhotoGallery } from "@/components/photo-gallery";

export default async function RegistoDetailPage({ params }: PageProps<"/registos/[kind]/[id]">) {
  await requireSession();
  const { kind: kindParam, id } = await params;
  if (!isKind(kindParam)) notFound();
  const kind = kindParam;

  const [entry, updates] = await Promise.all([getEntry(kind, id), getUpdates(kind, id)]);
  if (!entry) notFound();

  const photos = await getSignedPhotoUrls(entry.photo_paths);

  const fields: Array<[string, string | null]> = [
    ["Local", entry.location],
    ["Órgão", entry.organ],
    ["Equipamento", entry.equipment],
  ];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">
            {KINDS[kind].shortLabel} {entry.entry_number}
          </h1>
          <p className="text-sm text-muted-foreground">
            {entry.technician} · {new Date(entry.started_at).toLocaleDateString("pt-PT")}
          </p>
        </div>
        <StatusBadge status={entry.status} />
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg border p-4 text-sm">
        <div className="col-span-2">
          <span className="font-semibold">Setor: </span>
          {entry.sector}
        </div>
        {fields.map(([label, value]) =>
          value ? (
            <div key={label}>
              <span className="font-semibold">{label}: </span>
              {value}
            </div>
          ) : null,
        )}
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">Descrição</h2>
        <p className="whitespace-pre-wrap text-sm">{entry.description}</p>
      </div>

      {entry.proposed_fix ? (
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">Medida corretiva proposta</h2>
          <p className="whitespace-pre-wrap text-sm">{entry.proposed_fix}</p>
        </div>
      ) : null}

      {entry.implemented_fix ? (
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">Medida corretiva implementada</h2>
          <p className="whitespace-pre-wrap text-sm">{entry.implemented_fix}</p>
        </div>
      ) : null}

      <PhotoGallery photos={photos} />

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">Atualizações</h2>
        {updates.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {updates.map((update) => (
              <li key={update.id} className="rounded-md border bg-muted/30 p-3 text-sm">
                <p className="whitespace-pre-wrap">{update.note}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(update.created_at).toLocaleDateString("pt-PT")}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">Ainda sem atualizações.</p>
        )}
        <AddUpdateForm kind={kind} entryId={entry.id} />
      </div>

      <div className="flex items-center gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={`/registos/${kind}/${entry.id}/editar`}>
            <Pencil />
            Editar
          </Link>
        </Button>
        <form action={deleteEntry}>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={entry.id} />
          <SubmitButton
            variant="outline"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 />
            Apagar
          </SubmitButton>
        </form>
        <Button asChild variant="ghost" size="sm" className="ml-auto">
          <Link href={`/registos/${kind}`}>Voltar à lista</Link>
        </Button>
      </div>
    </div>
  );
}
