import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { Button } from "@/components/ui/button";
import { isKind, KINDS } from "../../shared";
import { getStats } from "../../queries";
import { StatusBadge } from "../../status-badge";

function Bar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground">{count}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default async function RegistoStatsPage({
  params,
}: PageProps<"/registos/[kind]/estatisticas">) {
  await requireSession();
  const { kind: kindParam } = await params;
  if (!isKind(kindParam)) notFound();
  const kind = kindParam;

  const stats = await getStats(kind);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Estatísticas — {KINDS[kind].label}</h1>
          <p className="text-sm text-muted-foreground">{stats.total} registos no total</p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/registos/${kind}`}>Voltar à lista</Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Por estado</h2>
        <div className="flex flex-wrap gap-2">
          {stats.byStatus.map(([status, count]) => (
            <div key={status} className="flex items-center gap-2 rounded-md border px-3 py-2">
              <StatusBadge status={status} />
              <span className="text-sm font-medium">{count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Por setor</h2>
        <div className="flex flex-col gap-3">
          {stats.bySector.map(([sector, count]) => (
            <Bar key={sector} label={sector} count={count} total={stats.total} />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Por ano</h2>
        <div className="flex flex-col gap-3">
          {stats.byYear.map(([year, count]) => (
            <Bar key={year} label={String(year)} count={count} total={stats.total} />
          ))}
        </div>
      </div>
    </div>
  );
}
