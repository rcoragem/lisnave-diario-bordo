"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type RegisterState = { error: string | null; success: boolean };

const GENERIC_ERROR = "Não foi possível criar a conta. Tente novamente.";

const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    email: z.email(),
    password: z.string().min(6).max(256),
    confirmPassword: z.string().min(6).max(256),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As passwords não coincidem.",
    path: ["confirmPassword"],
  });

export async function register(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? GENERIC_ERROR;
    return { success: false, error: message };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { name: parsed.data.name } },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { success: false, error: "Já existe uma conta com esse email." };
    }
    return { success: false, error: GENERIC_ERROR };
  }

  return { success: true, error: null };
}
