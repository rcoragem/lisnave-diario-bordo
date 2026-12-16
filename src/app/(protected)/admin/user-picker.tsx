"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";

type UserOption = { user_id: string; email: string };

export function UserPicker({
  users,
  selected,
}: {
  users: UserOption[];
  selected?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onChange(value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set("as", value);
    } else {
      params.delete("as");
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <select
      aria-label="Ver tarefas de"
      className="h-11 rounded-md border px-3 text-sm"
      value={selected ?? ""}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">Escolher pessoa...</option>
      {users.map((user) => (
        <option key={user.user_id} value={user.user_id}>
          {user.email}
        </option>
      ))}
    </select>
  );
}
