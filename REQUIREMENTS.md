# AdminFlow — Project Requirements

## 1. Project Overview & Scope

**AdminFlow** is a production-oriented web administration panel built with **React Native Web**, **TypeScript**, and **Vite** for managing users, roles, audit trails, and notifications of an existing application.

### In-Scope (Full Project)

1. Admin authentication and protected routes.
2. Dashboard with user statistics and recent activity.
3. User management: listing, search, filtering, pagination, details, create, edit, suspend, block, and delete.
4. Multiple administrator accounts.
5. Role-based access control (RBAC) with `Super Admin`, `Admin`, and `Moderator`.
6. Activity and audit logs.
7. Notification management.
8. Admin profile and settings.

### Initialization Phase Constraints

- No database or Firebase connection is configured in this phase.
- No fake authentication, mock backend integrations, or invented API schemas.
- Only the foundational project structure, tooling, documentation, and entry point are implemented during initialization.

---

## 2. Core Modules

| #   | Module                                | Purpose                                                                                                                                   |
| --- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Authentication & Protected Routes** | Secure admin sign-in, session lifecycle, route guards, and unauthorized/unauthenticated redirects.                                        |
| 2   | **Dashboard**                         | High-level user statistics (totals, active, suspended, blocked) and recent administrative activity feed.                                  |
| 3   | **User Management**                   | Full user directory with server-backed search, filtering, pagination, detail view, creation, editing, suspension, blocking, and deletion. |
| 4   | **Administrator Accounts**            | Management of multiple admin accounts (create, update role, deactivate).                                                                  |
| 5   | **Role-Based Access Control (RBAC)**  | Permission enforcement across UI routes, navigation items, and actions for `Super Admin`, `Admin`, and `Moderator`.                       |
| 6   | **Activity & Audit Logs**             | Chronological, filterable record of administrative actions (actor, action, target, timestamp, metadata).                                  |
| 7   | **Notification Management**           | Creating, viewing, and managing system/user notifications and delivery statuses.                                                          |
| 8   | **Admin Profile & Settings**          | Current administrator profile management, password/security settings, and application preferences.                                        |

---

## 3. User Roles & RBAC Matrix

> Note: Client-side RBAC controls UI visibility and route access only. All permissions **must** be enforced by the backend API.

| Capability                                 | Super Admin | Admin |            Moderator             |
| ------------------------------------------ | :---------: | :---: | :------------------------------: |
| View Dashboard & Statistics                |     Yes     |  Yes  |               Yes                |
| View Users (List, Search, Filter, Details) |     Yes     |  Yes  |               Yes                |
| Create / Edit Users                        |     Yes     |  Yes  | Limited / View-only (TBD by API) |
| Suspend / Block Users                      |     Yes     |  Yes  |               Yes                |
| Delete Users                               |     Yes     |  Yes  |                No                |
| Manage Administrator Accounts              |     Yes     |  No   |                No                |
| Assign / Modify Admin Roles                |     Yes     |  No   |                No                |
| View Activity & Audit Logs                 |     Yes     |  Yes  |        Read-only (Scoped)        |
| Manage Notifications                       |     Yes     |  Yes  |             Limited              |
| Manage Own Profile & Settings              |     Yes     |  Yes  |               Yes                |
| System-wide Settings                       |     Yes     |  No   |                No                |

---

## 4. Core Workflows

### 4.1 Admin Authentication & Route Protection

1. Unauthenticated user visits any protected route → redirected to `/login`.
2. Admin submits credentials → validated with Zod → sent to backend auth endpoint.
3. On valid session → redirect to `/` (Dashboard) or previously requested route.
4. On 401/expired session → clear client session state and redirect to `/login`.
5. Authenticated admin without required role visits restricted route → rendered Unauthorized view or redirected.

### 4.2 User Lifecycle Management

1. **Browse:** Admin opens Users screen → TanStack Table requests paginated, filtered, sorted data via TanStack Query.
2. **Inspect:** Admin selects a user → navigates to User Details view.
3. **Mutate:** Admin creates/edits user (React Hook Form + Zod) or triggers Suspend / Block / Delete (with confirmation) → mutation executes → relevant TanStack Query caches invalidate → audit log recorded by backend.

### 4.3 Administrator & RBAC Management

1. `Super Admin` creates or updates an admin account and assigns `Super Admin`, `Admin`, or `Moderator`.
2. Role changes take effect on the backend and reflect in client permissions on session refresh/revalidation.

### 4.4 Audit Logging

1. Every state-changing admin action is recorded on the backend with actor, target, action type, and timestamp.
2. Admins view and filter audit logs by actor, action, date range, or target entity.

---

## 5. Functional Requirements

- **FR-01 (Auth):** Support login, logout, session validation, and protected route wrappers.
- **FR-02 (RBAC):** Provide reusable permission/role guards for routes and UI actions.
- **FR-03 (Dashboard):** Display user summary metrics and recent activity without blocking initial shell render.
- **FR-04 (User Table):** Support pagination, search, multi-criteria filtering, and column sorting via TanStack Table.
- **FR-05 (User CRUD & Moderation):** Support create, edit, view details, suspend, block, and delete with form validation (React Hook Form + Zod) and confirmation dialogs for destructive actions.
- **FR-06 (Admin Accounts):** Allow `Super Admin` to list, invite/create, and manage multiple admin accounts.
- **FR-07 (Audit Logs):** Provide searchable, paginated audit log viewing.
- **FR-08 (Notifications):** Provide notification listing, creation/dispatch, and status tracking.
- **FR-09 (Profile & Settings):** Allow admins to view/update their own profile and application settings.

---

## 6. Non-Functional Requirements

- **NFR-01 (Type Safety):** Strict TypeScript (`strict: true`) across all modules, API contracts, and UI components.
- **NFR-02 (Performance):** Server-side pagination/filtering for user and audit tables; query caching and deduplication via TanStack Query; code splitting at route boundaries where appropriate.
- **NFR-03 (Security):** No hardcoded secrets or credentials; no client-only authorization; all form inputs validated with Zod before submission; safe handling of auth tokens.
- **NFR-04 (Maintainability):** Strict separation of concerns across `screens`, `components`, `navigation`, `hooks`, `services`, `repositories`, `types`, `utils`, and `config`.
- **NFR-05 (Code Quality):** Enforced ESLint rules, Prettier formatting, and zero TypeScript/lint errors in CI/builds.
- **NFR-06 (Testability):** Unit and component tests using Vitest and React Testing Library; repositories/services decoupled from UI for clean testing.
- **NFR-07 (Platform Compatibility):** Web-first UI built using React Native Web primitives (`View`, `Text`, `Pressable`, `StyleSheet`, etc.) and `lucide-react-native` icons without Expo dependencies.
