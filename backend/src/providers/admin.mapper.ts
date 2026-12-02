import type { Document, ObjectId } from 'mongodb';
import type { AdminUser, AuthSession } from '../entities/admin.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function toId(doc: Document): string {
  const id = doc._id as ObjectId;
  return typeof id?.toHexString === 'function' ? id.toHexString() : String(id);
}

export function toAdminUser(doc: Document): AdminUser {
  return {
    id: toId(doc),
    email: asString(doc.email).toLowerCase(),
    passwordHash: asString(doc.passwordHash),
    role: 'admin',
    lastLoginAt: asDate(doc.lastLoginAt),
    createdAt: asDate(doc.createdAt) ?? new Date(0),
    updatedAt: asDate(doc.updatedAt) ?? new Date(0),
  };
}

export function toAuthSession(doc: Document): AuthSession {
  return {
    id: toId(doc),
    adminId: asString(doc.adminId),
    tokenHash: asString(doc.tokenHash),
    expiresAt: asDate(doc.expiresAt) ?? new Date(0),
    revokedAt: asDate(doc.revokedAt),
    createdAt: asDate(doc.createdAt) ?? new Date(0),
  };
}
