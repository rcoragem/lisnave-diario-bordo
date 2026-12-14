"use client";

import { useActionState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createType, type CreateTypeState } from "./types/type-actions";

const initialState: CreateTypeState = { ok: false, error: null };

export function AddTypeForm() {
  const [state, formAction] = useActionState(createType, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
    }
  }, [state.ok]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="mt-6 flex flex-col gap-4"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="name" className="text-sm font-semibold">
          Nome
        </Label>
        <Input id="name" name="name" required maxLength={50} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="color" className="text-sm font-semibold">
          Cor
        </Label>
        <input
          id="color"
          name="color"
          type="color"
          defaultValue="#2563eb"
          className="h-9 w-16 rounded-md border border-input"
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <Button type="submit" className="h-11 w-full">
        Adicionar type
      </Button>
    </form>
  );
}
