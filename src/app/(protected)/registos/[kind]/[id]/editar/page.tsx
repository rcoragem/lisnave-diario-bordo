import { notFound } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { isKind, KINDS } from "../../../shared";
import { getEntry, getFilterOptions } from "../../../queries";
import { EntryForm } from "../../../entry-form";

export default async function EditRegistoPage({ params }: PageProps<"/registos/[kind]/[id]/editar">) {
  await requireSession();
  const { kind: kindParam, id } = await params;
  if (!isKind(kindParam)) notFound();
  const kind = kindParam;

  const [entry, { sectors }] = await Promise.all([getEntry(kind, id), getFilterOptions(kind)]);
  if (!entry) notFound();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-xl font-semibold">
        Editar {KINDS[kind].shortLabel} {entry.entry_number}
      </h1>
      <EntryForm kind={kind} mode="edit" sectors={sectors} entry={entry} />
    </div>
  );
}
