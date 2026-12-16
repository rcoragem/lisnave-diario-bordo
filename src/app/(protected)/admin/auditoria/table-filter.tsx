"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL = "all";

const TABLES: Record<string, string> = {
  tasks: "Tarefas",
  types: "Types",
  om_entries: "Oportunidades de Melhoria",
  rs_entries: "Recomendações de Segurança",
  om_updates: "Atualizações OM",
  rs_updates: "Atualizações RS",
  profiles: "Utilizadores",
};

export function TableFilter({ selected }: { selected?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onChange(value: string) {
    const params = new URLSearchParams(searchParams);
    if (value === ALL) {
      params.delete("table");
    } else {
      params.set("table", value);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <Select value={selected ?? ALL} onValueChange={onChange}>
      <SelectTrigger aria-label="Filtrar por tabela" className="w-56">
        <SelectValue placeholder="Tabela" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>Todas as tabelas</SelectItem>
        {Object.entries(TABLES).map(([value, label]) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function tableLabel(table: string): string {
  return TABLES[table] ?? table;
}
