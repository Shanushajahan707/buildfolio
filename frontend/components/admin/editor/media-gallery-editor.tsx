"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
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

interface StagedImage {
  id: string;
  file: File;
  previewUrl: string;
}

function createPreviewUrl(file: File): string {
  return typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : "";
}

function revokePreviewUrl(url: string): void {
  if (url && typeof URL.revokeObjectURL === "function") {
    URL.revokeObjectURL(url);
  }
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
  const [staged, setStaged] = useState<StagedImage[]>([]);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [dragOver, setDragOver] = useState(false);
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
  const abortRef = useRef(new Map<string, AbortController>());

  const uploading = Object.keys(progress).length > 0;
  const busy = staged.length > 0 || uploading;

  useEffect(() => {
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [busy, onBusyChange]);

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

  function handleFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;

    const accepted: StagedImage[] = [];
    for (const file of list) {
      const validationError = validateMediaFile(file);
      if (validationError) {
        toast.error(`${file.name}: ${validationError}`);
        continue;
      }
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: createPreviewUrl(file),
      });
    }
    if (accepted.length > 0) {
      setStaged((current) => [...current, ...accepted]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function removeStaged(item: StagedImage) {
    abortRef.current.get(item.id)?.abort();
    abortRef.current.delete(item.id);
    revokePreviewUrl(item.previewUrl);
    setStaged((current) => current.filter((entry) => entry.id !== item.id));
    setProgress((current) => {
      if (!(item.id in current)) return current;
      const next = { ...current };
      delete next[item.id];
      return next;
    });
  }

  async function uploadStaged(item: StagedImage) {
    if (item.id in progress) return;

    const controller = new AbortController();
    abortRef.current.set(item.id, controller);
    setProgress((current) => ({ ...current, [item.id]: 0 }));

    try {
      const signature = await getUploadSignature(projectSlug);
      const result = await uploadImageToCloudinary(
        item.file,
        signature,
        (percent) => {
          setProgress((current) => ({ ...current, [item.id]: percent }));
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
      toast.success(`${item.file.name} uploaded`);
      removeStaged(item);
    } catch (error) {
      setProgress((current) => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
      if (error instanceof UploadCancelledError) {
        removeStaged(item);
        toast.info("Upload cancelled");
      } else {
        toast.error(
          error instanceof Error
            ? `${item.file.name}: ${error.message}`
            : "Image upload failed.",
        );
      }
    } finally {
      abortRef.current.delete(item.id);
    }
  }

  async function uploadAllStaged() {
    // Sequential uploads keep the signature rate limit predictable; failed
    // items stay staged so the user can retry or discard them individually.
    for (const item of [...staged]) {
      await uploadStaged(item);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    handleFiles(event.dataTransfer.files);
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

  const pendingCount = staged.filter((item) => !(item.id in progress)).length;

  return (
    <div className="flex flex-col gap-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Choose images to upload"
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
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={MEDIA_ACCEPT}
          multiple
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(event) => {
            if (event.target.files) {
              handleFiles(event.target.files);
            }
          }}
        />
        <p className="text-sm text-muted">
          Drop images here or click to browse
        </p>
        <p className="text-xs text-muted/70">
          JPEG, PNG, WebP, GIF or AVIF — up to 5 MB each. Files are previewed
          first and only uploaded when you confirm.
        </p>
      </div>

      {staged.length > 0 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted">
            {staged.length} image{staged.length === 1 ? "" : "s"} ready to
            upload — nothing is sent to Cloudinary until you confirm.
          </p>
          {pendingCount > 1 ? (
            <button
              type="button"
              onClick={() => void uploadAllStaged()}
              disabled={uploading}
              className="rounded-full border border-accent/50 px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Upload all ({pendingCount})
            </button>
          ) : null}
        </div>
      ) : null}

      {value.length === 0 && staged.length === 0 ? (
        <p className="text-xs text-muted/70">
          No images yet. Uploaded files are stored in Cloudinary; external
          HTTPS URLs can be added below.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {staged.map((item) => {
          const percent = progress[item.id];
          const isUploading = percent !== undefined;
          return (
            <div
              key={item.id}
              className="rounded-xl border border-accent/40 bg-background/60 p-3"
            >
              {item.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.previewUrl}
                  alt={`Preview of ${item.file.name}`}
                  loading="lazy"
                  decoding="async"
                  className="mb-3 h-28 w-full rounded-lg border border-border object-cover"
                />
              ) : (
                <div className="mb-3 grid h-28 w-full place-items-center rounded-lg border border-dashed border-border text-xs text-muted/70">
                  No preview
                </div>
              )}
              <div className="flex flex-col gap-2">
                <p className="truncate text-xs text-muted">{item.file.name}</p>
                {isUploading ? (
                  <>
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-border"
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Upload progress for ${item.file.name}`}
                    >
                      <div
                        className="h-full bg-accent transition-[width]"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-muted/70">
                        Uploading… {percent}%
                      </span>
                      <IconButton
                        label="Cancel upload"
                        onClick={() => removeStaged(item)}
                        danger
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => void uploadStaged(item)}
                      className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                    >
                      Upload to Cloudinary
                    </button>
                    <IconButton
                      label="Discard image"
                      onClick={() => removeStaged(item)}
                      danger
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                )}
              </div>
            </div>
          );
        })}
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
                loading="lazy" decoding="async"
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
