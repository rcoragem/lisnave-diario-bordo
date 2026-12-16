"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createEntry, updateEntry, type EntryFormState } from "./actions";
import { STATUSES, type Kind } from "./shared";
import { prepareAndUploadPhotos } from "@/lib/photo-upload";

type ExistingPhoto = { path: string; url: string };

type EntryFormProps = {
  kind: Kind;
  mode: "create" | "edit";
  sectors: string[];
  entry?: {
    id: string;
    entry_number: string;
    started_at: string;
    technician: string;
    sector: string;
    location: string | null;
    organ: string | null;
    equipment: string | null;
    description: string;
    proposed_fix: string | null;
    status: string;
    implemented_fix: string | null;
  };
  defaults?: { entry_number: string; technician: string };
  existingPhotos?: ExistingPhoto[];
};

const initialState: EntryFormState = { error: null };

export function EntryForm({
  kind,
  mode,
  sectors,
  entry,
  defaults,
  existingPhotos = [],
}: EntryFormProps) {
  const action = mode === "create" ? createEntry : updateEntry;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [status, setStatus] = useState(entry?.status ?? "Por enviar");
  const [keptPaths, setKeptPaths] = useState(existingPhotos.map((p) => p.path));
  const [removedPaths, setRemovedPaths] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploadError(null);
    setUploading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const uploadedPaths = await prepareAndUploadPhotos(newFiles, "registos-photos");
      fd.delete("photo_paths");
      for (const path of keptPaths) fd.append("photo_paths", path);
      for (const path of uploadedPaths) fd.append("photo_paths", path);
      for (const path of removedPaths) fd.append("removed_photo_paths", path);
      formAction(fd);
    } catch {
      setUploadError("Não foi possível enviar as fotos. Tente novamente.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="kind" value={kind} />
      {entry ? <input type="hidden" name="id" value={entry.id} /> : null}

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="entry_number" className="text-sm font-semibold">
            Número
          </Label>
          <Input
            id="entry_number"
            name="entry_number"
            defaultValue={entry?.entry_number ?? defaults?.entry_number}
            required
            maxLength={50}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="started_at" className="text-sm font-semibold">
            Data
          </Label>
          <Input
            id="started_at"
            name="started_at"
            type="date"
            defaultValue={entry?.started_at ?? new Date().toISOString().slice(0, 10)}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="technician" className="text-sm font-semibold">
            Técnico
          </Label>
          <Input
            id="technician"
            name="technician"
            defaultValue={entry?.technician ?? defaults?.technician}
            required
            maxLength={200}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="sector" className="text-sm font-semibold">
            Setor
          </Label>
          <Input
            id="sector"
            name="sector"
            defaultValue={entry?.sector}
            list="sector-options"
            required
            maxLength={200}
          />
          <datalist id="sector-options">
            {sectors.map((sector) => (
              <option key={sector} value={sector} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="location" className="text-sm font-semibold">
            Local
          </Label>
          <Input id="location" name="location" defaultValue={entry?.location ?? ""} maxLength={500} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="organ" className="text-sm font-semibold">
            Órgão
          </Label>
          <Input id="organ" name="organ" defaultValue={entry?.organ ?? ""} maxLength={500} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="equipment" className="text-sm font-semibold">
          Equipamento
        </Label>
        <Input
          id="equipment"
          name="equipment"
          defaultValue={entry?.equipment ?? ""}
          maxLength={500}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description" className="text-sm font-semibold">
          Descrição
        </Label>
        <textarea
          id="description"
          name="description"
          defaultValue={entry?.description}
          required
          maxLength={5000}
          rows={4}
          className="rounded-md border border-input bg-transparent px-3 py-2 text-base"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="proposed_fix" className="text-sm font-semibold">
          Medida corretiva proposta
        </Label>
        <textarea
          id="proposed_fix"
          name="proposed_fix"
          defaultValue={entry?.proposed_fix ?? ""}
          maxLength={5000}
          rows={3}
          className="rounded-md border border-input bg-transparent px-3 py-2 text-base"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="status" className="text-sm font-semibold">
          Estado
        </Label>
        <input type="hidden" name="status" value={status} />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger id="status" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="implemented_fix" className="text-sm font-semibold">
          Medida corretiva implementada
        </Label>
        <textarea
          id="implemented_fix"
          name="implemented_fix"
          defaultValue={entry?.implemented_fix ?? ""}
          maxLength={5000}
          rows={3}
          className="rounded-md border border-input bg-transparent px-3 py-2 text-base"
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
        <p role="alert" className="text-sm text-destructive">
          {uploadError ?? state.error}
        </p>
      )}

      <Button type="submit" loading={uploading || isPending} className="h-11 w-full">
        Guardar registo
      </Button>
    </form>
  );
}
