import { ObjectId, type Db } from 'mongodb';
import type { AdminRepository } from '../repositories/admin.repository.js';
import type { AdminUserWrite } from '../entities/admin.entity.js';
import { toAdminUser } from './admin.mapper.js';

export function createAdminRepository(db: Db): AdminRepository {
  const admins = () => db.collection('admin_users');

  return {
    async findByEmail(email: string) {
      const doc = await admins().findOne({ email: email.toLowerCase() });
      return doc ? toAdminUser(doc) : null;
    },

    async findById(id: string) {
      if (!ObjectId.isValid(id)) {
        return null;
      }
      const doc = await admins().findOne({ _id: new ObjectId(id) });
      return doc ? toAdminUser(doc) : null;
    },

    async count() {
      return admins().countDocuments({});
    },

    async create(user: AdminUserWrite) {
      const now = new Date();
      const doc = {
        _id: user.id && ObjectId.isValid(user.id) ? new ObjectId(user.id) : new ObjectId(),
        email: user.email.toLowerCase(),
        passwordHash: user.passwordHash,
        role: 'admin',
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      };
      await admins().insertOne(doc);
      return toAdminUser(doc);
    },

    async touchLastLogin(id: string) {
      if (!ObjectId.isValid(id)) {
        return;
      }
      await admins().updateOne(
        { _id: new ObjectId(id) },
        { $set: { lastLoginAt: new Date(), updatedAt: new Date() } },
      );
    },

    async updatePasswordHash(id: string, passwordHash: string) {
      if (!ObjectId.isValid(id)) {
        return;
      }
      await admins().updateOne(
        { _id: new ObjectId(id) },
        { $set: { passwordHash, updatedAt: new Date() } },
      );
    },
  };
}
