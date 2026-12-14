"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function logout(): Promise<void> {
  const supabase = await createClient();
  // scope "local" ends only this browser's session; other devices stay signed in.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
