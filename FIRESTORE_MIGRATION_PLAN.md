# AdminFlow — PostgreSQL/Prisma to Firebase Cloud Firestore Migration Plan (`FIRESTORE_MIGRATION_PLAN.md`)

**Status:** **PROPOSAL / ARCHITECTURE EVALUATION ONLY (Not Implemented)**  
**Current Active Stack:** PostgreSQL 14 + Prisma (`20261126121814_init` applied, `0` rows)  
**Scope Note:** No packages were installed, no existing code was modified, PostgreSQL/Prisma remain intact, and no Firebase collections or rules were created.

---

## 1. Existing Database & Prisma Dependency Audit

### Frontend (`src/`)

- **PostgreSQL / Prisma Dependencies:** **None.**
- The frontend communicates strictly via REST (`VITE_API_BASE_URL` in `src/config/env.ts`) and transport-agnostic `HttpClient` contracts (`src/repositories/types.ts`). No frontend UI or state changes are required for the database layer itself, though **pagination** (`Pagination.tsx`) and **search/sort** (`DataTable.tsx`) must align with Firestore's cursor/prefix-query constraints if migrated.

### Backend (`backend/`)

- **Packages (`backend/package.json`):** `@prisma/client` (`^6.6.0`), `prisma` (`^6.6.0`).
- **Schema & Migrations:** `backend/prisma/schema.prisma`, `backend/prisma/migrations/20261126121814_init/migration.sql`.
- **Environment:** `DATABASE_URL` and `SHADOW_DATABASE_URL` in `backend/.env`, `.env.example`, and `backend/src/config/env.ts`.
- **Database Client:** `backend/src/config/prisma.ts` (`getPrismaClient()` lazy singleton).
- **Repositories:** `backend/src/repositories/interfaces.ts` defines pure TypeScript interfaces (`UserRepository`, `AdminRepository`, `RoleRepository`, `AuditLogRepository`, `NotificationRepository`). **Zero concrete SQL/Prisma queries have been implemented yet**, making a repository-layer swap clean.

---

## 2. Proposed Firestore Collection & Document Mapping

Firestore is a NoSQL document database without SQL `JOIN`s or foreign-key constraints. To preserve fast RBAC checks and auditability:

