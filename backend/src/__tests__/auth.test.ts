import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { errorHandler } from '../middleware/errorHandler.js';
import { notFoundHandler } from '../middleware/notFoundHandler.js';
import { requestIdMiddleware } from '../middleware/requestId.js';
import type {
  AdminAuthRepository,
  AuthAuditEventInput,
  CreateInvitedAdminInput,
  CreateSessionInput,
  StoredAdminRecord,
  StoredAdminSessionRecord,
} from '../repositories/auth.repository.js';
import { createAuthRouter } from '../routes/auth.routes.js';
import { AdminAuthService } from '../services/auth.service.js';
import { ADMIN_ROLES } from '../types/auth.js';
import { hashPassword } from '../utils/password.js';

const TEST_SECRET = 'test-jwt-access-secret-minimum-32-chars';

class TestAuthRepo implements AdminAuthRepository {
  public admins = new Map<string, StoredAdminRecord>();
  public sessions = new Map<string, StoredAdminSessionRecord>();
  public auditLogs: AuthAuditEventInput[] = [];

  async findAdminByEmail(email: string): Promise<StoredAdminRecord | null> {
    return [...this.admins.values()].find((a) => a.email === email) ?? null;
  }

  async findAdminById(adminId: string): Promise<StoredAdminRecord | null> {
    return this.admins.get(adminId) ?? null;
  }

  async findAdminByInviteTokenHash(inviteTokenHash: string): Promise<StoredAdminRecord | null> {
    return [...this.admins.values()].find((a) => a.inviteTokenHash === inviteTokenHash) ?? null;
  }

  async createInvitedAdmin(input: CreateInvitedAdminInput): Promise<StoredAdminRecord> {
    const id = randomUUID();
    const record: StoredAdminRecord = {
      id,
      email: input.email,
      fullName: input.fullName,
      passwordHash: null,
      status: 'DISABLED',
      roles: input.roles,
      permissions: ['users:read'],
      inviteTokenHash: input.inviteTokenHash,
      inviteExpiresAt: input.inviteExpiresAt,
      deletedAt: null,
    };
    this.admins.set(id, record);
    return record;
  }

  async completeAdminSetup(adminId: string, passwordHash: string): Promise<StoredAdminRecord> {
    const existing = this.admins.get(adminId);
    if (!existing) throw new Error('Admin not found');
    const updated: StoredAdminRecord = {
      ...existing,
      passwordHash,
      status: 'ACTIVE',
      inviteTokenHash: null,
      inviteExpiresAt: null,
    };
    this.admins.set(adminId, updated);
    return updated;
  }

  async updateLastLogin(adminId: string, loggedInAt: Date): Promise<void> {
    const existing = this.admins.get(adminId);
    if (existing) {
      this.admins.set(adminId, { ...existing, lastLoginAt: loggedInAt });
    }
  }

  async createSession(input: CreateSessionInput): Promise<StoredAdminSessionRecord> {
    const session: StoredAdminSessionRecord = {
      id: randomUUID(),
      adminId: input.adminId,
      refreshTokenHash: input.refreshTokenHash,
      expiresAt: input.expiresAt,
      revokedAt: null,
      revokedReason: null,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    };
    this.sessions.set(session.id, session);
    return session;
  }

  async findSessionByTokenHash(refreshTokenHash: string): Promise<StoredAdminSessionRecord | null> {
    return [...this.sessions.values()].find((s) => s.refreshTokenHash === refreshTokenHash) ?? null;
  }

  async revokeSession(sessionId: string, reason: string, revokedAt: Date): Promise<void> {
    const existing = this.sessions.get(sessionId);
    if (existing) {
      this.sessions.set(sessionId, { ...existing, revokedAt, revokedReason: reason });
    }
  }

  async revokeAllAdminSessions(adminId: string, reason: string, revokedAt: Date): Promise<void> {
    for (const [id, session] of this.sessions.entries()) {
      if (session.adminId === adminId && !session.revokedAt) {
        this.sessions.set(id, { ...session, revokedAt, revokedReason: reason });
      }
    }
  }

  async recordAuditEvent(event: AuthAuditEventInput): Promise<void> {
    this.auditLogs.push(event);
  }
}

let server: Server;
let baseUrl: string;
const repo = new TestAuthRepo();

