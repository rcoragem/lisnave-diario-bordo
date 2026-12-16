import { notFound } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { isKind, KINDS } from "../../shared";
import { getFilterOptions, getNextEntryNumber } from "../../queries";
import { EntryForm } from "../../entry-form";

export default async function NewRegistoPage({ params }: PageProps<"/registos/[kind]/novo">) {
  const claims = await requireSession();
  const { kind: kindParam } = await params;
  if (!isKind(kindParam)) notFound();
  const kind = kindParam;

  const [{ sectors }, nextNumber] = await Promise.all([
    getFilterOptions(kind),
    getNextEntryNumber(kind),
  ]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-xl font-semibold">Novo registo — {KINDS[kind].label}</h1>
      <EntryForm
        kind={kind}
        mode="create"
        sectors={sectors}
        defaults={{ entry_number: nextNumber, technician: (claims.email as string) ?? "" }}
      />
    </div>
  );
}
