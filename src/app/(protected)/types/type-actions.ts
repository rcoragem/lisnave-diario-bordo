"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";

export type CreateTypeState = { error: string | null; ok: boolean };
export type EditTypeState = { error: string | null; ok: boolean };

const typeFieldsSchema = {
  name: z.string().trim().min(1).max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
};

const createTypeSchema = z.object(typeFieldsSchema);
const editTypeSchema = z.object({ id: z.uuid(), ...typeFieldsSchema });

export async function createType(
  _prev: CreateTypeState,
  formData: FormData,
): Promise<CreateTypeState> {
  await requireSession();

  const parsed = createTypeSchema.safeParse({
    name: formData.get("name"),
    color: formData.get("color"),
  });

  if (!parsed.success) {
    return { ok: false, error: "Nome ou cor inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("types").insert({
    name: parsed.data.name,
    color: parsed.data.color,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Já existe um type com esse nome." };
    }
    return { ok: false, error: "Não foi possível guardar. Tente novamente." };
  }

  revalidatePath("/types");
  return { ok: true, error: null };
}

export type DeleteTypeState = { error: string | null; ok: boolean };

export async function deleteType(
  _prev: DeleteTypeState,
  formData: FormData,
): Promise<DeleteTypeState> {
  await requireSession();

  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();

  // types.id is `on delete restrict` from tasks.type_id -- a hard delete
  // of the type must take its tasks (and their photos) with it first. RLS
  // only lets this delete the caller's own tasks, so if another tecnico
  // still has a task under this (shared, cross-user) type, the type
  // delete below hits the FK restrict and fails -- reported, not silent.
  const { data: tasks } = await supabase.from("tasks").select("photo_paths").eq("type_id", id);

  const photoPaths = (tasks ?? []).flatMap((task) => task.photo_paths ?? []);
  if (photoPaths.length > 0) {
    await supabase.storage.from("photos").remove(photoPaths);
  }
  if (tasks && tasks.length > 0) {
    await supabase.from("tasks").delete().eq("type_id", id);
  }

  const { error } = await supabase.from("types").delete().eq("id", id);
  if (error) {
    return {
      ok: false,
      error: "Não é possível apagar: outras pessoas ainda têm tarefas deste type.",
    };
  }

  revalidatePath("/types");
  revalidatePath("/");
  revalidatePath("/calendar");
  return { ok: true, error: null };
}

export async function editType(
  _prev: EditTypeState,
  formData: FormData,
): Promise<EditTypeState> {
  await requireSession();

  const parsed = editTypeSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    color: formData.get("color"),
  });

  if (!parsed.success) {
    return { ok: false, error: "Nome ou cor inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("types")
    .update({ name: parsed.data.name, color: parsed.data.color })
    .eq("id", parsed.data.id);

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Já existe um type com esse nome." };
    }
    return { ok: false, error: "Não foi possível guardar. Tente novamente." };
  }

  revalidatePath("/types");
  return { ok: true, error: null };
}
