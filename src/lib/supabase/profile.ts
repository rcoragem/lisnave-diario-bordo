import { createClient } from "./server";

export type Profile = { user_id: string; email: string; role: "admin" | "tecnico" };

export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("user_id, email, role")
    .eq("user_id", userId)
    .single();
  return data ?? null;
}
