"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { isKind, KINDS, STATUSES, type Kind } from "./shared";

export type EntryFormState = { error: string | null };

const GENERIC_ERROR = "Não foi possível guardar. Tente novamente.";
const INVALID_ERROR = "Dados inválidos. Verifique os campos.";

const kindSchema = z.string().refine(isKind, { message: "Tipo de registo inválido" });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const entryFields = {
  kind: kindSchema,
  entry_number: z.string().trim().min(1).max(50),
  started_at: z.iso.date(),
  technician: z.string().trim().min(1).max(200),
  sector: z.string().trim().min(1).max(200),
  location: optionalText(500),
  organ: optionalText(500),
  equipment: optionalText(500),
  description: z.string().trim().min(1).max(5000),
  proposed_fix: optionalText(5000),
  status: z.enum(STATUSES),
  implemented_fix: optionalText(5000),
  photo_paths: z.array(z.string().min(1)).max(10).optional().default([]),
};

const createEntrySchema = z.object(entryFields);
const updateEntrySchema = z.object({ id: z.uuid(), ...entryFields });

function readFields(formData: FormData) {
  return {
    kind: formData.get("kind"),
    entry_number: formData.get("entry_number"),
    started_at: formData.get("started_at"),
    technician: formData.get("technician"),
    sector: formData.get("sector"),
    location: formData.get("location") ?? "",
    organ: formData.get("organ") ?? "",
    equipment: formData.get("equipment") ?? "",
    description: formData.get("description"),
    proposed_fix: formData.get("proposed_fix") ?? "",
    status: formData.get("status"),
    implemented_fix: formData.get("implemented_fix") ?? "",
    photo_paths: formData.getAll("photo_paths").map(String).filter(Boolean),
  };
}

function backPath(kind: Kind, id?: string) {
  return id ? `/registos/${kind}/${id}` : `/registos/${kind}`;
}

export async function createEntry(
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  await requireSession();

  const parsed = createEntrySchema.safeParse(readFields(formData));
  if (!parsed.success) {
    return { error: INVALID_ERROR };
  }

  const { kind, ...fields } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(KINDS[kind].entryTable)
    .insert(fields)
    .select("id")
    .single();
  if (error || !data) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath(`/registos/${kind}`);
  redirect(`/registos/${kind}/${data.id}`);
}

export async function updateEntry(
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  await requireSession();

  const parsed = updateEntrySchema.safeParse({
    id: formData.get("id"),
    ...readFields(formData),
  });
  if (!parsed.success) {
    return { error: INVALID_ERROR };
  }

  const { id, kind, ...fields } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from(KINDS[kind].entryTable).update(fields).eq("id", id);
  if (error) {
    return { error: GENERIC_ERROR };
  }

  const removedPaths = formData
    .getAll("removed_photo_paths")
    .map(String)
    .filter(Boolean);
  if (removedPaths.length > 0) {
    await supabase.storage.from("registos-photos").remove(removedPaths);
  }

  revalidatePath(`/registos/${kind}`);
  redirect(backPath(kind, id));
}

const updateStatusSchema = z.object({
  kind: kindSchema,
  id: z.uuid(),
  status: z.enum(STATUSES),
});

export async function updateEntryStatus(
  kind: string,
  id: string,
  status: string,
): Promise<{ error: string | null }> {
  await requireSession();

  const parsed = updateStatusSchema.safeParse({ kind, id, status });
  if (!parsed.success) {
    return { error: INVALID_ERROR };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from(KINDS[parsed.data.kind].entryTable)
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);
  if (error) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath(`/registos/${parsed.data.kind}`);
  return { error: null };
}

export async function deleteEntry(formData: FormData): Promise<void> {
  await requireSession();

  const kind = kindSchema.parse(formData.get("kind"));
  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();
  // Soft delete: the row (and its photos) stay in place for recovery via
  // SQL if needed; the app just stops showing it (every query filters
  // deleted_at is null).
  await supabase
    .from(KINDS[kind].entryTable)
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath(`/registos/${kind}`);
  redirect(`/registos/${kind}`);
}

const addUpdateSchema = z.object({
  kind: kindSchema,
  entry_id: z.uuid(),
  note: z.string().trim().min(1).max(2000),
});

export async function addUpdate(
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  await requireSession();

  const parsed = addUpdateSchema.safeParse({
    kind: formData.get("kind"),
    entry_id: formData.get("entry_id"),
    note: formData.get("note"),
  });
  if (!parsed.success) {
    return { error: INVALID_ERROR };
  }

  const { kind, entry_id, note } = parsed.data;
  const supabase = await createClient();
  const { count } = await supabase
    .from(KINDS[kind].updatesTable)
    .select("id", { count: "exact", head: true })
    .eq("entry_id", entry_id);

  const { error } = await supabase
    .from(KINDS[kind].updatesTable)
    .insert({ entry_id, note, position: (count ?? 0) + 1 });
  if (error) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath(`/registos/${kind}/${entry_id}`);
  return { error: null };
}
