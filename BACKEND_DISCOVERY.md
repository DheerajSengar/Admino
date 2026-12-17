# AdminFlow — Backend Discovery & Integration Design (`BACKEND_DISCOVERY.md`)

**Date:** 2026-11-26  
**Phases:** Phase 4 (Discovery) & Phase 5 (Backend Integration Design)  
**Status:** **Pending User Approval & Existing Backend Specifications**

---

## 1. Verified Existing Backend Summary (Phase 4 Findings)

Based on direct inspection of `c:\React Native\AdminPanel`:

- **Existing Backend Repository / APIs:** **None verified** (no backend source, OpenAPI/Swagger spec, or endpoint docs were provided).
- **Existing Auth Provider:** **None verified** (no auth config, SDK, or `.env*` files present).
- **Existing Database & User Schema:** **None verified** (no SQL migrations, ORM schemas, or NoSQL collection definitions present).
- **Existing Firebase Services:** **None verified**.
- **Prepared Frontend Boundaries:**
  - `src/config/env.ts` (`VITE_API_BASE_URL`, `VITE_APP_NAME`)
  - `src/repositories/types.ts` (`HttpClient` interface)
  - `src/types/auth.ts` (`AuthSession`, `AuthStatus`)
  - `src/types/rbac.ts` (`AdminRole`: `SUPER_ADMIN`, `ADMIN`, `MODERATOR`)
  - `src/types/common.ts` (`PaginationParams`, `PaginatedResult<TItem>`)
  - `src/navigation/ProtectedRoute.tsx`

> **Important:** Everything in Sections 2–8 below is a **Proposed Target Integration Blueprint**. No existing endpoints or schemas are assumed to exist until verified against your backend repository/docs.

---

## 2. Secure Access & Canonical User Management Design

1. **Single Source of Truth:** AdminFlow connects strictly through a dedicated Admin API layer (`VITE_API_BASE_URL`) and **never** connects directly to a database from the browser.
2. **Canonical Identity Linking:** AdminFlow manages the existing application's canonical user records by primary `userId`—no duplicate user tables or separate admin-only user stores.
3. **Transport Security:** HTTPS-only in all deployed environments, strict CORS allowlist for AdminFlow's origin, and CSRF protection if cookie-based sessions are used.

---

## 3. Administrator Authentication & Session Management Flow

1. **Sign-In:** Admin submits credentials (validated with Zod) → `POST /admin/auth/login` (proposed).
2. **Session Issuance (Decision Required):**
   - _Option A (Recommended):_ HTTP-only, `Secure`, `SameSite=Lax` session/refresh cookie + short-lived access token in memory.
   - _Option B:_ Provider-managed session (e.g., Firebase Auth / OIDC) exchanged for a verified backend session/claims check.
3. **Session Hydration:** On app boot, `GET /admin/auth/session` (proposed) returns current admin identity + `AdminRole` (`SUPER_ADMIN | ADMIN | MODERATOR`).
4. **Session Expiration & Revocation:** Any `401 Unauthorized` clears client query cache (`queryClient.clear()`), sets `AuthSession.status = 'unauthenticated'`, and `ProtectedRoute` redirects to `/login`.

---

## 4. Server-Side RBAC Enforcement Matrix

Client-side checks (`hasRequiredRole`) control UI visibility only. **Every** backend endpoint must enforce role authorization before executing business logic:

| Action / Resource              | `SUPER_ADMIN` |  `ADMIN`   | `MODERATOR` | Server Rule                                             |
| ------------------------------ | :-----------: | :--------: | :---------: | ------------------------------------------------------- |
| View Dashboard Metrics         |     Allow     |   Allow    |    Allow    | Require valid admin session                             |
| List / Search / View Users     |     Allow     |   Allow    |    Allow    | Require valid admin session                             |
| Create / Edit User             |     Allow     |   Allow    | Deny (403)  | Validate payload + role check                           |
| Suspend / Block / Unblock User |     Allow     |   Allow    |    Allow    | Prevent self-suspend/block & targeting `SUPER_ADMIN`    |
| Delete User                    |     Allow     |   Allow    | Deny (403)  | Prevent self-delete & targeting `SUPER_ADMIN`           |
| Manage Admin Accounts & Roles  |     Allow     | Deny (403) | Deny (403)  | `SUPER_ADMIN` only; prevent removing last `SUPER_ADMIN` |
| View Audit Logs                |     Allow     |   Allow    |   Scoped    | Read-only; immutable on backend                         |
| Manage Notifications           |     Allow     |   Allow    |   Scoped    | Role-checked dispatch                                   |
| Update Own Profile / Settings  |     Allow     |   Allow    |    Allow    | Scoped to `session.userId`                              |

---

## 5. Proposed Target API Contract (Pending Alignment With Existing Backend)

### Standard Envelope & Error Format

- **Paginated List Response:** Matches `PaginatedResult<T>` (`{ items, total, page, pageSize }`).
- **Normalized Error Response:** `{ code: string, message: string, details?: Record<string, string[]>, requestId?: string }`.

### Proposed Endpoints

