"use client";

import imageCompression from "browser-image-compression";
import heic2any from "heic2any";
import { createClient } from "@/lib/supabase/client";

const COMPRESS_OPTIONS = {
  maxSizeMB: 0.4,
  maxWidthOrHeight: 1600,
  initialQuality: 0.8,
  useWebWorker: true,
};

function isHeic(file: File): boolean {
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    /\.hei[cf]$/i.test(file.name)
  );
}

async function toUploadable(file: File): Promise<{ blob: Blob; ext: string }> {
  const source = isHeic(file)
    ? ((await heic2any({ blob: file, toType: "image/jpeg" })) as Blob)
    : file;
  const compressed = await imageCompression(source as File, COMPRESS_OPTIONS);
  const ext = compressed.type === "image/png" ? "png" : "jpg";
  return { blob: compressed, ext };
}

export async function prepareAndUploadPhotos(
  files: File[],
  bucket: string = "photos",
): Promise<string[]> {
  if (files.length === 0) return [];
  const supabase = createClient();
  const paths: string[] = [];
  for (const file of files) {
    const { blob, ext } = await toUploadable(file);
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, blob, {
      contentType: blob.type || "image/jpeg",
    });
    if (error) throw error;
    paths.push(path);
  }
  return paths;
}
