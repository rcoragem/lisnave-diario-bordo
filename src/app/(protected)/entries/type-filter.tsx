"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";

type TypeOption = { id: string; name: string };

export function TypeFilter({ types, selected }: { types: TypeOption[]; selected?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onChange(value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set("type", value);
    } else {
      params.delete("type");
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <select
      aria-label="Filtrar por type"
      className="h-11 rounded-md border px-3 text-sm"
      value={selected ?? ""}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">Todos</option>
      {types.map((type) => (
        <option key={type.id} value={type.id}>
          {type.name}
        </option>
      ))}
    </select>
  );
}
