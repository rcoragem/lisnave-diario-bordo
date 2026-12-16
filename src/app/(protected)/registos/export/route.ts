import * as XLSX from "xlsx";
import { requireSession } from "@/lib/supabase/require-session";
import { getEntriesForExport, type ExportRow } from "../queries";

// Route Handlers sit outside the (protected) layout's page tree, so its
// requireSession() call never runs for this URL -- it has to be repeated
// here, the same defense-in-depth reasoning as every Server Action (see
// CVE-2025-29927 in the stack notes: never rely on layout/middleware alone).

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const BASE_HEADERS = [
  "Nº",
  "Início",
  "Ano",
  "Tri",
  "Mês",
  "Técnico",
  "Setor",
  "Local",
  "Órgão",
  "Equipamento",
  "Descrição",
  "Medida corretiva proposta",
  "Estado",
  "Medida corretiva implementada",
];

function toSheet(rows: ExportRow[]): (string | number)[][] {
  const maxUpdates = rows.reduce((max, row) => Math.max(max, row.updates.length), 0);
  const headers = [
    ...BASE_HEADERS,
    ...Array.from({ length: maxUpdates }, (_, i) => `Atualização ${i + 1}`),
  ];

  const body = rows.map((row) => {
    const started = new Date(row.started_at);
    const quarter = Math.floor(started.getUTCMonth() / 3) + 1;
    return [
      row.entry_number,
      started.toLocaleDateString("pt-PT", { timeZone: "UTC" }),
      started.getUTCFullYear(),
      `${quarter}T`,
      MONTHS[started.getUTCMonth()],
      row.technician,
      row.sector,
      row.location ?? "",
      row.organ ?? "",
      row.equipment ?? "",
      row.description,
      row.proposed_fix ?? "",
      row.status,
      row.implemented_fix ?? "",
      ...row.updates,
    ];
  });

  return [headers, ...body];
}

export async function GET() {
  await requireSession();

  const [om, rs] = await Promise.all([
    getEntriesForExport("melhorias"),
    getEntriesForExport("seguranca"),
  ]);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(toSheet(om)),
    "Oportunidades Melhoria",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(toSheet(rs)),
    "Recomendações Segurança",
  );

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
  const filename = `RS-OM_${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
