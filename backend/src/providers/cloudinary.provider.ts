import { v2 as cloudinary, type ConfigOptions } from 'cloudinary';
import { randomUUID } from 'node:crypto';

export const MEDIA_NAMESPACE = 'pu';
export const MEDIA_ALLOWED_FORMATS = 'jpg,jpeg,png,webp,gif,avif';
export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
export const MEDIA_PUBLIC_ID_PATTERN = /^pu\/[A-Za-z0-9/_-]{1,190}$/;

export interface CloudinaryCredentials {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface UploadSignatureParams {
  timestamp: number;
  folder: string;
  publicId: string;
  allowedFormats: string;
}

export interface UploadSignature {
  apiKey: string;
  cloudName: string;
  signature: string;
  timestamp: number;
  folder: string;
  publicId: string;
  allowedFormats: string;
}

export type DestroyResult = 'deleted' | 'missing';

export interface MediaProvider {
  isConfigured(): boolean;
  cloudName(): string | null;
  createUploadSignature(input: {
    folder: string;
    publicId?: string;
  }): UploadSignature;
  destroy(publicId: string): Promise<DestroyResult>;
}

function credentialsFromEnv(env: NodeJS.ProcessEnv): CloudinaryCredentials | null {
  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }
  return { cloudName, apiKey, apiSecret };
}

export function createMediaProvider(
  env: NodeJS.ProcessEnv = process.env,
): MediaProvider {
  let credentials = credentialsFromEnv(env);
  let configured = false;

  const ensureConfigured = (): CloudinaryCredentials => {
    credentials ??= credentialsFromEnv(env);
    if (!credentials) {
      throw new MediaNotConfiguredError();
    }
    if (!configured) {
      const options: ConfigOptions = {
        cloud_name: credentials.cloudName,
        api_key: credentials.apiKey,
        api_secret: credentials.apiSecret,
        secure: true,
      };
      cloudinary.config(options);
      configured = true;
    }
    return credentials;
  };

  return {
    isConfigured() {
      return credentialsFromEnv(env) !== null;
    },

    cloudName() {
      return credentialsFromEnv(env)?.cloudName ?? null;
    },

    createUploadSignature({ folder, publicId }) {
      const creds = ensureConfigured();
      const params: UploadSignatureParams = {
        timestamp: Math.floor(Date.now() / 1000),
        folder,
        publicId: publicId ?? randomUUID(),
        allowedFormats: MEDIA_ALLOWED_FORMATS,
      };
      const signature = cloudinary.utils.api_sign_request(
        {
          timestamp: String(params.timestamp),
          folder: params.folder,
          public_id: params.publicId,
          allowed_formats: params.allowedFormats,
        },
        creds.apiSecret,
      );
      return {
        apiKey: creds.apiKey,
        cloudName: creds.cloudName,
        signature,
        timestamp: params.timestamp,
        folder: params.folder,
        publicId: params.publicId,
        allowedFormats: params.allowedFormats,
      };
    },

    async destroy(publicId: string): Promise<DestroyResult> {
      ensureConfigured();
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true,
      });
      return result.result === 'ok' ? 'deleted' : 'missing';
    },
  };
}

export class MediaNotConfiguredError extends Error {
  constructor() {
    super('Cloudinary media storage is not configured');
    this.name = 'MediaNotConfiguredError';
  }
}
