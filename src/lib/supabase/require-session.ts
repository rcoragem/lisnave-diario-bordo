// lib/supabase/require-session.ts — pattern inferred from Supabase's stated
// guidance to prefer getClaims() over the session-cookie-only check
// (supabase.com/docs/guides/auth/server-side/nextjs);
// exact helper name/shape not published verbatim by Supabase — write once, reuse everywhere.
import { createClient } from "./server";
import { redirect } from "next/navigation";

export async function requireSession() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/login");
  }
  return data.claims;
}
