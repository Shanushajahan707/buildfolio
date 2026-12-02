import type { Request, Response } from 'express';
import type { DiagnosticsDeps } from '../usecases/admin-diagnostics.usecase.js';
import { getAdminDiagnostics } from '../usecases/admin-diagnostics.usecase.js';

export function createAdminDiagnosticsController(deps: DiagnosticsDeps) {
  return {
    async show(_req: Request, res: Response): Promise<void> {
      res.json(await getAdminDiagnostics(deps));
    },
  };
}
