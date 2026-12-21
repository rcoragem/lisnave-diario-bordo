import { cache } from "react";
import { createClient } from "./server";

export type Profile = {
  user_id: string;
  email: string;
  name: string | null;
  role: "admin" | "tecnico";
};

// The admin layout and the admin page both need this for the same
// request; cache() dedupes the two calls to one query.
export const getProfile = cache(async function getProfile(
  userId: string,
): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("user_id, email, name, role")
    .eq("user_id", userId)
    .single();
  return data ?? null;
});
