import type { AdminUser, AdminUserWrite } from '../entities/admin.entity.js';

export interface AdminRepository {
  findByEmail(email: string): Promise<AdminUser | null>;
  findById(id: string): Promise<AdminUser | null>;
  count(): Promise<number>;
  create(user: AdminUserWrite): Promise<AdminUser>;
  touchLastLogin(id: string): Promise<void>;
  updatePasswordHash(id: string, passwordHash: string): Promise<void>;
}
