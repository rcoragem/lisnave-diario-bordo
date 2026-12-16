"use client";

import { useActionState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createType, type CreateTypeState } from "./type-actions";

const initialState: CreateTypeState = { ok: false, error: null };

export function AddTypeForm({ onSuccess }: { onSuccess?: () => void }) {
  const [state, formAction, isPending] = useActionState(createType, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      onSuccess?.();
    }
  }, [state.ok, onSuccess]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name" className="text-sm font-medium">
          Nome
        </Label>
        <Input id="name" name="name" required maxLength={50} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="color" className="text-sm font-medium">
          Cor
        </Label>
        <input
          id="color"
          name="color"
          type="color"
          defaultValue="#2563eb"
          className="h-9 w-16 rounded-md border border-input p-0.5"
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" loading={isPending} className="w-full">
        Adicionar type
      </Button>
    </form>
  );
}
