import Link from "next/link";
import { notFound } from "next/navigation";
import { BarChart3, Download, Plus } from "lucide-react";
import { requireSession } from "@/lib/supabase/require-session";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { isKind, KINDS, type Status } from "../shared";
import { getEntries, getFilterOptions } from "../queries";
import { StatusSelect } from "../status-select";
import { RegistoFilters } from "../filters";

export default async function RegistoListPage({
  params,
  searchParams,
}: PageProps<"/registos/[kind]">) {
  await requireSession();
  const { kind: kindParam } = await params;
  if (!isKind(kindParam)) notFound();
  const kind = kindParam;

  const { status, sector, year, technician } = await searchParams;
  const filters = {
    status: typeof status === "string" ? status : undefined,
    sector: typeof sector === "string" ? sector : undefined,
    year: typeof year === "string" ? year : undefined,
    technician: typeof technician === "string" ? technician : undefined,
  };

  const [entries, { sectors, years }] = await Promise.all([
    getEntries(kind, filters),
    getFilterOptions(kind),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{KINDS[kind].label}</h1>
          <p className="text-sm text-muted-foreground">
            {entries.length} registo{entries.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <a href="/registos/export" download>
              <Download />
              Exportar
            </a>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/registos/${kind}/estatisticas`}>
              <BarChart3 />
              Estatísticas
            </Link>
          </Button>
          <Button asChild>
            <Link href={`/registos/${kind}/novo`}>
              <Plus />
              Novo registo
            </Link>
          </Button>
        </div>
      </div>

      <RegistoFilters sectors={sectors} years={years} selected={filters} />

      {entries.length > 0 ? (
        <div className="rounded-lg border">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Nº</TableHead>
                <TableHead className="w-24">Data</TableHead>
                <TableHead className="w-[18%]">Técnico</TableHead>
                <TableHead className="w-[18%]">Setor</TableHead>
                <TableHead className="w-auto">Local</TableHead>
                <TableHead className="w-44">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="truncate">
                    <Link
                      href={`/registos/${kind}/${entry.id}`}
                      className="font-medium hover:underline"
                    >
                      {entry.entry_number}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(entry.started_at).toLocaleDateString("pt-PT")}
                  </TableCell>
                  <TableCell className="truncate text-sm" title={entry.technician}>
                    {entry.technician}
                  </TableCell>
                  <TableCell className="truncate text-sm" title={entry.sector}>
                    {entry.sector}
                  </TableCell>
                  <TableCell
                    className="truncate text-sm text-muted-foreground"
                    title={entry.location ?? undefined}
                  >
                    {entry.location ?? "—"}
                  </TableCell>
                  <TableCell>
                    <StatusSelect kind={kind} id={entry.id} status={entry.status as Status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-16 text-center">
          <p className="text-sm text-muted-foreground">Nenhum registo encontrado.</p>
        </div>
      )}
    </div>
  );
}