| PostgreSQL Model          | Firestore Collection        | Document ID                         | Key Fields & Denormalization                                                                                                                                                                         |
| ------------------------- | --------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Admin` + `AdminRole`     | `admins/{adminId}`          | Firebase Auth `uid` (or UUID)       | `email`, `fullName`, `fullNameLower`, `status` (`ACTIVE\|SUSPENDED\|DISABLED`), `roleCodes: string[]`, `lastLoginAt`, `deletedAt`, `createdAt`, `updatedAt`                                          |
| `AdminRole` (provenance)  | `adminRoleAssignments/{id}` | Auto ID                             | `adminId`, `roleCode`, `assignedByAdminId`, `assignedAt` (optional audit/provenance log; active roles live on `admins/{adminId}.roleCodes`)                                                          |
| `User`                    | `users/{userId}`            | UUID / `externalUserId`             | `externalUserId`, `email`, `fullName`, `fullNameLower`, `avatarUrl`, `status` (`ACTIVE\|SUSPENDED\|BLOCKED`), `statusReason`, `suspendedUntil`, `lastLoginAt`, `deletedAt`, `createdAt`, `updatedAt` |
| `Role` + `RolePermission` | `roles/{roleCode}`          | `SUPER_ADMIN`, `ADMIN`, `MODERATOR` | `code`, `name`, `description`, `permissionKeys: string[]`, `createdAt`, `updatedAt`                                                                                                                  |
| `Permission`              | `permissions/{key}`         | Permission key (e.g. `users:read`)  | `key`, `description`, `createdAt`, `updatedAt`                                                                                                                                                       |
| `AdminSession`            | `adminSessions/{sessionId}` | Session ID                          | Optional if using Firebase Auth (`revokeRefreshTokens(uid)` handles revocation natively); if kept, stores `adminId`, `refreshTokenHash`, `expiresAt`, `revokedAt`, `ipAddress`, `userAgent`          |
| `AuditLog`                | `auditLogs/{logId}`         | Auto ID                             | `actorAdminId`, `action`, `targetType`, `targetId`, `targetUserId`, `metadata` (map), `ipAddress`, `userAgent`, `createdAt`                                                                          |
| `Notification`            | `notifications/{id}`        | Auto ID                             | `recipientId`, `title`, `body`, `category`, `readAt`, `createdAt`                                                                                                                                    |

---

## 3. Relationships, Queries, Indexes & Transactions

### Relationships & Referential Integrity

- Firestore does **not** enforce `FOREIGN KEY`, `ON DELETE RESTRICT`, or `ON DELETE SET NULL`.
- All relational checks (e.g., preventing removal of the last `SUPER_ADMIN`, checking `users/{userId}` exists before creating a `Notification`) must be enforced in **Express Services** inside `db.runTransaction(...)`.

### Required Composite Indexes (`firestore.indexes.json` — future)

- `users`: `(deletedAt ASC, status ASC, createdAt DESC)`, `(deletedAt ASC, fullNameLower ASC)`
- `admins`: `(deletedAt ASC, status ASC, createdAt DESC)`
- `auditLogs`: `(actorAdminId ASC, createdAt DESC)`, `(targetUserId ASC, createdAt DESC)`, `(targetType ASC, targetId ASC, createdAt DESC)`
- `notifications`: `(recipientId ASC, readAt ASC, createdAt DESC)`

### Query & Pagination Changes

1. **Cursor Pagination vs. Offset:** SQL `OFFSET` (`page=5`) is inefficient in Firestore; switch `PaginationQuery` to cursor-based pagination (`cursor?: string`, `pageSize`) using `startAfter(docSnap)`, or limit arbitrary page jumping.
2. **Search Limitation:** Firestore has no `ILIKE '%substring%'` search. Only **prefix search** (`>= query && <= query + '\uf8ff'`) on normalized `email` / `fullNameLower` is natively supported without an external search index (Algolia / Typesense / Meilisearch).
3. **Transactions:** Use `firestore.runTransaction()` for atomic multi-document writes (e.g., updating `users/{id}` + creating `auditLogs/{logId}`). Note Firestore's 500-write transaction/batch limit and optimistic concurrency retries.

---

## 4. Firebase Authentication + Express Backend Integration

```mermaid
flowchart LR
    FE["AdminFlow Web (Firebase Auth SDK)"] -->|"1. Sign In -> ID Token (JWT)"| FE
    FE -->|"2. HTTPS + Bearer <ID_TOKEN>"| Express["Express /api/v1 API"]
    Express -->|"3. verifyIdToken(token, checkRevoked=true)"| FBAuth["Firebase Admin Auth"]
    Express -->|"4. Load admins/{uid} + roles"| FS[("Cloud Firestore")]
    Express -->|"5. Enforce RBAC & Execute Transaction"| FS
