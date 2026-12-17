# AdminFlow — REST API Contract (`API_CONTRACT.md`)

**Status:** **PROPOSED (Design Specification — Not Implemented)**  
**Base Path:** `/api/v1`  
**Transport:** REST over HTTPS (`application/json`)

> **Important:** Health/readiness (`GET /api/v1/health`, `GET /api/v1/ready`) are implemented. All module endpoints below are **PROPOSED** contracts aligned with `backend/src/types/api.ts` and `backend/src/utils/ApiError.ts` and are currently mounted as `501 NOT_IMPLEMENTED` placeholders until backend/database implementation is approved.

---

## 1. Standard Response & Error Envelopes

### Success Response (`ApiSuccessResponse<T>`)

```json
{
  "success": true,
  "data": {},
  "requestId": "uuid"
}
```

### Paginated Response (`ApiPaginatedResponse<T>`)

```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 0,
    "totalPages": 1
  },
  "requestId": "uuid"
}
```

### Error Response (`ApiErrorResponse`)

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": {
      "email": ["Invalid email address"]
    }
  },
  "requestId": "uuid"
}
```

### Standard HTTP Status Codes

- `200 OK`: Successful read or state transition.
- `201 Created`: Resource created.
- `400 Bad Request`: `VALIDATION_ERROR` / `BAD_REQUEST`.
- `401 Unauthorized`: `UNAUTHORIZED` (missing/expired/invalid session).
- `403 Forbidden`: `FORBIDDEN` (authenticated but insufficient `AdminRole` or self-protection rule).
- `404 Not Found`: `NOT_FOUND`.
- `409 Conflict`: `CONFLICT` (duplicate email, invalid state transition, last `SUPER_ADMIN` guard).
- `500 Internal Server Error`: `INTERNAL_SERVER_ERROR`.
- `501 Not Implemented`: `NOT_IMPLEMENTED` (current placeholder status).

---

## 2. Standard Pagination, Search, Filtering & Sorting Query Params

Used across list endpoints (`GET /users`, `GET /admins`, `GET /audit-logs`, `GET /notifications`):

- `page`: `integer >= 1` (default `1`)
- `pageSize`: `integer 1..100` (default `20`)
- `search`: `string` (trimmed, max `100` chars; matches email/name where applicable)
- `sortBy`: allowlisted column name per resource (reject unknown columns with `400 VALIDATION_ERROR`)
- `sortDir`: `'asc' | 'desc'` (default `'desc'`)

---

## 3. Proposed Module Endpoints

### 3.1 Authentication (`/api/v1/auth`) — _PROPOSED_

| Method & Path               | Purpose                            | Request Body / Params          | Success (`200`)                                                    |
| --------------------------- | ---------------------------------- | ------------------------------ | ------------------------------------------------------------------ |
| `POST /api/v1/auth/login`   | Authenticate admin & issue session | `{ email, password }`          | `{ admin: { adminId, userId, email, fullName, role }, expiresAt }` |
| `POST /api/v1/auth/logout`  | Revoke current admin session       | None (session cookie/token)    | `{ loggedOut: true }`                                              |
| `POST /api/v1/auth/refresh` | Refresh active session             | Session cookie / refresh token | `{ expiresAt }`                                                    |
| `GET /api/v1/auth/session`  | Hydrate current `AuthSession`      | None (auth required)           | `{ adminId, userId, email, fullName, role, permissions }`          |

### 3.2 Dashboard Statistics (`/api/v1/dashboard`) — _PROPOSED_

| Method & Path                    | Purpose                        | Query Params                          | Success (`200`)                                                          |
| -------------------------------- | ------------------------------ | ------------------------------------- | ------------------------------------------------------------------------ |
| `GET /api/v1/dashboard/stats`    | User & admin summary counts    | Optional `range` (`7d \| 30d \| 90d`) | `{ totalUsers, activeUsers, suspendedUsers, blockedUsers, totalAdmins }` |
| `GET /api/v1/dashboard/activity` | Recent administrative activity | `limit` (`1..50`, default `10`)       | `AuditLogRecord[]`                                                       |

### 3.3 User Management (`/api/v1/users`) — _PROPOSED_

| Method & Path                     | Purpose                           | Request / Query                                                                                                                              | Success Status & Data                    |
| --------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `GET /api/v1/users`               | Paginated user directory          | `page`, `pageSize`, `search`, `status` (`ACTIVE\|SUSPENDED\|BLOCKED`), `includeDeleted` (`boolean`, `SUPER_ADMIN` only), `sortBy`, `sortDir` | `200` `ApiPaginatedResponse<UserRecord>` |
| `GET /api/v1/users/:id`           | Single user details (`id` UUID)   | `params.id` (UUID)                                                                                                                           | `200` `UserRecord`                       |
| `POST /api/v1/users`              | Create canonical user             | `{ email, fullName, status? }`                                                                                                               | `201` `UserRecord`                       |
| `PATCH /api/v1/users/:id`         | Update user profile fields        | `{ fullName?, email?, avatarUrl? }`                                                                                                          | `200` `UserRecord`                       |
| `POST /api/v1/users/:id/activate` | Reactivate suspended/blocked user | `{ reason? }`                                                                                                                                | `200` `UserRecord`                       |
| `POST /api/v1/users/:id/suspend`  | Temporarily suspend user          | `{ reason (min 3 chars), suspendedUntil? (ISO datetime) }`                                                                                   | `200` `UserRecord`                       |
| `POST /api/v1/users/:id/block`    | Block user & revoke sessions      | `{ reason (min 3 chars) }`                                                                                                                   | `200` `UserRecord`                       |
| `DELETE /api/v1/users/:id`        | Soft-delete user (`deletedAt`)    | `{ reason? }`                                                                                                                                | `200` `{ id, deletedAt }`                |
| `POST /api/v1/users/:id/restore`  | Restore soft-deleted user         | `{ reason? }`                                                                                                                                | `200` `UserRecord`                       |

### 3.4 Administrator Management (`/api/v1/admins`) — _PROPOSED_

| Method & Path                     | Purpose                      | Request / Query                                                             | Success Status & Data                     |
| --------------------------------- | ---------------------------- | --------------------------------------------------------------------------- | ----------------------------------------- |
| `GET /api/v1/admins`              | List administrator accounts  | `page`, `pageSize`, `role`, `isActive`                                      | `200` `ApiPaginatedResponse<AdminRecord>` |
| `POST /api/v1/admins`             | Promote/invite user to admin | `{ userId (UUID) OR email, roleCode: 'SUPER_ADMIN'\|'ADMIN'\|'MODERATOR' }` | `201` `AdminRecord`                       |
| `PATCH /api/v1/admins/:id/role`   | Change admin role            | `{ roleCode: 'SUPER_ADMIN'\|'ADMIN'\|'MODERATOR' }`                         | `200` `AdminRecord`                       |
| `PATCH /api/v1/admins/:id/status` | Enable/disable admin access  | `{ isActive: boolean, reason? }`                                            | `200` `AdminRecord`                       |

### 3.5 Roles & Permissions (`/api/v1/roles`) — _PROPOSED_

| Method & Path                       | Purpose                            | Request / Query                | Success Status & Data      |
| ----------------------------------- | ---------------------------------- | ------------------------------ | -------------------------- |
| `GET /api/v1/roles`                 | List roles & assigned permissions  | None                           | `200` `RoleRecord[]`       |
| `GET /api/v1/permissions`           | List all canonical permission keys | None                           | `200` `PermissionRecord[]` |
| `PUT /api/v1/roles/:id/permissions` | Replace permissions for a role     | `{ permissionKeys: string[] }` | `200` `RoleRecord`         |

### 3.6 Notifications (`/api/v1/notifications`) — _PROPOSED_

| Method & Path                          | Purpose                      | Request / Query                                   | Success Status & Data                            |
| -------------------------------------- | ---------------------------- | ------------------------------------------------- | ------------------------------------------------ |
| `GET /api/v1/notifications`            | List notifications           | `page`, `pageSize`, `unreadOnly?`, `recipientId?` | `200` `ApiPaginatedResponse<NotificationRecord>` |
| `POST /api/v1/notifications`           | Create/dispatch notification | `{ recipientIds: UUID[], title, body, category }` | `201` `{ createdCount }`                         |
| `PATCH /api/v1/notifications/:id/read` | Mark notification as read    | `params.id` (UUID)                                | `200` `NotificationRecord`                       |

### 3.7 Activity & Audit Logs (`/api/v1/audit-logs`) — _PROPOSED_

| Method & Path            | Purpose                        | Query Params                                                                                | Success Status & Data                        |
| ------------------------ | ------------------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `GET /api/v1/audit-logs` | Read-only immutable audit logs | `page`, `pageSize`, `actorId`, `action`, `targetType`, `targetId`, `from` (ISO), `to` (ISO) | `200` `ApiPaginatedResponse<AuditLogRecord>` |

### 3.8 Admin Profile & Settings (`/api/v1/profile`) — _PROPOSED_

| Method & Path                   | Purpose                   | Request Body                       | Success Status & Data                                         |
| ------------------------------- | ------------------------- | ---------------------------------- | ------------------------------------------------------------- |
| `GET /api/v1/profile`           | Get current admin profile | None                               | `200` `{ adminId, userId, email, fullName, avatarUrl, role }` |
| `PATCH /api/v1/profile`         | Update own profile fields | `{ fullName?, avatarUrl? }`        | `200` `{ adminId, userId, email, fullName, avatarUrl, role }` |
| `POST /api/v1/profile/password` | Change own password       | `{ currentPassword, newPassword }` | `200` `{ updated: true }`                                     |
