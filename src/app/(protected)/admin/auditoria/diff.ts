type Row = Record<string, unknown> | null;

function format(value: unknown): string {
  if (value === null || value === undefined) return "—";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
}

const IGNORED_KEYS = new Set(["updated_at", "created_at"]);

export function diffRows(
  oldData: Row,
  newData: Row,
): { key: string; from: string; to: string }[] {
  if (!oldData && !newData) return [];
  const keys = new Set([...Object.keys(oldData ?? {}), ...Object.keys(newData ?? {})]);
  const changes: { key: string; from: string; to: string }[] = [];
  for (const key of keys) {
    if (IGNORED_KEYS.has(key)) continue;
    const before = oldData?.[key];
    const after = newData?.[key];
    if (JSON.stringify(before) === JSON.stringify(after)) continue;
    changes.push({ key, from: format(before), to: format(after) });
  }
  return changes;
}

export function summarize(action: string, oldData: Row, newData: Row): string {
  if (action === "INSERT") return "Registo criado";
  if (action === "DELETE") return "Registo apagado (permanente)";

  const changes = diffRows(oldData, newData);
  if (changes.length === 1 && changes[0].key === "deleted_at") {
    return changes[0].to === "—" ? "Restaurado" : "Apagado";
  }
  return changes.length === 0 ? "Sem alterações visíveis" : `${changes.length} campo(s) alterado(s)`;
}
