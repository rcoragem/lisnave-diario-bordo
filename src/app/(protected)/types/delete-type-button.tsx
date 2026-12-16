"use client";

import { useActionState } from "react";
import { Trash2 } from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import { deleteType, type DeleteTypeState } from "./type-actions";

const initialState: DeleteTypeState = { ok: false, error: null };

export function DeleteTypeButton({ id }: { id: string }) {
  const [state, formAction] = useActionState(deleteType, initialState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <SubmitButton
        variant="ghost"
        size="icon-sm"
        aria-label="Apagar"
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 />
      </SubmitButton>
      {state.error && (
        <p role="alert" className="text-xs text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