```

1. **Client Sign-In:** Admin signs in via Firebase Auth SDK (`signInWithEmailAndPassword` / SSO) in the browser and attaches `Authorization: Bearer <idToken>` to Express requests.
2. **Server Verification:** Express `authenticateAdmin` middleware calls `getAuth().verifyIdToken(token, true)` (checking revocation) and loads `admins/{uid}` + `roles/{roleCode}` from Firestore to verify `status === 'ACTIVE'` and compute effective `permissionKeys`.
3. **Revocation:** Suspending/disabling an admin calls `getAuth().revokeRefreshTokens(uid)` and sets `admins/{uid}.status = 'DISABLED'`.
4. **Impact on Argon2id:** If Firebase Auth manages admin credentials, Firebase handles password hashing (`scrypt`) natively, eliminating the need for `argon2` and `Admin.passwordHash`.

---

## 5. Firebase Security Rules & Server-Side Authorization

Because all AdminFlow reads and mutations flow through the Express backend (`firebase-admin` uses a service account and bypasses Security Rules), client-side Firestore access should be **default-deny**:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // All AdminFlow data is accessed exclusively through the Express API.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

_(If real-time client listeners for `notifications` are added later, only `notifications/{id}` where `request.auth.uid == resource.data.recipientId` would be opened for `read`.)_

---

## 6. Handling Existing PostgreSQL Data & Migrations

- **Current State:** `adminflow_dev` has the initial schema (`20261126121814_init`) and **0 rows**—no data migration is needed right now.
- **If Data Exists Before Cutover:**
  1. Freeze writes briefly or run an idempotent ETL script (`PrismaClient` read → `firebase-admin` `BulkWriter.set(..., { merge: true })` preserving PostgreSQL UUIDs as Firestore document IDs).
  2. Transform join tables (`AdminRole` → `admins.roleCodes[]`, `RolePermission` → `roles.permissionKeys[]`).
  3. Verify document counts and spot-check hashes/timestamps before switching `backend/src/repositories/` implementations.
  4. Keep PostgreSQL read-only as a fallback snapshot during stabilization before decommissioning.

---

## 7. Required Package Changes (Not Installed — Approval Required)

| Package                    | Action                                      | Purpose                                                  | Benefits                                                             | Limitations                                                  | Alternatives                   | Compatibility                      |
| -------------------------- | ------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------ | ---------------------------------- |
| `firebase-admin`           | Add (`backend/`)                            | Server-side Firestore & Firebase Auth token verification | Official Google SDK, `verifyIdToken`, `runTransaction`, `BulkWriter` | Larger dependency tree; requires service account credentials | Firebase REST API (no SDK)     | Compatible with Node.js 22+/26 ESM |
| `firebase`                 | Add (root frontend, if using Firebase Auth) | Browser Firebase Auth sign-in & ID token refresh         | Official modular tree-shakable Web SDK                               | Adds client bundle weight; ties login UI to Firebase Auth    | Backend-proxied auth endpoints | Compatible with React 19 + Vite    |
| `@prisma/client`, `prisma` | Remove _only after cutover_                 | PostgreSQL ORM                                           | —                                                                    | —                                                            | Keep if hybrid                 | —                                  |
| `argon2`                   | Skip if using Firebase Auth                 | Password hashing                                         | —                                                                    | Unnecessary if Firebase Auth handles passwords               | `crypto.scrypt`                | —                                  |

---

## 8. Risks & Unresolved Decisions Requiring Approval

### Key Risks

1. **Search & Table UX Degradation:** AdminFlow's `DataTable` + `Pagination` expect page-number pagination, multi-column sorting, and substring search—all of which are constrained in Firestore without a secondary search service (e.g., Algolia/Typesense).
2. **No Database-Enforced Constraints:** Missing `UNIQUE(email)` enforcement across soft-deleted docs or FK `RESTRICT` checks must be carefully guarded in application transactions.
3. **Cost Predictability:** Firestore bills per document read/write/delete (including `count()` aggregations), whereas PostgreSQL has predictable fixed/local hosting costs.

### Unresolved Decisions Requiring Your Approval

1. **Stay on PostgreSQL + Prisma vs. Migrate to Firestore?** (If your existing application already uses Firebase Auth/Firestore, Firestore aligns better; if it is relational/admin-heavy with complex table filtering, PostgreSQL + Prisma is stronger.)
2. **Admin Auth Mechanism:** Firebase Auth (`firebase` + `firebase-admin`) vs. custom Express auth (`Argon2id` + `AdminSession`).
3. **Pagination & Search Trade-off:** Accept cursor pagination + prefix-only search in Firestore, or add a search index?
