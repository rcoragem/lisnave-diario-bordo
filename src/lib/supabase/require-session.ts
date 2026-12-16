// lib/supabase/require-session.ts — pattern inferred from Supabase's stated
// guidance to prefer getClaims() over the session-cookie-only check
// (supabase.com/docs/guides/auth/server-side/nextjs);
// exact helper name/shape not published verbatim by Supabase — write once, reuse everywhere.
import { cache } from "react";
import { createClient } from "./server";
import { redirect } from "next/navigation";

// Every layout and page on a request calls this; cache() dedupes those
// calls to the one getClaims() round trip the request actually needs
// instead of one per caller.
export const requireSession = cache(async function requireSession() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/login");
  }
  return data.claims;
});
