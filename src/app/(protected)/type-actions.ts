"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";

export type CreateTypeState = { error: string | null; ok: boolean };

const createTypeSchema = z.object({
  name: z.string().trim().min(1).max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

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

  revalidatePath("/");
  return { ok: true, error: null };
}
