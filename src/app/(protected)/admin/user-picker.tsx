"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    params.set("as", value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <Select value={selected ?? ""} onValueChange={onChange}>
      <SelectTrigger aria-label="Ver tarefas de" className="w-56">
        <SelectValue placeholder="Escolher pessoa..." />
      </SelectTrigger>
      <SelectContent>
        {users.map((user) => (
          <SelectItem key={user.user_id} value={user.user_id}>
            {user.email}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
