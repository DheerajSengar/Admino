# AdminFlow — Integration Matrix (`INTEGRATION_MATRIX.md`)

This matrix maps all **AdminFlow** frontend routes, backend `/api/v1` endpoints, RBAC permissions, and verified persistence layers.

---

## 1. End-to-End Module Integration Matrix

| Module                  | Frontend Route & Screen                                           | Backend `/api/v1` Endpoints                                                                           | Required Permission / Role                                                    | Status                     |
| ----------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------- |
| **Auth & Setup**        | `/login` (`LoginScreen.tsx`), `/setup` (`SetupAccountScreen.tsx`) | `POST /auth/login`, `/setup`, `/refresh`, `/logout`, `POST /auth/invite`, `GET /auth/session`         | Public (`/login`, `/setup`, `/refresh`, `/logout`), `SUPER_ADMIN` (`/invite`) | **Implemented & Verified** |
| **Dashboard**           | `/` (`DashboardScreen.tsx`)                                       | `GET /dashboard/stats`, `GET /dashboard/activity`                                                     | `dashboard:read`                                                              | **Implemented & Verified** |
| **Users**               | `/users` (`UsersScreen.tsx`)                                      | `GET/POST /users`, `GET/PATCH/DELETE /users/:id`, `POST /users/:id/activate\|suspend\|block\|restore` | `users:read\|create\|update\|moderate\|delete\|restore`                       | **Implemented & Verified** |
| **Administrators**      | `/admins` (`AdminsScreen.tsx`)                                    | `GET /admins`, `PATCH /admins/:id/roles`, `PATCH /admins/:id/status`                                  | `admins:read`, `admins:manage` (`SUPER_ADMIN`)                                | **Implemented & Verified** |
| **Roles & Permissions** | `/roles` (`RolesScreen.tsx`)                                      | `GET /roles`, `GET /roles/permissions`, `PUT /roles/:id/permissions`                                  | `roles:read`, `roles:manage` (`SUPER_ADMIN`)                                  | **Implemented & Verified** |
| **Notifications**       | `/notifications` (`NotificationsScreen.tsx`)                      | `GET/POST /notifications`, `PATCH /notifications/:id/read`                                            | `notifications:read\|write` (+ optional FCM via `firebase-admin`)             | **Implemented & Verified** |
| **Activity Logs**       | `/activity-logs` (`ActivityLogsScreen.tsx`)                       | `GET /audit-logs`                                                                                     | `audit:read`                                                                  | **Implemented & Verified** |
| **Profile & Settings**  | `/settings` (`SettingsScreen.tsx`)                                | `GET/PATCH /profile`, `POST /profile/password`                                                        | `profile:manage`                                                              | **Implemented & Verified** |

---

## 2. Database & Firebase Status

- **Primary Database:** PostgreSQL 14 (`adminflow_dev` on `localhost:5433`) via Prisma ORM (`20261126121814_init` applied; canonical `Role` and `Permission` tables seeded via `backend/src/config/seedRbac.ts`).
- **Firebase Admin SDK:** `firebase-admin` installed in `backend/` and integrated in `backend/src/services/firebase.service.ts` (Firestore + Auth + FCM Messaging initialized automatically when `FIREBASE_*` env vars are provided).
- **External Application User Sync:** `User.externalUserId` is preserved across backend DTOs, database schema, and frontend UI (`UsersScreen`).
