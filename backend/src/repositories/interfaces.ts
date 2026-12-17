import type { AdminRole } from '../types/auth.js';

export interface PaginationQuery {
  page: number;
  pageSize: number;
}

export interface PaginatedRepositoryResult<TItem> {
  items: TItem[];
  total: number;
}

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'BLOCKED';
  createdAt: Date;
  updatedAt: Date;
}

export interface UserRepository {
  findMany(
    params: PaginationQuery & { search?: string },
  ): Promise<PaginatedRepositoryResult<UserRecord>>;
  findById(id: string): Promise<UserRecord | null>;
}

export interface AdminRecord {
  id: string;
  userId: string;
  role: AdminRole;
  isActive: boolean;
}

export interface AdminRepository {
  findMany(params: PaginationQuery): Promise<PaginatedRepositoryResult<AdminRecord>>;
  findByUserId(userId: string): Promise<AdminRecord | null>;
}

export interface RoleRecord {
  id: string;
  code: AdminRole;
  name: string;
  permissions: string[];
}

export interface RoleRepository {
  findAll(): Promise<RoleRecord[]>;
}

export interface AuditLogRecord {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  createdAt: Date;
}

export interface AuditLogRepository {
  findMany(params: PaginationQuery): Promise<PaginatedRepositoryResult<AuditLogRecord>>;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  title: string;
  body: string;
  readAt: Date | null;
  createdAt: Date;
}

export interface NotificationRepository {
  findMany(params: PaginationQuery): Promise<PaginatedRepositoryResult<NotificationRecord>>;
}
