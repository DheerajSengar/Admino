# AdminFlow — Security Audit (`SECURITY_AUDIT.md`)

**Date:** 2026-11-26  
**Scope:** Full-stack security review of AdminFlow frontend (`src/`), backend (`backend/`), PostgreSQL/Prisma (`adminflow_dev`), and Firebase Admin integration.

---

## 1. Implemented Security Controls

| Control                               | Implementation                                                                                                                                                                                                | Location                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Password Hashing**                  | Argon2id (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`)                                                                                                                                               | `backend/src/utils/password.ts`                                                    |
| **Token & Session Security**          | Short-lived HS256 access tokens (`900s` default); CSPRNG opaque refresh tokens stored strictly as SHA-256 hashes in `admin_sessions`; automatic rotation & replay/reuse detection revoking all admin sessions | `backend/src/utils/token.ts`, `backend/src/services/auth.service.ts`               |
| **Server-Side RBAC**                  | Every protected endpoint enforces `authenticateAdmin` + `requireRoles` / `requirePermission` against `Admin` roles and permissions                                                                            | `backend/src/middleware/authenticateAdmin.ts`, `backend/src/routes/*.ts`           |
| **Anti-Escalation & Self-Protection** | Admins cannot suspend/disable themselves; cannot remove/deactivate the last active `SUPER_ADMIN`; `SUPER_ADMIN` cannot be stripped of core permissions                                                        | `backend/src/services/admins.service.ts`, `backend/src/services/roles.service.ts`  |
| **Input Validation**                  | Strict Zod schemas on all `params`, `query`, and `body` payloads (`validateRequest`) and frontend forms                                                                                                       | `backend/src/validators/`, `src/screens/LoginScreen.tsx`, `SetupAccountScreen.tsx` |
| **HTTP Hardening**                    | `helmet()` security headers, origin-allowlisted `cors()`, `1mb` JSON/urlencoded body limits, `X-Request-Id` correlation                                                                                       | `backend/src/app.ts`, `backend/src/config/cors.ts`                                 |
| **Rate Limiting**                     | Sliding-window rate limiter on `/auth/setup`, `/auth/login`, `/auth/refresh` returning `429 RATE_LIMITED`                                                                                                     | `backend/src/middleware/rateLimiter.ts`                                            |
| **Immutable Audit Trail**             | Login successes/failures, token reuse detection, user CRUD/moderation/soft-delete/restore, admin role/status changes, and notification dispatches write `audit_logs` inside `$transaction`                    | `backend/src/repositories/prisma/`                                                 |
| **Credential Hygiene**                | `.env` files gitignored; `passwordHash` and `refreshTokenHash` never returned in API responses; no secrets in frontend `VITE_*`                                                                               | `backend/.gitignore`, `backend/src/repositories/prisma/`                           |

---

## 2. Production Hardening Recommendations & Remaining Manual Actions

1. **Production `JWT_ACCESS_SECRET`:** Set a cryptographically random 32+ character `JWT_ACCESS_SECRET` in production `backend/.env` (never reuse dev values).
2. **HTTPS & Reverse Proxy:** Terminate TLS via Nginx/Cloudflare/ALB in production and set `app.set('trust proxy', 1)` if behind a proxy so `req.ip` reflects the client IP for rate limiting and audit logs.
3. **Distributed Rate Limiting:** Current `rateLimiter.ts` is in-memory per Node process; move to a Redis store if running multiple backend replicas.
4. **Firebase Service Account:** If enabling FCM push notifications or Firestore sync, provide `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` in `backend/.env` only (never commit).
5. **Initial Super Admin Bootstrap:** `adminflow_dev` has seeded `roles` and `permissions`, and zero hardcoded admin credentials. Create your first `SUPER_ADMIN` via a secure bootstrap script or database seed before first login.
