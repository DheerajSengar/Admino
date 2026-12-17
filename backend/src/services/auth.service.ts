import type { AdminAuthRepository, StoredAdminRecord } from '../repositories/auth.repository.js';
import type { AdminRole } from '../types/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateOpaqueToken, hashOpaqueToken, signAccessToken } from '../utils/token.js';

export interface AuthServiceConfig {
  jwtAccessSecret: string;
  jwtAccessTtlSeconds: number;
  refreshTokenTtlDays: number;
  inviteTtlHours: number;
}

export interface RequestContextMeta {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AuthTokensResult {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  admin: {
    adminId: string;
    email: string;
    fullName: string;
    roles: AdminRole[];
    permissions: string[];
  };
}

export class AdminAuthService {
  constructor(
    private readonly repo: AdminAuthRepository,
    private readonly config: AuthServiceConfig,
  ) {}

  async inviteAdmin(
    input: { email: string; fullName: string; roles: AdminRole[] },
    actorAdminId: string,
    meta: RequestContextMeta,
  ): Promise<{ adminId: string; email: string; setupToken: string; expiresAt: string }> {
    const existing = await this.repo.findAdminByEmail(input.email);
    if (existing) {
      throw ApiError.conflict('An administrator with this email already exists');
    }

    const setupToken = generateOpaqueToken(32);
    const inviteTokenHash = hashOpaqueToken(setupToken);
    const inviteExpiresAt = new Date(Date.now() + this.config.inviteTtlHours * 3600 * 1000);

    const created = await this.repo.createInvitedAdmin({
      email: input.email,
      fullName: input.fullName,
      roles: [...new Set(input.roles)],
      assignedByAdminId: actorAdminId,
      inviteTokenHash,
      inviteExpiresAt,
    });

    await this.repo.recordAuditEvent({
      actorAdminId,
      action: 'ADMIN_INVITED',
      targetId: created.id,
      metadata: { roles: created.roles },
      ...meta,
    });

    return {
      adminId: created.id,
      email: created.email,
      setupToken,
      expiresAt: inviteExpiresAt.toISOString(),
    };
  }

  async completeAccountSetup(
    input: { token: string; password: string },
    meta: RequestContextMeta,
  ): Promise<{ adminId: string; email: string; status: string }> {
    const tokenHash = hashOpaqueToken(input.token);
    const admin = await this.repo.findAdminByInviteTokenHash(tokenHash);

    if (!admin || !admin.inviteExpiresAt || admin.inviteExpiresAt <= new Date()) {
      throw ApiError.badRequest('Invalid or expired invitation token');
    }

    const passwordHash = await hashPassword(input.password);
    const updated = await this.repo.completeAdminSetup(admin.id, passwordHash);

    await this.repo.recordAuditEvent({
      actorAdminId: updated.id,
      action: 'ADMIN_SETUP_COMPLETED',
      targetId: updated.id,
      ...meta,
    });

    return {
      adminId: updated.id,
      email: updated.email,
      status: updated.status,
    };
  }

