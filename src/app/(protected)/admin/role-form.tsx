"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateUserRole, type UpdateRoleState } from "./admin-actions";

const initialState: UpdateRoleState = { ok: false, error: null };

export function RoleForm({
  userId,
  role,
  disabled,
}: {
  userId: string;
  role: "admin" | "tecnico";
  disabled?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(updateUserRole, initialState);
  const [selectedRole, setSelectedRole] = useState(role);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="role" value={selectedRole} />
      <Select
        value={selectedRole}
        onValueChange={(value) => setSelectedRole(value as "admin" | "tecnico")}
        disabled={disabled}
      >
        <SelectTrigger aria-label="Role" size="sm" className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="tecnico">Técnico</SelectItem>
          <SelectItem value="admin">Admin</SelectItem>
        </SelectContent>
      </Select>
      <SubmitButton variant="secondary" size="sm" disabled={disabled} loading={isPending}>
        Guardar
      </SubmitButton>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
