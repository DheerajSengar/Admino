# AdminFlow — Proposed Database Design (`DATABASE_DESIGN.md`)

**Status:** **APPLIED (Initial Migration `20261126121814_init`)** — Applied to local `adminflow_dev` (`localhost:5433`) using least-privilege shadow database `adminflow_shadow`.  
**Database:** PostgreSQL 14 (`adminflow_dev` on `localhost:5433`)  
**ORM:** Prisma (`backend/prisma/schema.prisma`, `backend/prisma/migrations/20261126121814_init/migration.sql`)

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    Admin ||--o{ AdminRole : "assigned"
    Admin ||--o{ AdminSession : "owns"
    Role ||--o{ AdminRole : "granted to"
    Role ||--o{ RolePermission : "includes"
    Permission ||--o{ RolePermission : "mapped in"
    Admin ||--o{ AuditLog : "performs (SetNull)"
    User ||--o{ AuditLog : "targeted by (SetNull)"
    User ||--o{ Notification : "receives"
```

---

## 2. Core Models & Relationships

1. **`Admin` (`admins`):**
   - Stores logically separate administrator accounts (`id` UUID, `email` unique, `fullName`, `passwordHash` using **Argon2id**, `status`: `ACTIVE | SUSPENDED | DISABLED`, `lastLoginAt`, `deletedAt`, `createdAt`, `updatedAt`).
   - Never stores plain-text passwords (`passwordHash` only).
   - Relationships: `1:N` with `AdminRole`, `1:N` with `AdminSession`, `1:N` with `AuditLog` (`onDelete: SetNull`).

2. **`AdminSession` (`admin_sessions`):**
   - Secure session and refresh-token management (`id` UUID, `adminId` FK → `Admin.id`, `refreshTokenHash` unique, `expiresAt`, `revokedAt`, `revokedReason`, `ipAddress`, `userAgent`, `createdAt`, `updatedAt`).
   - Stores only hashed refresh tokens (never raw tokens) and supports immediate revocation (`revokedAt`) and scheduled expiry (`expiresAt`).
   - Relationships: `N:1` with `Admin` (`onDelete: Cascade`).

3. **`User` (`users`):**
   - Stores application users managed via AdminFlow (`id` UUID, `externalUserId` optional unique, `email` unique, `fullName`, `avatarUrl`, `status`: `ACTIVE | SUSPENDED | BLOCKED`, `statusReason`, `suspendedUntil`, `lastLoginAt`, `deletedAt`, `createdAt`, `updatedAt`).
   - Logically separate from `Admin` so application user accounts and admin panel operators do not share credentials or privileges.
   - Relationships: `1:N` with `AuditLog` (`onDelete: SetNull`), `1:N` with `Notification`.

4. **`Role` (`roles`):**
   - Defines canonical RBAC roles via `RoleCode` enum (`SUPER_ADMIN`, `ADMIN`, `MODERATOR`), `name`, `description`, `createdAt`, `updatedAt`.
   - Relationships: `1:N` with `AdminRole`, `1:N` with `RolePermission`.

5. **`Permission` (`permissions`):**
   - Defines granular system operation keys (`key` unique, e.g., `users:read`, `users:delete`, `admins:manage`), `description`, `createdAt`, `updatedAt`.
   - Relationships: `1:N` with `RolePermission`.

6. **`AdminRole` (`admin_roles`):**
   - Join table assigning roles to admins with composite primary key `(adminId, roleId)`, `assignedByAdminId` (optional FK → `Admin.id` with `onDelete: SetNull`), and `assignedAt`.
   - Uses `onDelete: Cascade` on `adminId`, `onDelete: SetNull` on `assignedByAdminId` (preserving role assignments if the assigning admin is deleted), and `onDelete: Restrict` on `roleId` to prevent deleting an in-use role.

7. **`RolePermission` (`role_permissions`):**
   - Join table mapping roles to permissions with composite primary key `(roleId, permissionId)` and `assignedAt`.

8. **`AuditLog` (`audit_logs`):**
   - Immutable historical record of sensitive administrative actions (`id`, `actorAdminId`, `action`, `targetType`, `targetId`, `targetUserId`, `metadata` `JsonB`, `ipAddress`, `userAgent`, `createdAt`).
   - Omits `updatedAt` by design; uses `onDelete: SetNull` on `actorAdminId` and `targetUserId` so historical audit records are preserved even if an admin or user is later removed.

9. **`Notification` (`notifications`):**
   - Supporting model for user notifications (`id`, `recipientId` FK → `User.id` with `onDelete: Cascade`, `title`, `body`, `category`, `readAt`, `createdAt`). Admin inbox notifications are intentionally deferred.

---

## 3. Important Indexes & Constraints

- **Unique Constraints:**
  - `admins.email`, `admin_sessions.refresh_token_hash`, `users.email`, `users.external_user_id`, `roles.code`, `permissions.key`.
- **Composite Primary Keys:**
  - `admin_roles(admin_id, role_id)` (enforces uniqueness and prevents duplicate admin-role assignments while allowing multiple distinct roles per admin), `role_permissions(role_id, permission_id)`.
- **Performance Indexes:**
  - `admins(status, deleted_at)`, `admins(created_at DESC)`
  - `admin_sessions(admin_id, revoked_at, expires_at)`, `admin_sessions(expires_at)`
  - `users(status, created_at DESC)`, `users(deleted_at)`, `users(full_name)`
  - `admin_roles(role_id)`, `admin_roles(assigned_by_admin_id)`, `role_permissions(permission_id)`
  - `audit_logs(created_at DESC)`, `audit_logs(actor_admin_id, created_at DESC)`, `audit_logs(target_type, target_id)`, `audit_logs(target_user_id, created_at DESC)`
  - `notifications(recipient_id, read_at, created_at DESC)`

---

## 4. Integration Limitation (Existing Application Users)

- **Important:** This `adminflow_dev` PostgreSQL database does **not** automatically contain the existing application's users.
- Because `Admin` and `User` are logically separate and no existing application database schema or API has been connected yet, `users.external_user_id` is provided as a nullable unique bridge key.
- Before production use, an integration decision is required: either synchronize/import canonical users into `users` via `external_user_id`, or adapt `UserRepository` to query the existing application's database/API directly.

---

## 5. Approved Security Decisions & Pending Package Approvals

- **Multi-Role Admins:** `AdminRole` allows multiple roles per `Admin`, with composite PK `(admin_id, role_id)` preventing duplicate assignments.
- **Argon2id Password Hashing:** Approved for `Admin.passwordHash`. Requires installing `argon2` in `backend/` (pending explicit package approval).
- **Hashed Refresh-Token Sessions:** `AdminSession` stores only `refreshTokenHash`, `expiresAt`, and `revokedAt` so compromised tokens or deactivated admins can be revoked immediately.
- **User Sync Deferred:** `users.external_user_id` remains an optional unique bridge field; synchronization will not be implemented until the existing application backend is available.

---

## 6. Future Integrations (Out of Scope for Initial Setup)

- **Redis:** Session/token revocation list, rate limiting, and dashboard stats caching.
- **Cloudinary / S3:** External object storage for avatar uploads (`avatar_url`).
- **FCM (Firebase Cloud Messaging):** Push notification delivery.
- **Docker:** Containerized local/production orchestration.
