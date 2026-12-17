# AdminFlow — Server-Side RBAC Matrix (`RBAC_MATRIX.md`)

**Status:** **PROPOSED (Design Specification — Not Implemented)**

> Client-side role checks in `src/utils/permissions.ts` and `src/navigation/ProtectedRoute.tsx` are for UX only. All permissions below **must** be enforced by Express middleware and service-layer guards on the backend.
>
> **Multi-Role Evaluation:** An `Admin` can hold multiple `AdminRole` assignments (`(adminId, roleId)` unique). Effective server-side permissions are computed as the union of all `RolePermission` entries across the admin's assigned roles, evaluated on every request against `Admin.status === 'ACTIVE'` and a non-revoked, non-expired `AdminSession`.

---

## 1. Role Definitions

| Role Code     | Scope                                                                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SUPER_ADMIN` | Full platform administration, admin account & role management, destructive user actions, user restoration, and system-level settings.                                  |
| `ADMIN`       | Operational user management (create, edit, suspend, block, delete), notifications, and audit log viewing. Cannot manage admin accounts or roles.                       |
| `MODERATOR`   | Read-only user/audit access plus reversible moderation (`suspend` / `block` / `activate` subject to target guards). Cannot create/delete users or manage admins/roles. |

---

## 2. Endpoint & Operation Permission Matrix

| Permission Key        | Endpoint / Operation                             | `SUPER_ADMIN` |   `ADMIN`    | `MODERATOR`  | Additional Server-Side Guard                               |
| --------------------- | ------------------------------------------------ | :-----------: | :----------: | :----------: | ---------------------------------------------------------- |
| `dashboard:read`      | `GET /api/v1/dashboard/*`                        |     Allow     |    Allow     |    Allow     | Valid active `Admin` + `AdminSession`                      |
| `users:read`          | `GET /api/v1/users`, `GET /users/:id`            |     Allow     |    Allow     |    Allow     | `includeDeleted=true` restricted to `SUPER_ADMIN`          |
| `users:create`        | `POST /api/v1/users`                             |     Allow     |    Allow     | Deny (`403`) | Unique email check                                         |
| `users:update`        | `PATCH /api/v1/users/:id`                        |     Allow     |    Allow     | Deny (`403`) | Input validated with Zod                                   |
| `users:moderate`      | `POST /users/:id/suspend`, `/block`, `/activate` |     Allow     |    Allow     |    Allow     | Audit log required with reason                             |
| `users:delete`        | `DELETE /api/v1/users/:id`                       |     Allow     |    Allow     | Deny (`403`) | Soft delete (`deletedAt`)                                  |
| `users:restore`       | `POST /api/v1/users/:id/restore`                 |     Allow     | Deny (`403`) | Deny (`403`) | `SUPER_ADMIN` only                                         |
| `admins:read`         | `GET /api/v1/admins`                             |     Allow     | Deny (`403`) | Deny (`403`) | `SUPER_ADMIN` only                                         |
| `admins:manage`       | `POST /admins`, `PATCH /admins/:id/*`            |     Allow     | Deny (`403`) | Deny (`403`) | Cannot deactivate/demote self or last active `SUPER_ADMIN` |
| `roles:read`          | `GET /api/v1/roles`, `GET /permissions`          |     Allow     | Deny (`403`) | Deny (`403`) | `SUPER_ADMIN` only                                         |
| `roles:manage`        | `PUT /api/v1/roles/:id/permissions`              |     Allow     | Deny (`403`) | Deny (`403`) | Cannot strip core `SUPER_ADMIN` permissions                |
| `notifications:read`  | `GET /api/v1/notifications`                      |     Allow     |    Allow     |    Allow     | Scoped to recipient/system notifications                   |
| `notifications:write` | `POST /api/v1/notifications`                     |     Allow     |    Allow     | Deny (`403`) | Valid recipient UUIDs                                      |
| `audit:read`          | `GET /api/v1/audit-logs`                         |     Allow     |    Allow     |    Scoped    | `MODERATOR` sees moderation actions only                   |
| `profile:manage`      | `GET/PATCH /api/v1/profile*`                     |     Allow     |    Allow     |    Allow     | Always scoped to `req.admin.adminId`                       |
