"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { deleteType, type DeleteTypeState } from "./type-actions";

const initialState: DeleteTypeState = { ok: false, error: null };

export function DeleteTypeButton({ id }: { id: string }) {
  const [state, formAction] = useActionState(deleteType, initialState);

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm">
        Apagar
      </Button>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
