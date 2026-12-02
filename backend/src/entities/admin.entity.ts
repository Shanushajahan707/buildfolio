export type AdminRole = 'admin';

export interface AdminUser {
  id: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type AdminUserWrite = Omit<AdminUser, 'id' | 'createdAt' | 'updatedAt' | 'lastLoginAt'> & {
  id?: string;
};

export interface AuthSession {
  id: string;
  adminId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export type AuthSessionWrite = Omit<AuthSession, 'id' | 'createdAt' | 'revokedAt'>;

export interface AdminProfileDto {
  id: string;
  email: string;
  role: AdminRole;
}

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresInSeconds: number;
}

export interface TokenService {
  readonly accessTokenTtlSeconds: number;
  signAccessToken(admin: { id: string; email: string; role: AdminRole }): string;
  verifyAccessToken(token: string): { sub: string; email: string; role: AdminRole };
  generateRefreshToken(): string;
  hashToken(token: string): string;
  refreshTokenExpiresAt(): Date;
}

export interface AdminDiagnosticsDto {
  status: 'ok' | 'degraded';
  service: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
  database: 'connected' | 'unavailable';
  metrics: {
    projectsTotal: number;
    projectsPublished: number;
    themesPublished: number;
    questionTemplatesPublished: number;
    adminUsers: number;
  };
}
