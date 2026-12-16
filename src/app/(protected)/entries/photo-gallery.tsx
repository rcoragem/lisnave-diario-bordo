"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type Photo = { path: string; url: string };

export function PhotoGallery({ photos }: { photos: Photo[] }) {
  const [openUrl, setOpenUrl] = useState<string | null>(null);

  if (photos.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {photos.map((photo) => (
          <button
            key={photo.path}
            type="button"
            onClick={() => setOpenUrl(photo.url)}
            className="h-32 w-32 overflow-hidden rounded-md"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      <Dialog open={openUrl !== null} onOpenChange={(open) => !open && setOpenUrl(null)}>
        <DialogContent className="max-w-3xl p-2">
          <DialogTitle className="sr-only">Foto</DialogTitle>
          {openUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={openUrl} alt="" className="max-h-[80vh] w-full object-contain" />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
