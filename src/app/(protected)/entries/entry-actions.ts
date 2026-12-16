"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";

export type EntryFormState = { error: string | null };

const GENERIC_ERROR = "Não foi possível guardar. Tente novamente.";
const INVALID_ERROR = "Dados inválidos. Verifique os campos.";

const entryFields = {
  title: z.string().trim().min(1).max(200),
  type_id: z.uuid(),
  description: z.string().trim().max(2000).optional().default(""),
  occurred_at: z.iso.datetime(),
  photo_paths: z.array(z.string().min(1)).max(10).optional().default([]),
};

const createEntrySchema = z.object(entryFields);
const updateEntrySchema = z.object({ id: z.uuid(), ...entryFields });

function readFields(formData: FormData) {
  return {
    title: formData.get("title"),
    type_id: formData.get("type_id"),
    description: formData.get("description") ?? "",
    occurred_at: formData.get("occurred_at"),
    photo_paths: formData.getAll("photo_paths").map(String).filter(Boolean),
  };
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

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert(parsed.data);
  if (error) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath("/");
  redirect("/");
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

  const supabase = await createClient();
  const { id, ...fields } = parsed.data;
  const { error } = await supabase.from("tasks").update(fields).eq("id", id);
  if (error) {
    return { error: GENERIC_ERROR };
  }

  const removedPaths = formData
    .getAll("removed_photo_paths")
    .map(String)
    .filter(Boolean);
  if (removedPaths.length > 0) {
    await supabase.storage.from("photos").remove(removedPaths);
  }

  revalidatePath("/");
  redirect("/");
}

export async function deleteEntry(formData: FormData): Promise<void> {
  await requireSession();

  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();
  // Soft delete: the row (and its photos) stay in place for recovery via
  // SQL if needed; the app just stops showing it (every query filters
  // deleted_at is null).
  await supabase.from("tasks").update({ deleted_at: new Date().toISOString() }).eq("id", id);

  revalidatePath("/");
}
