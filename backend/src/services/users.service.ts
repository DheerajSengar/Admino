import type { UserStatus } from '@prisma/client';
import type {
  AuditContext,
  PrismaUsersRepository,
  UserListParams,
} from '../repositories/prisma/prismaUsers.repository.js';
import { ApiError } from '../utils/ApiError.js';

export class UsersService {
  constructor(private readonly repo: PrismaUsersRepository) {}

  async listUsers(params: UserListParams, canIncludeDeleted: boolean) {
    return this.repo.list({
      ...params,
      includeDeleted: canIncludeDeleted ? params.includeDeleted : false,
    });
  }

  async getUserById(id: string) {
    const user = await this.repo.findById(id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return user;
  }

  async createUser(
    data: { email: string; fullName: string; externalUserId?: string; status?: UserStatus },
    audit: AuditContext,
  ) {
    const existing = await this.repo.findByEmail(data.email);
    if (existing) {
      throw ApiError.conflict('A user with this email already exists');
    }
    return this.repo.create(data, audit);
  }

  async updateUser(
    id: string,
    data: {
      fullName?: string;
      email?: string;
      avatarUrl?: string | null;
      externalUserId?: string | null;
    },
    audit: AuditContext,
  ) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.deletedAt) {
      throw ApiError.notFound('User not found');
    }

    if (data.email && data.email !== existing.email) {
      const emailOwner = await this.repo.findByEmail(data.email);
      if (emailOwner) {
        throw ApiError.conflict('Email is already in use by another user');
      }
    }

    return this.repo.update(id, data, audit);
  }

  async activateUser(id: string, reason: string | null, audit: AuditContext) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.deletedAt) {
      throw ApiError.notFound('User not found');
    }
    return this.repo.updateStatus(id, 'ACTIVE', 'USER_ACTIVATED', reason, null, audit);
  }

  async suspendUser(
    id: string,
    reason: string,
    suspendedUntilIso: string | undefined,
    audit: AuditContext,
  ) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.deletedAt) {
      throw ApiError.notFound('User not found');
    }

    let suspendedUntil: Date | null = null;
    if (suspendedUntilIso) {
      suspendedUntil = new Date(suspendedUntilIso);
      if (suspendedUntil <= new Date()) {
        throw ApiError.badRequest('suspendedUntil must be a future timestamp');
      }
    }

    return this.repo.updateStatus(id, 'SUSPENDED', 'USER_SUSPENDED', reason, suspendedUntil, audit);
  }

  async blockUser(id: string, reason: string, audit: AuditContext) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.deletedAt) {
      throw ApiError.notFound('User not found');
    }
    return this.repo.updateStatus(id, 'BLOCKED', 'USER_BLOCKED', reason, null, audit);
  }

  async softDeleteUser(id: string, reason: string | null, audit: AuditContext) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.deletedAt) {
      throw ApiError.notFound('User not found');
    }
    return this.repo.softDelete(id, reason, audit);
  }

  async restoreUser(id: string, reason: string | null, audit: AuditContext) {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw ApiError.notFound('User not found');
    }
    if (!existing.deletedAt) {
      throw ApiError.conflict('User is not deleted');
    }
    return this.repo.restore(id, reason, audit);
  }
}
