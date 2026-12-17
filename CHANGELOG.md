# AdminFlow — Changelog (`CHANGELOG.md`)

All notable changes to **AdminFlow** are documented in this file.

---

## [Full-Stack Completion] — 2026-11-26 — End-to-End Implementation & Integration

### Added

- **Backend (`backend/`):**
  - Installed `firebase-admin` and wired `getFirebaseApp`, `getFirebaseFirestore`, `getFirebaseAuth`, and `getFirebaseMessaging` (FCM) in `backend/src/services/firebase.service.ts`.
  - Created `backend/src/config/seedRbac.ts` and `backend/prisma/seed.ts` for idempotent `Role` & `Permission` seeding.
  - Implemented Prisma repositories (`prismaAuth`, `prismaUsers`, `prismaAdmins`, `prismaRoles`, `prismaDashboard`, `prismaNotifications`, `prismaAuditLogs`, `prismaProfile`).
  - Implemented services, Zod validators, and `/api/v1` routes for Dashboard, Users, Admins, Roles/Permissions, Notifications (+ FCM), Audit Logs, and Profile/Settings.
  - Updated `GET /api/v1/ready` to execute live PostgreSQL `SELECT 1` and report Firebase readiness.
  - Added `backend/src/__tests__/integration.test.ts` testing full PostgreSQL + Express workflows.
- **Frontend (`src/`):**
  - Implemented `src/repositories/httpClient.ts` (`fetch` adapter with Bearer auth + automatic `401` refresh), `src/types/api.ts`, `src/services/apiServices.ts`, `src/components/auth/AuthProvider.tsx`, `src/hooks/useAuth.ts`, and `src/hooks/useAdminQueries.ts`.
  - Implemented functional screens: `LoginScreen`, `SetupAccountScreen`, `DashboardScreen`, `UsersScreen`, `AdminsScreen`, `RolesScreen`, `NotificationsScreen`, `ActivityLogsScreen`, `SettingsScreen`, plus `Sign Out` in `TopHeader`.
  - Added `src/screens/Screens.test.tsx` and updated `src/navigation/AppRouter.test.tsx`.
- **Documentation:** Created `SECURITY_AUDIT.md`; updated `INTEGRATION_MATRIX.md`, `TEST_REPORT.md`, and `ARCHITECTURE.md`.

---

## [Admin Authentication] — 2026-11-26 — Express Admin Auth & Session Management

### Added

- Installed approved `argon2` (`^0.45.2`) in `backend/`.
- `backend/src/utils/password.ts`: Argon2id password hashing and verification.
- `backend/src/utils/token.ts`: CSPRNG opaque token generation, SHA-256 token hashing, and HS256 short-lived access token signing/verification.
- `backend/src/middleware/rateLimiter.ts`: Sliding-window rate limiter returning `429 RATE_LIMITED`.
- `backend/src/middleware/authenticateAdmin.ts`: Bearer JWT verification + `requireRoles` / `requirePermission` RBAC middleware.
- `backend/src/validators/auth.validator.ts`, `backend/src/repositories/auth.repository.ts`, `backend/src/services/auth.service.ts`, `backend/src/controllers/auth.controller.ts`: Full invite, setup, login, refresh-token rotation + reuse detection, logout, and audit logging.
- `backend/src/__tests__/auth.test.ts`: End-to-end authentication flow and rate-limiting tests.

### Changed

- Updated `backend/src/routes/auth.routes.ts` with `createAuthRouter` (defaulting to `501` until `firebase-admin` Firestore adapter is approved/installed).
- Updated `backend/.env.example`, `backend/src/config/env.ts`, `backend/src/types/auth.ts`, `backend/src/utils/ApiError.ts`, and `ARCHITECTURE.md`.

---

## [Firebase Foundation] — 2026-11-26 — Firebase Admin Integration Foundation

### Added

- `backend/src/services/firebase.service.ts`: Reusable `getFirebaseConfigSummary()` and `getFirebaseServiceAccount()` service layer (non-intrusive; preserves PostgreSQL & Prisma).
- Added unit tests in `backend/src/__tests__/app.test.ts` for Firebase config summary and service account readiness.

### Changed

- Updated `backend/.env.example` and `backend/src/config/env.ts` with optional `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` variables.
- Updated `ARCHITECTURE.md`.

---

## [Database Migration] — 2026-11-26 — Initial PostgreSQL Migration (`20261126121814_init`)

### Added

- Applied initial Prisma migration `backend/prisma/migrations/20261126121814_init/migration.sql` to local PostgreSQL 14 (`adminflow_dev` on `localhost:5433`) using least-privilege shadow database `adminflow_shadow`.
- Created tables: `admins`, `admin_sessions`, `users`, `roles`, `permissions`, `admin_roles`, `role_permissions`, `audit_logs`, and `notifications` (plus `_prisma_migrations`).
- Regenerated `@prisma/client` (`v6.19.3`).

