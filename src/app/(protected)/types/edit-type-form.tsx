"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { editType, type EditTypeState } from "./type-actions";

const initialState: EditTypeState = { ok: false, error: null };

export function EditTypeForm({
  id,
  name,
  color,
}: {
  id: string;
  name: string;
  color: string;
}) {
  const [state, formAction] = useActionState(editType, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={id} />
        <input
          aria-label="Cor"
          name="color"
          type="color"
          defaultValue={color}
          className="size-9 shrink-0 rounded-md border border-input p-0.5"
        />
        <Input
          aria-label="Nome"
          name="name"
          defaultValue={name}
          required
          maxLength={50}
          className="max-w-56"
        />
        <SubmitButton variant="secondary" size="sm">
          Guardar
        </SubmitButton>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