  async login(
    input: { email: string; password: string },
    meta: RequestContextMeta,
  ): Promise<AuthTokensResult> {
    const admin = await this.repo.findAdminByEmail(input.email);

    if (!admin || admin.deletedAt || !admin.passwordHash) {
      await this.repo.recordAuditEvent({
        actorAdminId: admin?.id ?? null,
        action: 'ADMIN_LOGIN_FAILED',
        targetId: admin?.id ?? null,
        metadata: { email: input.email, reason: 'invalid_credentials' },
        ...meta,
      });
      throw ApiError.unauthorized('Invalid email or password');
    }

    const passwordValid = await verifyPassword(admin.passwordHash, input.password);
    if (!passwordValid) {
      await this.repo.recordAuditEvent({
        actorAdminId: admin.id,
        action: 'ADMIN_LOGIN_FAILED',
        targetId: admin.id,
        metadata: { email: input.email, reason: 'bad_password' },
        ...meta,
      });
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (admin.status !== 'ACTIVE') {
      await this.repo.recordAuditEvent({
        actorAdminId: admin.id,
        action: 'ADMIN_LOGIN_BLOCKED',
        targetId: admin.id,
        metadata: { status: admin.status },
        ...meta,
      });
      throw ApiError.forbidden('Administrator account is not active');
    }

    const now = new Date();
    const tokens = await this.issueSessionTokens(admin, meta, now);
    await this.repo.updateLastLogin(admin.id, now);

    await this.repo.recordAuditEvent({
      actorAdminId: admin.id,
      action: 'ADMIN_LOGIN_SUCCESS',
      targetId: admin.id,
      ...meta,
    });

    return tokens;
  }

  async refreshSession(
    rawRefreshToken: string,
    meta: RequestContextMeta,
  ): Promise<AuthTokensResult> {
    const tokenHash = hashOpaqueToken(rawRefreshToken);
    const session = await this.repo.findSessionByTokenHash(tokenHash);

    if (!session) {
      throw ApiError.unauthorized('Invalid refresh token');
    }

    const now = new Date();

    // Reuse detection: if a previously rotated/revoked token is replayed, revoke all sessions.
    if (session.revokedAt) {
      await this.repo.revokeAllAdminSessions(session.adminId, 'refresh_token_reuse_detected', now);
      await this.repo.recordAuditEvent({
        actorAdminId: session.adminId,
        action: 'ADMIN_REFRESH_REUSE_DETECTED',
        targetId: session.id,
        ...meta,
      });
      throw ApiError.unauthorized('Refresh token has been revoked');
    }

    if (session.expiresAt <= now) {
      await this.repo.revokeSession(session.id, 'expired', now);
      throw ApiError.unauthorized('Refresh token has expired');
    }

    const admin = await this.repo.findAdminById(session.adminId);
    if (!admin || admin.deletedAt || admin.status !== 'ACTIVE') {
      await this.repo.revokeAllAdminSessions(session.adminId, 'admin_inactive', now);
      throw ApiError.forbidden('Administrator account is not active');
    }

    await this.repo.revokeSession(session.id, 'rotated', now);
    const nextTokens = await this.issueSessionTokens(admin, meta, now);

    await this.repo.recordAuditEvent({
      actorAdminId: admin.id,
      action: 'ADMIN_TOKEN_REFRESHED',
      targetId: session.id,
      ...meta,
    });

    return nextTokens;
  }

  async logout(
    rawRefreshToken: string | undefined,
    actorAdminId: string | null,
    meta: RequestContextMeta,
  ): Promise<void> {
    const now = new Date();
    if (rawRefreshToken) {
      const tokenHash = hashOpaqueToken(rawRefreshToken);
      const session = await this.repo.findSessionByTokenHash(tokenHash);
      if (session && !session.revokedAt) {
        await this.repo.revokeSession(session.id, 'logout', now);
      }
    } else if (actorAdminId) {
      await this.repo.revokeAllAdminSessions(actorAdminId, 'logout_all', now);
    }

    await this.repo.recordAuditEvent({
      actorAdminId,
      action: 'ADMIN_LOGOUT',
      targetId: actorAdminId,
      ...meta,
    });
  }

  private async issueSessionTokens(
    admin: StoredAdminRecord,
    meta: RequestContextMeta,
    now: Date,
  ): Promise<AuthTokensResult> {
    const { token: accessToken, expiresAt: accessTokenExpiresAt } = signAccessToken(
      {
        sub: admin.id,
        email: admin.email,
        roles: admin.roles,
        permissions: admin.permissions,
      },
      this.config.jwtAccessSecret,
      this.config.jwtAccessTtlSeconds,
    );

    const refreshToken = generateOpaqueToken(48);
    const refreshTokenHash = hashOpaqueToken(refreshToken);
    const refreshExpiresAt = new Date(
      now.getTime() + this.config.refreshTokenTtlDays * 24 * 3600 * 1000,
    );

    await this.repo.createSession({
      adminId: admin.id,
      refreshTokenHash,
      expiresAt: refreshExpiresAt,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      accessToken,
      accessTokenExpiresAt,
      refreshToken,
      refreshTokenExpiresAt: refreshExpiresAt.toISOString(),
      admin: {
        adminId: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        roles: admin.roles,
        permissions: admin.permissions,
      },
    };
  }
}
