import type { AuthSession, AuthSessionWrite } from '../entities/admin.entity.js';

export interface AuthSessionRepository {
  create(session: AuthSessionWrite): Promise<AuthSession>;
  findActiveByTokenHash(tokenHash: string, now?: Date): Promise<AuthSession | null>;
  revoke(id: string): Promise<void>;
  revokeAllForAdmin(adminId: string): Promise<void>;
}
