import type { PublicRepositories } from '../repositories/index.js';
import { AppError } from '../utils/app-error.js';
import { projectSlugSchema } from '../validators/index.js';
import {
  MEDIA_NAMESPACE,
  MEDIA_PUBLIC_ID_PATTERN,
  MediaNotConfiguredError,
  type MediaProvider,
  type UploadSignature,
} from '../providers/cloudinary.provider.js';

export interface UploadSignatureRequest {
  projectSlug?: string | undefined;
}

export interface MediaDeleteRequest {
  publicId: string;
  projectSlug?: string | undefined;
}

function mediaFolder(projectSlug?: string): string {
  if (!projectSlug) {
    return MEDIA_NAMESPACE;
  }
  if (!projectSlugSchema.safeParse(projectSlug).success) {
    throw new AppError(400, 'Invalid project slug', 'VALIDATION_ERROR');
  }
  return `${MEDIA_NAMESPACE}/${projectSlug}`;
}

function assertConfigured(provider: MediaProvider): void {
  if (!provider.isConfigured()) {
    throw new AppError(
      503,
      'Media storage is not configured',
      'MEDIA_NOT_CONFIGURED',
    );
  }
}

export function createUploadSignature(
  provider: MediaProvider,
  input: UploadSignatureRequest,
): UploadSignature {
  assertConfigured(provider);
  try {
    return provider.createUploadSignature({
      folder: mediaFolder(input.projectSlug),
    });
  } catch (error) {
    if (error instanceof MediaNotConfiguredError) {
      throw new AppError(503, 'Media storage is not configured', 'MEDIA_NOT_CONFIGURED');
    }
    throw error;
  }
}

export async function deleteMedia(
  repos: PublicRepositories,
  provider: MediaProvider,
  input: MediaDeleteRequest,
): Promise<{ deleted: true }> {
  assertConfigured(provider);
  if (!MEDIA_PUBLIC_ID_PATTERN.test(input.publicId) || input.publicId.includes('..')) {
    throw new AppError(400, 'Invalid media public ID', 'VALIDATION_ERROR');
  }
  if (input.projectSlug && !projectSlugSchema.safeParse(input.projectSlug).success) {
    throw new AppError(400, 'Invalid project slug', 'VALIDATION_ERROR');
  }

  const references = await repos.projects.listMediaReferences(input.publicId);
  const blocking = references.filter(
    (project) =>
      project.publication === 'published' || project.slug !== input.projectSlug,
  );
  if (blocking.length > 0) {
    throw new AppError(
      409,
      'Media is still referenced by a project',
      'MEDIA_IN_USE',
      { projects: blocking.map((project) => project.slug) },
    );
  }

  try {
    const result = await provider.destroy(input.publicId);
    if (result === 'missing') {
      throw new AppError(404, 'Media asset not found', 'MEDIA_NOT_FOUND');
    }
  } catch (error) {
    if (error instanceof MediaNotConfiguredError) {
      throw new AppError(503, 'Media storage is not configured', 'MEDIA_NOT_CONFIGURED');
    }
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(502, 'Media provider request failed', 'MEDIA_PROVIDER_ERROR');
  }

  return { deleted: true };
}
