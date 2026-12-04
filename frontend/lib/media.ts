import type { AdminUploadSignature } from "@/lib/admin/client";

export const MEDIA_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export const MEDIA_ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".avif",
] as const;

export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;

export const MEDIA_ACCEPT = MEDIA_ALLOWED_MIME_TYPES.join(",");

export function validateMediaFile(file: File): string | null {
  const mimeOk = (MEDIA_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);
  const name = file.name.toLowerCase();
  const extOk = MEDIA_ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));
  if (!mimeOk && !extOk) {
    return "Unsupported file type. Use JPEG, PNG, WebP, GIF, or AVIF.";
  }
  if (file.size > MEDIA_MAX_BYTES) {
    return "File is larger than 5 MB.";
  }
  if (file.size === 0) {
    return "File is empty.";
  }
  return null;
}

export function buildOptimizedMediaUrl(secureUrl: string): string {
  if (!secureUrl.includes("/upload/")) {
    return secureUrl;
  }
  return secureUrl.replace("/upload/", "/upload/f_auto,q_auto,w_1600/");
}

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
}

export class UploadCancelledError extends Error {
  constructor() {
    super("Upload cancelled.");
    this.name = "UploadCancelledError";
  }
}

export function uploadImageToCloudinary(
  file: File,
  signature: AdminUploadSignature,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    if (signal?.aborted) {
      reject(new UploadCancelledError());
      return;
    }
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`,
    );

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });

    xhr.addEventListener("load", () => {
      interface UploadResponseBody {
        secure_url?: string;
        public_id?: string;
        error?: { message?: string };
      }
      let body: UploadResponseBody | null = null;
      try {
        body = JSON.parse(xhr.responseText) as UploadResponseBody;
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.secure_url && body.public_id) {
        resolve({ secureUrl: body.secure_url, publicId: body.public_id });
        return;
      }
      reject(
        new Error(
          body?.error?.message ?? `Upload failed with status ${xhr.status}`,
        ),
      );
    });

    xhr.addEventListener("error", () => {
      reject(new Error("Network error while uploading to media storage."));
    });

    xhr.addEventListener("abort", () => {
      reject(new UploadCancelledError());
    });

    const form = new FormData();
    form.append("file", file);
    form.append("api_key", signature.apiKey);
    form.append("timestamp", String(signature.timestamp));
    form.append("signature", signature.signature);
    form.append("folder", signature.folder);
    form.append("public_id", signature.publicId);
    form.append("allowed_formats", signature.allowedFormats);

    xhr.send(form);
  });
}