### Changed

- Updated `backend/prisma/schema.prisma` with `shadowDatabaseUrl = env("SHADOW_DATABASE_URL")` and `AdminRole.assignedByAdminId` self-relation (`onDelete: SetNull`).
- Updated `backend/.env.example`, `DATABASE_DESIGN.md`, and `TEST_REPORT.md`.

---

## [Phase 6] — 2026-11-26 — Express Backend API Foundation

### Added

- **Readiness & Health Endpoints (`backend/src/`):**
  - `GET /api/v1/health` (liveness) and `GET /api/v1/ready` (readiness reporting `database: 'postponed'`).
- **Placeholder Module Routes (`backend/src/routes/`):**
  - `placeholder.ts`, `auth.routes.ts`, `users.routes.ts`, `admins.routes.ts`, `roles.routes.ts`, `notifications.routes.ts`, and `auditLogs.routes.ts` mounted under `/api/v1` returning `501 NOT_IMPLEMENTED`.
- **Typed Interfaces:**
  - `backend/src/repositories/interfaces.ts` (`UserRepository`, `AdminRepository`, `RoleRepository`, `AuditLogRepository`, `NotificationRepository`).
  - `backend/src/services/interfaces.ts` (`AuthService`, `UserService`, `AdminService`, `RoleService`, `NotificationService`, `AuditLogService`).
- **Backend Tests (`backend/src/__tests__/app.test.ts`):**
  - Added Node built-in test suite (`tsx --test`) covering `/api/v1/health`, `/api/v1/ready`, all 6 placeholder routes (`501`), `404` handling, and Zod `400 VALIDATION_ERROR` middleware.

### Changed

- Updated `backend/src/utils/ApiError.ts` with `ApiError.notImplemented()`.
- Updated `backend/src/app.ts` to configure `express.urlencoded({ extended: true, limit: '1mb' })`.
- Updated `backend/package.json` with `"test": "tsx --test src/__tests__/**/*.test.ts"`.

---

## [Backend Initialization] — 2026-11-26 — Backend Architecture & Initialization

### Added

- **Separate `backend/` Directory (Node.js + Express + Prisma + PostgreSQL + Zod):**
  - `backend/package.json`, `backend/tsconfig.json`, `backend/.env.example`, `backend/.gitignore` (dependencies manifest prepared; installation pending user approval).
  - `backend/prisma/schema.prisma`: Proposed PostgreSQL schema for `User`, `AdminAccount`, `Role`, `Permission`, `RolePermission`, `AuditLog`, and `Notification`.
  - `backend/src/config/`: `env.ts` (Zod env validation), `cors.ts`, `prisma.ts` (lazy `PrismaClient` factory).
  - `backend/src/types/` & `backend/src/utils/`: `api.ts`, `auth.ts`, `express.d.ts`, `ApiError.ts`, `apiResponse.ts`.
  - `backend/src/middleware/`: `requestId.ts`, `requestLogger.ts`, `validateRequest.ts`, `notFoundHandler.ts`, `errorHandler.ts`.
  - `backend/src/validators/`, `repositories/`, `services/`, `controllers/`, `routes/`: `common.validator.ts`, `base.repository.ts`, `health.service.ts`, `health.controller.ts`, `health.routes.ts`, `routes/index.ts` (`/api/v1`).
  - `backend/src/app.ts` and `backend/src/server.ts`.
- **Documentation:**
  - Created `DATABASE_DESIGN.md` documenting the proposed PostgreSQL schema, ER diagram, indexes, and future integrations (Redis, Cloudinary/S3, FCM, Docker).
  - Updated `ARCHITECTURE.md` and `TECH_STACK.md`.

---

## [Phase 3] — 2026-11-26 — Application Layout & Navigation

### Added

- **Navigation & Protected Routes:**
  - `src/types/auth.ts`: `AuthStatus` and `AuthSession` contracts for future auth integration.
  - `src/navigation/navItems.ts`: Canonical `NAV_ITEMS` configuration for Dashboard, Users, Administrators, Roles & Permissions, Notifications, Activity Logs, and Settings, plus `getNavItemByPath`.
  - `src/navigation/ProtectedRoute.tsx`: Route guard redirecting `unauthenticated` sessions to `/login` and insufficient roles to `/unauthorized`.
  - `src/navigation/AppRouter.test.tsx`: Tests covering all 7 module routes, desktop sidebar collapse, mobile drawer behavior, header controls, and `ProtectedRoute` guards.
