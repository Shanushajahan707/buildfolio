import bcrypt from 'bcrypt';
import type { AppEnv } from '../config/env.js';
import type {
  AdminProfileDto,
  AdminUser,
  AuthTokenPair,
  TokenService,
} from '../entities/admin.entity.js';
import type { AdminRepositories } from '../repositories/index.js';
import { AppError } from '../utils/app-error.js';

export interface AuthDeps {
  admins: AdminRepositories['admins'];
  sessions: AdminRepositories['sessions'];
  tokens: TokenService;
}

const BCRYPT_ROUNDS = 12;

function toProfile(admin: AdminUser): AdminProfileDto {
  return { id: admin.id, email: admin.email, role: admin.role };
}

async function issueTokenPair(deps: AuthDeps, admin: AdminUser): Promise<AuthTokenPair> {
  const refreshToken = deps.tokens.generateRefreshToken();
  await deps.sessions.create({
    adminId: admin.id,
    tokenHash: deps.tokens.hashToken(refreshToken),
    expiresAt: deps.tokens.refreshTokenExpiresAt(),
  });
  return {
    accessToken: deps.tokens.signAccessToken(admin),
    refreshToken,
    accessTokenExpiresInSeconds: deps.tokens.accessTokenTtlSeconds,
  };
}

let dummyHashPromise: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHashPromise ??= bcrypt.hash('project-universe-timing-dummy', BCRYPT_ROUNDS);
  return dummyHashPromise;
}

export async function ensureInitialAdmin(deps: AuthDeps, env: AppEnv): Promise<boolean> {
  if ((await deps.admins.count()) > 0) {
    return false;
  }
  if (!env.ADMIN_EMAIL || !env.ADMIN_INITIAL_PASSWORD) {
    return false;
  }
  const passwordHash = await bcrypt.hash(env.ADMIN_INITIAL_PASSWORD, BCRYPT_ROUNDS);
  await deps.admins.create({
    email: env.ADMIN_EMAIL,
    passwordHash,
    role: 'admin',
  });
  return true;
}

export async function login(
  deps: AuthDeps,
  credentials: { email: string; password: string },
): Promise<{ tokens: AuthTokenPair; admin: AdminProfileDto }> {
  const admin = await deps.admins.findByEmail(credentials.email);
  const hash = admin?.passwordHash ?? (await getDummyHash());
  const matches = await bcrypt.compare(credentials.password, hash);

  if (!admin || !matches) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  await deps.admins.touchLastLogin(admin.id);
  const tokens = await issueTokenPair(deps, admin);
  return { tokens, admin: toProfile(admin) };
}

export async function refreshSession(
  deps: AuthDeps,
  refreshToken: string,
): Promise<{ tokens: AuthTokenPair; admin: AdminProfileDto }> {
  const session = await deps.sessions.findActiveByTokenHash(
    deps.tokens.hashToken(refreshToken),
  );
  if (!session) {
    throw new AppError(401, 'Session expired', 'AUTH_SESSION_EXPIRED');
  }

  const admin = await deps.admins.findById(session.adminId);
  if (!admin) {
    throw new AppError(401, 'Session expired', 'AUTH_SESSION_EXPIRED');
  }

  await deps.sessions.revoke(session.id);
  const tokens = await issueTokenPair(deps, admin);
  return { tokens, admin: toProfile(admin) };
}

export async function logout(deps: AuthDeps, refreshToken: string): Promise<void> {
  const session = await deps.sessions.findActiveByTokenHash(
    deps.tokens.hashToken(refreshToken),
  );
  if (session) {
    await deps.sessions.revoke(session.id);
  }
}

export async function changePassword(
  deps: AuthDeps,
  adminId: string,
  input: { currentPassword: string; newPassword: string },
): Promise<void> {
  const admin = await deps.admins.findById(adminId);
  if (!admin) {
    throw new AppError(401, 'Authentication required', 'AUTH_REQUIRED');
  }

  const matches = await bcrypt.compare(input.currentPassword, admin.passwordHash);
  if (!matches) {
    throw new AppError(401, 'Current password is incorrect', 'INVALID_CREDENTIALS');
  }

  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  await deps.admins.updatePasswordHash(admin.id, passwordHash);
  await deps.sessions.revokeAllForAdmin(admin.id);
}

export async function getAdminProfile(
  deps: AuthDeps,
  adminId: string,
): Promise<AdminProfileDto> {
  const admin = await deps.admins.findById(adminId);
  if (!admin) {
    throw new AppError(401, 'Authentication required', 'AUTH_REQUIRED');
  }
  return toProfile(admin);
}

export async function revokeAllAdminSessions(
  deps: AuthDeps,
  adminId: string,
): Promise<void> {
  await deps.sessions.revokeAllForAdmin(adminId);
}
