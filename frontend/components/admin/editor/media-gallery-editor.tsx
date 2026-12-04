"use client";

import { useRef, useState, type DragEvent } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type { ProjectGalleryItem } from "@/types/project";
import {
  ApiError,
  deleteMediaAsset,
  getUploadSignature,
} from "@/lib/admin/client";
import {
  MEDIA_ACCEPT,
  UploadCancelledError,
  buildOptimizedMediaUrl,
  uploadImageToCloudinary,
  validateMediaFile,
} from "@/lib/media";
import { IconButton, TextInput } from "./fields";
import { useToast } from "../toast";

interface UploadState {
  fileName: string;
  progress: number;
  previewUrl: string;
}

export function MediaGalleryEditor({
  value,
  onChange,
  projectSlug,
  onBusyChange,
}: {
  value: ProjectGalleryItem[];
  onChange: (next: ProjectGalleryItem[]) => void;
  projectSlug?: string | undefined;
  onBusyChange?: ((busy: boolean) => void) | undefined;
}) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [upload, setUpload] = useState<UploadState | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const setBusy = (busy: boolean) => onBusyChange?.(busy);

  const update = (index: number, patch: Partial<ProjectGalleryItem>) => {
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  async function handleFiles(files: FileList | File[]) {
    const file = Array.from(files)[0];
    if (!file || upload) return;

    const validationError = validateMediaFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setUpload({ fileName: file.name, progress: 0, previewUrl });
    try {
      const signature = await getUploadSignature(projectSlug);
      const result = await uploadImageToCloudinary(
        file,
        signature,
        (percent) => {
          setUpload((current) =>
            current ? { ...current, progress: percent } : current,
          );
        },
        controller.signal,
      );
      onChange([
        ...value,
        {
          url: buildOptimizedMediaUrl(result.secureUrl),
          publicId: result.publicId,
          alt: "",
          caption: "",
        },
      ]);
      toast.success("Image uploaded");
    } catch (error) {
      if (error instanceof UploadCancelledError) {
        toast.info("Upload cancelled");
      } else {
        toast.error(
          error instanceof Error ? error.message : "Image upload failed.",
        );
      }
    } finally {
      URL.revokeObjectURL(previewUrl);
      abortRef.current = null;
      setUpload(null);
      setBusy(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function cancelUpload() {
    abortRef.current?.abort();
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    void handleFiles(event.dataTransfer.files);
  }

  async function removeImage(index: number) {
    const image = value[index];
    if (!image) return;
    const remaining = value.filter((_, i) => i !== index);

    if (!image.publicId) {
      onChange(remaining);
      return;
    }

    const confirmed = window.confirm(
      "Delete this image from Cloudinary? This cannot be undone.",
    );
    if (!confirmed) return;

    setDeletingIndex(index);
    try {
      await deleteMediaAsset(image.publicId, projectSlug);
      onChange(remaining);
      toast.success("Image deleted");
    } catch (error) {
      const message =
        error instanceof ApiError && error.code === "MEDIA_IN_USE"
          ? "This image is still used by a published project and cannot be deleted."
          : error instanceof Error
            ? error.message
            : "Failed to delete the image.";
      toast.error(message);
    } finally {
      setDeletingIndex(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload images"
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-colors ${
          dragOver
            ? "border-accent bg-accent/5"
            : "border-border bg-background/60 hover:border-accent/60"
        } ${upload ? "pointer-events-none opacity-70" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={MEDIA_ACCEPT}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(event) => {
            if (event.target.files) {
              void handleFiles(event.target.files);
            }
          }}
        />
        {upload ? (
          <p className="text-sm text-muted">
            Upload in progress — preview shown below
          </p>
        ) : (
          <>
            <p className="text-sm text-muted">
              Drop an image here or click to browse
            </p>
            <p className="text-xs text-muted/70">
              JPEG, PNG, WebP, GIF or AVIF — up to 5 MB
            </p>
          </>
        )}
      </div>

      {value.length === 0 && !upload ? (
        <p className="text-xs text-muted/70">
          No images yet. Uploaded files are stored in Cloudinary; external
          HTTPS URLs can be added below.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {upload ? (
          <div className="rounded-xl border border-accent/40 bg-background/60 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={upload.previewUrl}
              alt={`Uploading ${upload.fileName}`}
              className="mb-3 h-28 w-full rounded-lg border border-border object-cover"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs text-muted">{upload.fileName}</p>
                <div
                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border"
                  role="progressbar"
                  aria-valuenow={upload.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Upload progress"
                >
                  <div
                    className="h-full bg-accent transition-[width]"
                    style={{ width: `${upload.progress}%` }}
                  />
                </div>
              </div>
              <IconButton label="Cancel upload" onClick={cancelUpload} danger>
                <Trash2 className="h-3.5 w-3.5" />
              </IconButton>
            </div>
          </div>
        ) : null}
        {value.map((image, index) => (
          <div
            key={`${image.publicId ?? "external"}-${index}`}
            className="rounded-xl border border-border bg-background/60 p-3"
          >
            {image.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image.url}
                alt={image.alt || "Gallery preview"}
                loading="lazy"
                className="mb-3 h-28 w-full rounded-lg border border-border object-cover"
              />
            ) : (
              <div className="mb-3 grid h-28 w-full place-items-center rounded-lg border border-dashed border-border text-xs text-muted/70">
                No preview
              </div>
            )}
            <div className="flex flex-col gap-2">
              {!image.publicId ? (
                <TextInput
                  value={image.url}
                  onChange={(event) => update(index, { url: event.target.value })}
                  placeholder="https://… image URL"
                  inputMode="url"
                  aria-label={`Image ${index + 1} url`}
                />
              ) : (
                <p className="truncate font-mono text-[11px] text-muted/70">
                  {image.publicId}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <TextInput
                  value={image.alt}
                  onChange={(event) => update(index, { alt: event.target.value })}
                  placeholder="Alt text"
                  aria-label={`Image ${index + 1} alt text`}
                />
                <TextInput
                  value={image.caption ?? ""}
                  onChange={(event) =>
                    update(index, { caption: event.target.value })
                  }
                  placeholder="Caption"
                  aria-label={`Image ${index + 1} caption`}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <IconButton
                    label="Move image up"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton
                    label="Move image down"
                    onClick={() => move(index, 1)}
                    disabled={index === value.length - 1}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
                <IconButton
                  label="Remove image"
                  onClick={() => void removeImage(index)}
                  danger
                  disabled={deletingIndex === index}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onChange([...value, { url: "", alt: "" }])}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Plus className="h-3.5 w-3.5" /> Add external image URL
      </button>
    </div>
  );
}
