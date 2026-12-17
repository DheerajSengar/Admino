# AdminFlow — Development & Security Rules (`AGENTS.md`)

This file defines permanent engineering, architecture, and security rules for **AdminFlow**. All contributors and AI coding agents must follow these rules without exception.

---

## 1. Architecture & Code Organization

1. **Follow `ARCHITECTURE.md`:** Consult `ARCHITECTURE.md` before adding or modifying files, and update it whenever screens, services, repositories, hooks, routes, or configurations change.
2. **Strict Layer Separation:**
   - `screens/`: Page-level compositions; no direct `fetch`/HTTP calls.
   - `components/`: Reusable UI primitives and feature components built with `react-native-web`.
   - `navigation/`: Router configuration, route definitions, and auth/role guards.
   - `hooks/`: TanStack Query hooks and reusable UI/state hooks.
   - `services/`: Business logic, orchestration, and validation workflows.
   - `repositories/`: Data-access contracts and HTTP/API client adapters.
   - `types/`: Shared TypeScript interfaces, domain models, and RBAC types.
   - `utils/`: Pure helper functions (formatting, error normalization, permissions).
   - `config/`: Environment variables, constants, route paths, and query client config.
3. **No Expo:** Never introduce Expo packages, `expo-constants`, `app.json` Expo configs, or Expo Router. Use **React Native Web + Vite + React Router**.
4. **React Native Web Primitives:** Prefer `react-native` / `react-native-web` components (`View`, `Text`, `Pressable`, `TextInput`, `ScrollView`, `StyleSheet`) and `lucide-react-native` for icons.

---

## 2. Backend & Data Integrity Rules

1. **No Invented APIs or Schemas:** Never invent backend endpoints, database schemas, or response shapes without explicit specification or an existing API contract.
2. **No Fake Auth or Mock Backends:** Do not create hardcoded admin credentials, mock login bypasses, or fake in-memory databases in production code.
3. **Explicit Contracts:** All repository methods must be typed with explicit request/response interfaces in `src/types/`.

---

## 3. Dependency Management Rules

1. **Approval Required:** Before installing any new npm dependency not already approved in `TECH_STACK.md`, you must explain:
   - Purpose
   - Benefits
   - Limitations
   - Alternatives
   - Compatibility with React Native Web + Vite + React 19
     and wait for explicit user approval.

---

## 4. Security Rules

1. **Server-Enforced RBAC:** Client-side role checks (`Super Admin`, `Admin`, `Moderator`) are for UX only. Never rely on UI hiding as a security boundary.
2. **No Secrets in Source:** Never commit API keys, tokens, passwords, or `.env` files with real credentials. Use `import.meta.env.VITE_*` for public client configuration only.
3. **Input Validation:** Validate all form inputs and untrusted payloads with `zod` schemas before dispatching to services/repositories.
4. **Safe Rendering & Storage:** Never inject unsanitized HTML (`dangerouslySetInnerHTML`); avoid storing sensitive long-lived secrets in `localStorage` when HTTP-only cookies are available.
5. **Destructive Actions:** User deletion, blocking, and role changes must require explicit confirmation and clear error handling.

---

## 5. Code Quality & Verification Rules

1. **TypeScript Strictness:** `strict: true` must remain enabled; avoid `any` unless explicitly justified and typed at boundaries.
2. **Formatting & Linting:** All code must pass `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test`, and `npm run build`.
3. **Testing:** Write unit tests for utilities/services/repositories and component tests using **Vitest** and **React Testing Library**.
4. **Safe Edits:** Inspect existing files before modifying or overwriting them. Keep functions small, modular, and single-purpose.
