import type { AdminRole, AdminStatus } from '../types/auth.js';

export interface StoredAdminRecord {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string | null;
  status: AdminStatus;
  roles: AdminRole[];
  permissions: string[];
  inviteTokenHash?: string | null;
  inviteExpiresAt?: Date | null;
  lastLoginAt?: Date | null;
  deletedAt?: Date | null;
}

export interface StoredAdminSessionRecord {
  id: string;
  adminId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  revokedReason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface CreateInvitedAdminInput {
  email: string;
  fullName: string;
  roles: AdminRole[];
  assignedByAdminId: string;
  inviteTokenHash: string;
  inviteExpiresAt: Date;
}

export interface CreateSessionInput {
  adminId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AuthAuditEventInput {
  actorAdminId: string | null;
  action: string;
  targetId: string | null;
  metadata?: Record<string, unknown>;
  ipAddress: string | null;
  userAgent: string | null;
}

/**
 * Persistence boundary for Admin Authentication & Session Management.
 * Implemented by the Firestore data layer once `firebase-admin` is approved and installed.
 */
export interface AdminAuthRepository {
  findAdminByEmail(email: string): Promise<StoredAdminRecord | null>;
  findAdminById(adminId: string): Promise<StoredAdminRecord | null>;
  findAdminByInviteTokenHash(inviteTokenHash: string): Promise<StoredAdminRecord | null>;
  createInvitedAdmin(input: CreateInvitedAdminInput): Promise<StoredAdminRecord>;
  completeAdminSetup(adminId: string, passwordHash: string): Promise<StoredAdminRecord>;
  updateLastLogin(adminId: string, loggedInAt: Date): Promise<void>;

  createSession(input: CreateSessionInput): Promise<StoredAdminSessionRecord>;
  findSessionByTokenHash(refreshTokenHash: string): Promise<StoredAdminSessionRecord | null>;
  revokeSession(sessionId: string, reason: string, revokedAt: Date): Promise<void>;
  revokeAllAdminSessions(adminId: string, reason: string, revokedAt: Date): Promise<void>;

  recordAuditEvent(event: AuthAuditEventInput): Promise<void>;
}
