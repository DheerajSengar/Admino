# AdminFlow — Business Logic & Workflows (`BUSINESS_LOGIC.md`)

**Status:** **PROPOSED (Design Specification — Not Implemented)**

---

## 1. Layer Responsibilities Per Module

| Layer                                          | Responsibility                                                                                                                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Routes** (`backend/src/routes/`)             | Mounts HTTP paths, attaches `authenticateAdmin`, `requireRole`/`requirePermission`, and `validateRequest(zodSchema)`, and delegates to controllers.                    |
| **Controllers** (`backend/src/controllers/`)   | Extracts validated `req.params`, `req.query`, `req.body`, and `req.admin`; calls service; formats response via `sendSuccess` / `sendPaginated`. Zero SQL/Prisma calls. |
| **Services** (`backend/src/services/`)         | Enforces business rules, state transitions, self-protection checks, Prisma `$transaction` boundaries, and audit log emission.                                          |
| **Repositories** (`backend/src/repositories/`) | Executes parameterized Prisma queries against PostgreSQL and maps records to typed domain DTOs.                                                                        |

---

## 2. User Lifecycle Workflows (`PROPOSED`)

### State Machine

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Create / Invite
    ACTIVE --> SUSPENDED : Suspend (reason + optional expiry)
    ACTIVE --> BLOCKED : Block (reason)
    SUSPENDED --> ACTIVE : Activate / Expiry elapsed
    SUSPENDED --> BLOCKED : Escalate to Block
    BLOCKED --> ACTIVE : Activate (Admin / Super Admin)
    ACTIVE --> SOFT_DELETED : Soft Delete (deletedAt set)
    SUSPENDED --> SOFT_DELETED : Soft Delete (deletedAt set)
    BLOCKED --> SOFT_DELETED : Soft Delete (deletedAt set)
    SOFT_DELETED --> ACTIVE : Restore (Super Admin only)
```

### Lifecycle Rules

1. **Creation:** Validate unique `email` (case-insensitive normalized). Return `409 CONFLICT` on duplicate. Create `User` with `status: ACTIVE` + write `USER_CREATED` audit log.
2. **Activation:** Sets `status = ACTIVE`, clears `statusReason` and `suspendedUntil`, writes `USER_ACTIVATED` audit log.
3. **Suspension:** Requires `reason`; optional `suspendedUntil` must be a future timestamp. Sets `status = SUSPENDED`, writes `USER_SUSPENDED` audit log.
4. **Blocking:** Requires `reason`. Sets `status = BLOCKED`, writes `USER_BLOCKED` audit log.
5. **Soft Deletion:** Sets `deletedAt = now()` and writes `USER_DELETED` audit log.
6. **Restoration:** `SUPER_ADMIN` only. Clears `deletedAt`, restores `status = ACTIVE`, writes `USER_RESTORED` audit log.
7. **External App Integration Limitation:** `users.external_user_id` is an optional unique bridge field; user synchronization with the existing application is deferred until the external backend is available.

---

## 3. Administrator Authentication, Session & Role Assignment Workflows (`PROPOSED`)

1. **Admin Password & Session Security:**
   - Passwords are verified against `Admin.passwordHash` using **Argon2id** (never plain-text).
   - Successful login creates an `AdminSession` storing `refreshTokenHash` (never raw token), `expiresAt`, `ipAddress`, and `userAgent`.
   - Logout, refresh rotation, suspension, or deactivation sets `AdminSession.revokedAt` immediately.
2. **Multi-Role Assignment (`AdminRole`):**
   - `SUPER_ADMIN` only.
   - An `Admin` may hold multiple distinct roles (`SUPER_ADMIN`, `ADMIN`, `MODERATOR`); the composite PK `(adminId, roleId)` prevents duplicate assignments.
   - **Self-Demotion & Last-Super-Admin Guard:** Cannot remove `SUPER_ADMIN` from the last active `SUPER_ADMIN` in the system (`409 CONFLICT`).
   - Updates `AdminRole` inside `$transaction` and writes `ADMIN_ROLE_UPDATED` audit log.
3. **Deactivate Admin (`PATCH /api/v1/admins/:id/status`):**
   - `SUPER_ADMIN` only; cannot deactivate self (`403 FORBIDDEN`) or last active `SUPER_ADMIN` (`409 CONFLICT`).
   - Sets `status = SUSPENDED | DISABLED`, revokes all active `AdminSession` rows (`revokedAt = now()`), and writes `ADMIN_STATUS_UPDATED` audit log.

---

## 4. Audit Logging Requirements (`PROPOSED`)

Every mutating administrative operation **must** write an immutable `AuditLog` record inside the same database transaction:

- **Required Fields:** `actorAdminId` (`req.admin.adminId`), `action` (e.g., `USER_SUSPENDED`, `ADMIN_ROLE_UPDATED`), `targetType` (`USER | ADMIN | ROLE | NOTIFICATION`), `targetId`, `targetUserId`, `metadata` (reason, changed fields, never passwords/tokens/secrets), `ipAddress`, `userAgent`, `createdAt`.
- **Immutability:** No `UPDATE` or `DELETE` endpoints exist for `audit_logs`.

---

## 5. Transaction Boundaries (`prisma.$transaction`)

Operations requiring atomic multi-table consistency **must** execute inside `prisma.$transaction`:

1. **User Create / Suspend / Block / Soft-Delete / Restore:** User state update + `AuditLog` insert.
2. **Admin Create / Role Change / Status Change:** `Admin` + `AdminRole` + `AdminSession` revocation (if disabled/suspended) + `AuditLog` insert.
3. **Role Permission Update:** `RolePermission` delete/insert + `AuditLog` insert.
4. **Notification Broadcast:** Bulk `Notification` insert + `AuditLog` insert.

---

## 6. Request-to-Database-to-Response Flow (`PROPOSED`)

```mermaid
flowchart LR
    Client["AdminFlow Frontend (RNW + TanStack Query)"] -->|"HTTPS + Auth + JSON"| Router["Express /api/v1 Router"]
    Router -->|"1. Verify Session & AdminSession"| AuthMW["authenticateAdmin"]
    AuthMW -->|"2. Check Multi-Role Permissions"| RbacMW["requireRole / requirePermission"]
    RbacMW -->|"3. Zod Schema"| ValMW["validateRequest"]
    ValMW -->|"4. Validated DTO"| Ctrl["Controller"]
    Ctrl -->|"5. Execute Use Case"| Svc["Service ($transaction)"]
    Svc -->|"6. Parameterized Query"| Repo["Repository (PrismaClient)"]
    Repo -->|"SQL"| PG[("PostgreSQL")]
    PG -->|"Rows"| Repo --> Svc --> Ctrl
    Ctrl -->|"ApiSuccessResponse / ApiErrorResponse"| Client
```
