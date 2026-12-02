import { ObjectId, type Db } from 'mongodb';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import type { AuthSessionWrite } from '../entities/admin.entity.js';
import { toAuthSession } from './admin.mapper.js';

export function createAuthSessionRepository(db: Db): AuthSessionRepository {
  const sessions = () => db.collection('auth_sessions');

  return {
    async create(session: AuthSessionWrite) {
      const doc = {
        _id: new ObjectId(),
        adminId: session.adminId,
        tokenHash: session.tokenHash,
        expiresAt: session.expiresAt,
        revokedAt: null,
        createdAt: new Date(),
      };
      await sessions().insertOne(doc);
      return toAuthSession(doc);
    },

    async findActiveByTokenHash(tokenHash: string, now = new Date()) {
      const doc = await sessions().findOne({
        tokenHash,
        revokedAt: null,
        expiresAt: { $gt: now },
      });
      return doc ? toAuthSession(doc) : null;
    },

    async revoke(id: string) {
      if (!ObjectId.isValid(id)) {
        return;
      }
      await sessions().updateOne(
        { _id: new ObjectId(id) },
        { $set: { revokedAt: new Date() } },
      );
    },

    async revokeAllForAdmin(adminId: string) {
      await sessions().updateMany(
        { adminId, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    },
  };
}
