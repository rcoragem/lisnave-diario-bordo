// Shared config for the two near-identical registers migrated from the
// team's Excel workbook (BD_RS-OM.xlsx): Oportunidades de Melhoria (OM) and
// Recomendações de Segurança (RS). Same shape, separate tables — this file
// is what lets one set of pages/queries/actions serve both via the [kind]
// route segment instead of duplicating everything twice.

export const KINDS = {
  melhorias: {
    label: "Oportunidades de Melhoria",
    shortLabel: "OM",
    entryTable: "om_entries",
    updatesTable: "om_updates",
  },
  seguranca: {
    label: "Recomendações de Segurança",
    shortLabel: "RS",
    entryTable: "rs_entries",
    updatesTable: "rs_updates",
  },
} as const;

export type Kind = keyof typeof KINDS;

export function isKind(value: string): value is Kind {
  return value in KINDS;
}

export const STATUSES = ["Por enviar", "Em curso", "Em aberto", "Resolvido", "Anulada"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_STYLES: Record<Status, string> = {
  "Por enviar": "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300",
  "Em curso": "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  "Em aberto": "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  Resolvido: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  Anulada: "bg-zinc-200 text-zinc-500 line-through dark:bg-zinc-500/20 dark:text-zinc-400",
};
