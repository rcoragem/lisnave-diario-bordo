"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/supabase/profile";

export type UpdateRoleState = { error: string | null; ok: boolean };

const updateRoleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["admin", "tecnico"]),
});

export async function updateUserRole(
  _prev: UpdateRoleState,
  formData: FormData,
): Promise<UpdateRoleState> {
  const claims = await requireSession();
  const caller = await getProfile(claims.sub as string);
  if (caller?.role !== "admin") {
    return { ok: false, error: "Sem permissão." };
  }

  const parsed = updateRoleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Dados inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("user_id", parsed.data.userId);

  if (error) {
    return { ok: false, error: "Não foi possível guardar. Tente novamente." };
  }

  revalidatePath("/admin");
  return { ok: true, error: null };
}
