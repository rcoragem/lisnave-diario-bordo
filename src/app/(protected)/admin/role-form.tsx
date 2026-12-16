"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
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
  const [state, formAction] = useActionState(updateUserRole, initialState);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <select
        name="role"
        defaultValue={role}
        disabled={disabled}
        aria-label="Role"
        className="h-9 rounded-md border px-2 text-sm disabled:opacity-50"
      >
        <option value="tecnico">Técnico</option>
        <option value="admin">Admin</option>
      </select>
      <Button type="submit" variant="secondary" size="sm" disabled={disabled}>
        Guardar
      </Button>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