- **Auth:** `POST /admin/auth/login`, `POST /admin/auth/logout`, `GET /admin/auth/session`
- **Dashboard:** `GET /admin/dashboard/stats`, `GET /admin/dashboard/activity`
- **Users:** `GET /admin/users` (`page`, `pageSize`, `search`, `status`, `sortBy`, `sortDir`), `GET /admin/users/:id`, `POST /admin/users`, `PATCH /admin/users/:id`, `POST /admin/users/:id/suspend`, `POST /admin/users/:id/block`, `DELETE /admin/users/:id`
- **Admins & Roles:** `GET /admin/admins`, `POST /admin/admins`, `PATCH /admin/admins/:id/role`, `PATCH /admin/admins/:id/status`
- **Audit Logs:** `GET /admin/audit-logs` (`page`, `pageSize`, `actorId`, `action`, `from`, `to`)
- **Notifications:** `GET /admin/notifications`, `POST /admin/notifications`, `PATCH /admin/notifications/:id/read`
- **Profile:** `GET /admin/profile`, `PATCH /admin/profile`

---

## 6. Impact of User Lifecycle Actions on the Existing Application

- **Create User:** Creates canonical identity in auth provider + user record in primary DB; optionally triggers invite/verification email.
- **Edit User:** Updates canonical profile fields; email/phone changes must trigger re-verification if required by the existing app.
- **Suspend User:** Sets `status = 'suspended'` (reversible), revokes active refresh tokens/sessions, and blocks new logins with a clear suspension reason.
- **Block User:** Sets `status = 'blocked'` (long-term/permanent restriction), immediately revokes all active tokens/sessions, and prevents re-registration with the same identifier.
- **Delete User:** Soft-delete (`deleted_at` + anonymized PII) is strongly recommended over hard-delete to preserve audit log and transactional referential integrity; revokes all active sessions immediately.

---

## 7. Required Database Changes, Indexes & Security Rules (Pending Schema Verification)

1. **Canonical User Fields:** Ensure `status` (`active | suspended | blocked`), `status_reason`, `suspended_until`, and `deleted_at` exist on the user table/collection.
2. **Admin Role Mapping:** Role assignment (`SUPER_ADMIN | ADMIN | MODERATOR`) linked to canonical `user_id` (or auth provider custom claims synced with DB).
3. **Audit Log Store:** Append-only `audit_logs` table/collection (`id`, `actor_id`, `action`, `target_type`, `target_id`, `metadata`, `ip_address`, `created_at`) with no update/delete permissions.
4. **Notifications Store:** `notifications` table/collection (`id`, `recipient_id`, `title`, `body`, `type`, `read_at`, `created_at`).
5. **Recommended Indexes:**
   - Users: `(status, created_at)`, `(email)` unique, `(deleted_at)`
   - Audit Logs: `(created_at DESC)`, `(actor_id, created_at DESC)`, `(target_id, created_at DESC)`
   - Notifications: `(recipient_id, read_at, created_at DESC)`

---

## 8. Complete End-to-End Request Flow

```mermaid
flowchart LR
    UI["Screen / Form (RNW + RHF)"] -->|"Zod Validate + Hook"| Service["Service Layer"]
    Service -->|"Typed Request"| Repo["Repository (HttpClient)"]
    Repo -->|"HTTPS + Session Cookie/JWT"| Gateway["Backend API + Auth Middleware"]
    Gateway -->|"Check AdminRole"| RBAC["Server RBAC Guard"]
    RBAC -->|"Execute Mutation/Query"| DB["Primary User DB + Auth Provider"]
    RBAC -->|"Append Event"| Audit["Audit Log Store"]
    DB -->|"Result"| Gateway
    Gateway -->|"JSON / Normalized Error"| Repo
    Repo -->|"DTO"| Service
    Service -->|"Invalidate / Update Cache"| TQ["TanStack Query Cache"]
    TQ -->|"Re-render"| UI
```

---

## 9. Proposed Libraries & Tools Evaluation (Approval Required Before Installing)

| Candidate                           | Purpose                                       | Benefits                                                             | Limitations                                               | Alternatives                         | Compatibility (RNW + Vite + React 19) |
| ----------------------------------- | --------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------ | ------------------------------------- |
| `@hookform/resolvers`               | Connect `react-hook-form` to `zod` schemas    | Official RHF adapter, zero boilerplate, full TS inference            | Extra small dependency                                    | Manual `zod.safeParse` in `onSubmit` | Fully compatible                      |
| Native `fetch` wrapper (No new pkg) | Implement `HttpClient` in `src/repositories/` | Zero bundle cost, native `AbortController`, built-in browser support | Manual JSON/error normalization                           | `axios`, `ky`                        | Fully compatible                      |
| `axios`                             | HTTP client alternative                       | Interceptors, automatic JSON transform, wide familiarity             | Adds bundle size; unnecessary if `fetch` wrapper suffices | Native `fetch` wrapper, `ky`         | Fully compatible                      |

---

## 10. Risks & Decisions Requiring Your Approval

### Key Risks

1. **Unverified Existing Schema/APIs:** Building against guessed endpoints will cause integration rework.
2. **Duplicate User Records:** Creating a separate admin-only auth/user table risks drift and privilege bypass.
3. **Stale Token Window:** Blocking/suspending a user without revoking active tokens leaves a window of unauthorized access.

### Decisions Requiring Approval

1. **Provide Existing Backend Specs:** Share backend repo, API docs, auth provider, and DB schema.
2. **Session Strategy:** Approve HTTP-only cookie + short-lived token vs. provider SDK token exchange.
3. **User Deletion Policy:** Approve soft-delete + anonymization vs. hard-delete.
4. **Optional Dependency Approval:** Approve `@hookform/resolvers` (and `fetch` wrapper vs. `axios`) when moving to implementation.