before(async () => {
  const superAdminId = randomUUID();
  repo.admins.set(superAdminId, {
    id: superAdminId,
    email: 'super@adminflow.test',
    fullName: 'Super Admin',
    passwordHash: await hashPassword('SuperStrong123!'),
    status: 'ACTIVE',
    roles: [ADMIN_ROLES.SUPER_ADMIN],
    permissions: ['admins:manage', 'users:read'],
    deletedAt: null,
  });

  const authService = new AdminAuthService(repo, {
    jwtAccessSecret: TEST_SECRET,
    jwtAccessTtlSeconds: 900,
    refreshTokenTtlDays: 7,
    inviteTtlHours: 24,
  });

  const app = express();
  app.use(requestIdMiddleware);
  app.use(express.json());
  app.use(
    '/api/v1/auth',
    createAuthRouter(authService, {
      accessSecretProvider: () => TEST_SECRET,
      loginRateLimitMax: 25,
    }),
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe('Admin Authentication & Session Flow', () => {
  it('completes invite, Argon2id setup, login, failed login audit, protected route, rotation, reuse detection, and logout', async () => {
    // 1. Unauthenticated /session is rejected
    const unauthRes = await fetch(`${baseUrl}/api/v1/auth/session`);
    assert.equal(unauthRes.status, 401);

    // 2. Failed login records ADMIN_LOGIN_FAILED
    const badLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'super@adminflow.test', password: 'WrongPassword1!' }),
    });
    assert.equal(badLoginRes.status, 401);
    assert.ok(repo.auditLogs.some((e) => e.action === 'ADMIN_LOGIN_FAILED'));

    // 3. Super Admin login succeeds and stores hashed refresh token
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'super@adminflow.test', password: 'SuperStrong123!' }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as {
      data: { accessToken: string; refreshToken: string };
    };
    assert.ok(loginBody.data.accessToken);
    assert.ok(loginBody.data.refreshToken);

    const storedSession = [...repo.sessions.values()][0];
    assert.ok(storedSession);
    assert.notEqual(storedSession.refreshTokenHash, loginBody.data.refreshToken);

    // 4. Protected /session succeeds with Bearer token
    const sessionRes = await fetch(`${baseUrl}/api/v1/auth/session`, {
      headers: { Authorization: `Bearer ${loginBody.data.accessToken}` },
    });
    assert.equal(sessionRes.status, 200);

    // 5. Invite a new Moderator admin
    const inviteRes = await fetch(`${baseUrl}/api/v1/auth/invite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginBody.data.accessToken}`,
      },
      body: JSON.stringify({
        email: 'mod@adminflow.test',
        fullName: 'Moderator One',
        roles: [ADMIN_ROLES.MODERATOR],
      }),
    });
    assert.equal(inviteRes.status, 201);
    const inviteBody = (await inviteRes.json()) as {
      data: { adminId: string; setupToken: string };
    };

    // 6. Complete setup with Argon2id password
    const setupRes = await fetch(`${baseUrl}/api/v1/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: inviteBody.data.setupToken,
        password: 'ModeratorPass123!',
      }),
    });
    assert.equal(setupRes.status, 200);
    const modRecord = repo.admins.get(inviteBody.data.adminId);
    assert.ok(modRecord?.passwordHash?.startsWith('$argon2id$'));

    // 7. Moderator cannot call /invite (403 FORBIDDEN)
    const modLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'mod@adminflow.test', password: 'ModeratorPass123!' }),
    });
    const modTokens = (await modLoginRes.json()) as {
      data: { accessToken: string; refreshToken: string };
    };
    const forbiddenInvite = await fetch(`${baseUrl}/api/v1/auth/invite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${modTokens.data.accessToken}`,
      },
      body: JSON.stringify({
        email: 'x@adminflow.test',
        fullName: 'X',
        roles: [ADMIN_ROLES.MODERATOR],
      }),
    });
    assert.equal(forbiddenInvite.status, 403);

    // 8. Refresh token rotation + reuse detection
    const refreshRes = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: modTokens.data.refreshToken }),
    });
    assert.equal(refreshRes.status, 200);
    const rotatedBody = (await refreshRes.json()) as {
      data: { refreshToken: string };
    };
    assert.notEqual(rotatedBody.data.refreshToken, modTokens.data.refreshToken);

    // Replaying old refresh token triggers reuse detection and revokes all sessions
    const replayRes = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: modTokens.data.refreshToken }),
    });
    assert.equal(replayRes.status, 401);
    assert.ok(repo.auditLogs.some((e) => e.action === 'ADMIN_REFRESH_REUSE_DETECTED'));

    // 9. Logout revokes session
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: loginBody.data.refreshToken }),
    });
    assert.equal(logoutRes.status, 200);
    assert.ok(repo.auditLogs.some((e) => e.action === 'ADMIN_LOGOUT'));
  });

  it('enforces rate limiting on auth endpoints', async () => {
    const limitedApp = express();
    limitedApp.use(requestIdMiddleware);
    limitedApp.use(express.json());
    const authService = new AdminAuthService(repo, {
      jwtAccessSecret: TEST_SECRET,
      jwtAccessTtlSeconds: 900,
      refreshTokenTtlDays: 7,
      inviteTtlHours: 24,
    });
    limitedApp.use(
      '/api/v1/auth',
      createAuthRouter(authService, {
        accessSecretProvider: () => TEST_SECRET,
        loginRateLimitMax: 2,
      }),
    );
    limitedApp.use(errorHandler);

    const s = limitedApp.listen(0);
    const addr = s.address();
    const url = addr && typeof addr === 'object' ? `http://127.0.0.1:${addr.port}` : '';

    try {
      await fetch(`${url}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nobody@test.com', password: 'x' }),
      });
      await fetch(`${url}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nobody@test.com', password: 'x' }),
      });
      const third = await fetch(`${url}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nobody@test.com', password: 'x' }),
      });
      assert.equal(third.status, 429);
    } finally {
      await new Promise<void>((resolve) => s.close(() => resolve()));
    }
  });
});
