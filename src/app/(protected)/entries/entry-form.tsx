"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createEntry, updateEntry, type EntryFormState } from "./entry-actions";
import { prepareAndUploadPhotos } from "./photo-upload";

type TypeOption = { id: string; name: string; color: string };
type ExistingPhoto = { path: string; url: string };
type EntryFormProps = {
  types: TypeOption[];
  mode: "create" | "edit";
  entry?: {
    id: string;
    title: string;
    type_id: string;
    description: string;
    occurred_at: string;
  };
  existingPhotos?: ExistingPhoto[];
};

const initialState: EntryFormState = { error: null };

function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EntryForm({ types, mode, entry, existingPhotos = [] }: EntryFormProps) {
  const action = mode === "create" ? createEntry : updateEntry;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [keptPaths, setKeptPaths] = useState(existingPhotos.map((p) => p.path));
  const [removedPaths, setRemovedPaths] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const defaultDatetime = toDatetimeLocalValue(
    entry ? new Date(entry.occurred_at) : new Date(),
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploadError(null);
    setUploading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const uploadedPaths = await prepareAndUploadPhotos(newFiles);
      fd.delete("photo_paths");
      for (const path of keptPaths) fd.append("photo_paths", path);
      for (const path of uploadedPaths) fd.append("photo_paths", path);
      for (const path of removedPaths) fd.append("removed_photo_paths", path);

      const localValue = fd.get("occurred_at_local") as string;
      fd.set("occurred_at", new Date(localValue).toISOString());
      fd.delete("occurred_at_local");

      if (entry) fd.set("id", entry.id);

      formAction(fd);
    } catch {
      setUploadError("Não foi possível enviar as fotos. Tente novamente.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="title" className="text-sm font-semibold">
          Título
        </Label>
        <Input id="title" name="title" defaultValue={entry?.title} required maxLength={200} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="type_id" className="text-sm font-semibold">
          Tipo
        </Label>
        <select
          id="type_id"
          name="type_id"
          defaultValue={entry?.type_id ?? types[0]?.id}
          required
          className="h-9 rounded-md border border-input bg-transparent px-3"
        >
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description" className="text-sm font-semibold">
          Descrição
        </Label>
        <textarea
          id="description"
          name="description"
          defaultValue={entry?.description}
          maxLength={2000}
          rows={4}
          className="rounded-md border border-input bg-transparent px-3 py-2 text-base"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="occurred_at_local" className="text-sm font-semibold">
          Data e hora
        </Label>
        <Input
          id="occurred_at_local"
          name="occurred_at_local"
          type="datetime-local"
          defaultValue={defaultDatetime}
          required
        />
      </div>

      {existingPhotos.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-semibold">Fotos atuais</legend>
          {existingPhotos.map((photo) => (
            <label key={photo.path} className="flex items-center gap-2 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt="Foto existente"
                className="size-12 rounded object-cover"
              />
              <input
                type="checkbox"
                aria-label="Remover foto"
                checked={removedPaths.includes(photo.path)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setKeptPaths((prev) => prev.filter((p) => p !== photo.path));
                    setRemovedPaths((prev) => [...prev, photo.path]);
                  } else {
                    setKeptPaths((prev) => [...prev, photo.path]);
                    setRemovedPaths((prev) => prev.filter((p) => p !== photo.path));
                  }
                }}
              />
              Remover
            </label>
          ))}
        </fieldset>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="photos" className="text-sm font-semibold">
          Fotos
        </Label>
        <input
          id="photos"
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => setNewFiles(Array.from(e.target.files ?? []))}
        />
      </div>

      {(state.error || uploadError) && (
        <p role="alert" className="text-sm text-red-600">
          {uploadError ?? state.error}
        </p>
      )}

      <Button
        type="submit"
        loading={uploading || isPending}
        className="h-11 w-full bg-blue-600 text-white hover:bg-blue-600/90"
      >
        Guardar tarefa
      </Button>
    </form>
  );
}
