"use client";

import { useState, useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATUSES, STATUS_STYLES, type Kind, type Status } from "./shared";
import { updateEntryStatus } from "./actions";

export function StatusSelect({
  kind,
  id,
  status,
}: {
  kind: Kind;
  id: string;
  status: Status;
}) {
  const [value, setValue] = useState<Status>(status);
  const [isPending, startTransition] = useTransition();

  return (
    <Select
      value={value}
      disabled={isPending}
      onValueChange={(next) => {
        const previous = value;
        setValue(next as Status);
        startTransition(async () => {
          const { error } = await updateEntryStatus(kind, id, next);
          if (error) setValue(previous);
        });
      }}
    >
      <SelectTrigger
        size="sm"
        className={`${STATUS_STYLES[value]} w-full border-transparent`}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {s}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