- **Responsive Layout Shell (`src/components/layout/`):**
  - `AdminLayout.tsx`: Responsive shell combining `Sidebar`, `TopHeader`, and React Router `<Outlet />`.
  - `Sidebar.tsx`: Collapsible desktop sidebar and mobile/tablet drawer overlay with active route states.
  - `TopHeader.tsx`: Breadcrumbs, page title, mobile menu toggle, notification shortcut, theme switcher, and profile dropdown.
  - `PageHeader.tsx`: Reusable `PageHeader` and `PageContainer` layout components.
  - `ModulePlaceholder.tsx`: Reusable placeholder view for module routes.
- **Placeholder Module & Auth Screens (`src/screens/`):**
  - `DashboardScreen.tsx`, `UsersScreen.tsx`, `AdminsScreen.tsx`, `RolesScreen.tsx`, `NotificationsScreen.tsx`, `ActivityLogsScreen.tsx`, `SettingsScreen.tsx`, `LoginScreen.tsx`, and `UnauthorizedScreen.tsx`.
- **Documentation:**
  - Created `INTEGRATION_MATRIX.md` mapping routes, navigation items, RBAC roles, and future API dependencies.

### Changed

- Updated `src/config/routes.ts` with canonical Phase 3 routes (`/`, `/users`, `/admins`, `/roles`, `/notifications`, `/activity-logs`, `/settings`, `/login`, `/unauthorized`).
- Updated `src/navigation/AppRouter.tsx` with `AppRoutes`, `AdminLayout`, and `ProtectedRoute` nesting.
- Removed superseded `src/screens/HomeScreen.tsx` and `src/screens/HomeScreen.test.tsx`.

---

## [Phase 2] — 2026-11-26 — Design System & UI Foundation

### Added

- **Design Tokens & Theme System:**
  - `src/theme/tokens.ts`: Spacing scale, border radii, typography scale, font weights, shadows, responsive breakpoints (`mobile`, `tablet`, `desktop`, `wide`), and light/dark semantic color palettes.
  - `src/components/theme/ThemeProvider.tsx` & `src/hooks/useTheme.ts`: Light/dark theme context with `localStorage` persistence and `prefers-color-scheme` fallback.
  - `src/hooks/useResponsive.ts`: Window-dimension-based responsive breakpoint hook (`isMobile`, `isTablet`, `isDesktop`, `breakpoint`).
  - `src/components/theme/ToastProvider.tsx` & `src/hooks/useToast.ts`: Accessible toast notification system with `info`, `success`, `warning`, and `error` variants and auto-dismissal.
- **Reusable UI Components (`src/components/ui/`):**
  - `Button.tsx` (`primary`, `secondary`, `outline`, `ghost`, `danger`, sizes `sm`/`md`/`lg`, loading & disabled states)
  - `Input.tsx` and `SearchInput.tsx` (label, required indicator, helper/error text, clearable search)
  - `Select.tsx` (accessible dropdown with selection state and error support)
  - `Checkbox.tsx` and `Radio.tsx` (`Radio`, `RadioGroup`)
  - `Modal.tsx` and `ConfirmDialog.tsx` (Escape/backdrop close, confirmation actions)
  - `DataTable.tsx` (TanStack Table v9 integration, sorting, loading skeleton, empty/error states, horizontal scroll for narrow viewports)
  - `Pagination.tsx` (responsive layout, item range summary, prev/next controls)
  - `Badge.tsx` and `StatusIndicator.tsx` (semantic status indicators)
  - `Avatar.tsx` (image with initials fallback)
  - `Card.tsx` and `StatCard.tsx` (card container and KPI stat card with loading skeleton)
  - `Tabs.tsx` (accessible tablist with optional counts)
  - `Tooltip.tsx` (hover popover with accessible label)
  - `Spinner.tsx` (`Spinner` and `Skeleton` placeholders)
  - `StateDisplay.tsx` (`EmptyState` and `ErrorState`)
  - `src/components/ui/index.ts` barrel exports.
- **Tests:**
  - `src/components/theme/ThemeProvider.test.tsx`
  - `src/hooks/useResponsive.test.ts`
  - `src/components/ui/FormControls.test.tsx`
  - `src/components/ui/DataDisplay.test.tsx`

### Changed

- Updated `src/types/react-native.d.ts` with `StyleProp`, `TextInput`, `ScrollView`, `Image`, `ActivityIndicator`, and `useWindowDimensions` declarations.
- Updated `src/components/layout/AppShell.tsx` to use theme tokens and responsive horizontal/vertical padding.
- Updated `src/App.tsx` to wrap the application in `ThemeProvider` and `ToastProvider`.
- Updated `src/screens/HomeScreen.tsx` and `src/screens/HomeScreen.test.tsx` to demonstrate light/dark theme switching and responsive breakpoint badge.

---

## [Phase 1] — 2026-11-26 — Project Initialization

- Initialized React Native Web + TypeScript + Vite + React Router + TanStack Query + Vitest + ESLint + Prettier.
- Created `REQUIREMENTS.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, and `AGENTS.md`.
- Established layered `src/` directory structure and verified dev server, tests, and production build.
