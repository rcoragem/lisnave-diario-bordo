import { createClient } from "@/lib/supabase/server";

export type EntrySummary = {
  id: string;
  title: string;
  occurred_at: string;
  type_id: string;
  types: { name: string; color: string } | null;
};

export async function getEntries(opts: {
  userId: string;
  typeId?: string;
}): Promise<EntrySummary[]> {
  const supabase = await createClient();
  let query = supabase
    .from("tasks")
    .select("id, title, occurred_at, type_id, types(name, color)")
    .eq("user_id", opts.userId)
    .is("deleted_at", null)
    .order("occurred_at", { ascending: false });
  if (opts.typeId) {
    query = query.eq("type_id", opts.typeId);
  }
  const { data } = await query;
  return data ?? [];
}
