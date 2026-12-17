import type { PaginationMeta } from '../types/api.js';
import type {
  AdminRecord,
  AuditLogRecord,
  NotificationRecord,
  PaginationQuery,
  RoleRecord,
  UserRecord,
} from '../repositories/interfaces.js';

export interface ServiceListResult<TItem> {
  items: TItem[];
  meta: PaginationMeta;
}

export interface AuthService {
  getSession(userId: string): Promise<AdminRecord | null>;
}

export interface UserService {
  listUsers(query: PaginationQuery & { search?: string }): Promise<ServiceListResult<UserRecord>>;
  getUserById(id: string): Promise<UserRecord>;
}

export interface AdminService {
  listAdmins(query: PaginationQuery): Promise<ServiceListResult<AdminRecord>>;
}

export interface RoleService {
  listRoles(): Promise<RoleRecord[]>;
}

export interface NotificationService {
  listNotifications(query: PaginationQuery): Promise<ServiceListResult<NotificationRecord>>;
}

export interface AuditLogService {
  listAuditLogs(query: PaginationQuery): Promise<ServiceListResult<AuditLogRecord>>;
}
