"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATUSES } from "./shared";

const ALL = "all";

export function RegistoFilters({
  sectors,
  years,
  selected,
}: {
  sectors: string[];
  years: number[];
  selected: { status?: string; sector?: string; year?: string; technician?: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    if (value === ALL || value === "") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  const [technician, setTechnician] = useState(selected.technician ?? "");

  // Debounced so typing a technician's name doesn't push a new URL (and
  // trigger a server round trip) on every keystroke.
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (technician !== (selected.technician ?? "")) setParam("technician", technician);
    }, 400);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [technician]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={selected.status ?? ALL} onValueChange={(v) => setParam("status", v)}>
        <SelectTrigger aria-label="Filtrar por estado" className="w-40">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos os estados</SelectItem>
          {STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              {status}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selected.sector ?? ALL} onValueChange={(v) => setParam("sector", v)}>
        <SelectTrigger aria-label="Filtrar por setor" className="w-44">
          <SelectValue placeholder="Setor" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos os setores</SelectItem>
          {sectors.map((sector) => (
            <SelectItem key={sector} value={sector}>
              {sector}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selected.year ?? ALL} onValueChange={(v) => setParam("year", v)}>
        <SelectTrigger aria-label="Filtrar por ano" className="w-28">
          <SelectValue placeholder="Ano" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos os anos</SelectItem>
          {years.map((year) => (
            <SelectItem key={year} value={String(year)}>
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        value={technician}
        onChange={(e) => setTechnician(e.target.value)}
        placeholder="Procurar técnico..."
        className="w-48"
        aria-label="Filtrar por técnico"
      />
    </div>
  );
}
