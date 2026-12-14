"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-col gap-1">
        <Label htmlFor={`name-${id}`} className="text-sm font-semibold">
          Nome
        </Label>
        <Input id={`name-${id}`} name="name" defaultValue={name} required maxLength={50} />
      </div>
      <input
        aria-label="Cor"
        name="color"
        type="color"
        defaultValue={color}
        className="h-9 w-16 rounded-md border border-input"
      />
      {state.error && (
        <p role="alert" className="w-full text-sm text-red-600">
          {state.error}
        </p>
      )}
      <Button type="submit" variant="secondary" className="h-11">
        Guardar
      </Button>
    </form>
  );
}
