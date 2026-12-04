import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import type { MediaProvider } from '../providers/cloudinary.provider.js';
import {
  createUploadSignature,
  deleteMedia,
} from '../usecases/admin-uploads.usecase.js';
import { parseOrThrow } from '../validators/index.js';
import { mediaDeleteSchema, uploadSignatureSchema } from '../validators/admin.validator.js';

export function createAdminUploadsController(
  publicRepos: PublicRepositories,
  media: MediaProvider,
) {
  return {
    signature(req: Request, res: Response): void {
      const body = parseOrThrow(uploadSignatureSchema, req.body ?? {});
      res.json({ upload: createUploadSignature(media, body) });
    },

    async remove(req: Request, res: Response): Promise<void> {
      const body = parseOrThrow(mediaDeleteSchema, req.body);
      res.json(await deleteMedia(publicRepos, media, body));
    },
  };
}
