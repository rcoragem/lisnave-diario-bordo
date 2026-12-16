"use client";

import { useActionState, useRef } from "react";
import { addUpdate, type EntryFormState } from "./actions";
import { SubmitButton } from "@/components/ui/submit-button";
import type { Kind } from "./shared";

const initialState: EntryFormState = { error: null };

export function AddUpdateForm({ kind, entryId }: { kind: Kind; entryId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(async (prev: EntryFormState, fd: FormData) => {
    const result = await addUpdate(prev, fd);
    if (!result.error) formRef.current?.reset();
    return result;
  }, initialState);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="entry_id" value={entryId} />
      <textarea
        name="note"
        required
        maxLength={2000}
        rows={2}
        placeholder="Nova atualização..."
        className="rounded-md border border-input bg-transparent px-3 py-2 text-sm"
      />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <SubmitButton size="sm" className="self-start">
        Adicionar atualização
      </SubmitButton>
    </form>
  );
}
