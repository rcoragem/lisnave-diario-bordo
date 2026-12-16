import { createClient } from "@/lib/supabase/server";
import { KINDS, type Kind } from "./shared";

export type EntrySummary = {
  id: string;
  entry_number: string;
  started_at: string;
  technician: string;
  sector: string;
  location: string | null;
  equipment: string | null;
  organ: string | null;
  status: string;
};

export type EntryDetail = EntrySummary & {
  description: string;
  proposed_fix: string | null;
  implemented_fix: string | null;
  photo_paths: string[];
  created_by_user_id: string | null;
  created_at: string;
};

export type UpdateNote = {
  id: string;
  position: number;
  note: string;
  created_by_user_id: string | null;
  created_at: string;
};

const SUMMARY_COLUMNS =
  "id, entry_number, started_at, technician, sector, location, equipment, organ, status";
const DETAIL_COLUMNS = `${SUMMARY_COLUMNS}, description, proposed_fix, implemented_fix, photo_paths, created_by_user_id, created_at`;

export async function getEntries(
  kind: Kind,
  filters: { status?: string; sector?: string; year?: string; technician?: string },
): Promise<EntrySummary[]> {
  const supabase = await createClient();
  let query = supabase
    .from(KINDS[kind].entryTable)
    .select(SUMMARY_COLUMNS)
    .is("deleted_at", null)
    .order("started_at", { ascending: false });

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.sector) query = query.eq("sector", filters.sector);
  if (filters.technician) query = query.ilike("technician", `%${filters.technician}%`);
  if (filters.year) {
    query = query
      .gte("started_at", `${filters.year}-01-01`)
      .lt("started_at", `${Number(filters.year) + 1}-01-01`);
  }

  const { data } = await query;
  return data ?? [];
}

export async function getEntry(kind: Kind, id: string): Promise<EntryDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from(KINDS[kind].entryTable)
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .is("deleted_at", null)
    .single();
  return data ?? null;
}

export async function getSignedPhotoUrls(
  paths: string[],
): Promise<{ path: string; url: string }[]> {
  if (paths.length === 0) return [];
  const supabase = await createClient();
  const signed = await Promise.all(
    paths.map(async (path) => {
      const { data } = await supabase.storage.from("registos-photos").createSignedUrl(path, 3600);
      return data ? { path, url: data.signedUrl } : null;
    }),
  );
  return signed.filter((photo) => photo !== null);
}

export async function getUpdates(kind: Kind, entryId: string): Promise<UpdateNote[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from(KINDS[kind].updatesTable)
    .select("id, position, note, created_by_user_id, created_at")
    .eq("entry_id", entryId)
    .order("position", { ascending: true });
  return data ?? [];
}

export async function getFilterOptions(
  kind: Kind,
): Promise<{ sectors: string[]; years: number[] }> {
  const supabase = await createClient();
  const { data } = await supabase
    .from(KINDS[kind].entryTable)
    .select("sector, started_at")
    .is("deleted_at", null);
  const sectors = Array.from(new Set((data ?? []).map((r) => r.sector))).sort();
  const years = Array.from(
    new Set((data ?? []).map((r) => new Date(r.started_at).getFullYear())),
  ).sort((a, b) => b - a);
  return { sectors, years };
}

export async function getNextEntryNumber(kind: Kind): Promise<string> {
  const year = new Date().getFullYear();
  const supabase = await createClient();
  const { count } = await supabase
    .from(KINDS[kind].entryTable)
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null)
    .gte("started_at", `${year}-01-01`)
    .lt("started_at", `${year + 1}-01-01`);
  const next = (count ?? 0) + 1;
  return `${String(next).padStart(2, "0")}/${year}`;
}

export type ExportRow = EntryDetail & { updates: string[] };

export async function getEntriesForExport(kind: Kind): Promise<ExportRow[]> {
  const supabase = await createClient();
  const [{ data: entries }, { data: updates }] = await Promise.all([
    supabase
      .from(KINDS[kind].entryTable)
      .select(DETAIL_COLUMNS)
      .is("deleted_at", null)
      .order("started_at", { ascending: true }),
    supabase
      .from(KINDS[kind].updatesTable)
      .select("entry_id, position, note")
      .order("position", { ascending: true }),
  ]);

  const notesByEntry = new Map<string, string[]>();
  for (const update of updates ?? []) {
    const list = notesByEntry.get(update.entry_id) ?? [];
    list.push(update.note);
    notesByEntry.set(update.entry_id, list);
  }

  return (entries ?? []).map((entry) => ({
    ...entry,
    updates: notesByEntry.get(entry.id) ?? [],
  }));
}

export async function getStats(kind: Kind) {
  const supabase = await createClient();
  const { data } = await supabase
    .from(KINDS[kind].entryTable)
    .select("status, sector, started_at")
    .is("deleted_at", null);
  const rows = data ?? [];

  const byStatus = new Map<string, number>();
  const bySector = new Map<string, number>();
  const byYear = new Map<number, number>();

  for (const row of rows) {
    byStatus.set(row.status, (byStatus.get(row.status) ?? 0) + 1);
    bySector.set(row.sector, (bySector.get(row.sector) ?? 0) + 1);
    const year = new Date(row.started_at).getFullYear();
    byYear.set(year, (byYear.get(year) ?? 0) + 1);
  }

  return {
    total: rows.length,
    byStatus: [...byStatus.entries()].sort((a, b) => b[1] - a[1]),
    bySector: [...bySector.entries()].sort((a, b) => b[1] - a[1]),
    byYear: [...byYear.entries()].sort((a, b) => a[0] - b[0]),
  };
}
