# AdminFlow — Technology Stack (`TECH_STACK.md`)

This document records every approved dependency installed in `AdminFlow`, its exact version range, and its architectural purpose.

---

## 1. Runtime Dependencies

| Package                 | Version    | Purpose                                                                                                                |
| ----------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `react`                 | `^19.3.1`  | Core UI library for component rendering and state/effect primitives.                                                   |
| `react-dom`             | `^19.3.1`  | DOM renderer mounting the React Native Web root tree (`createRoot`).                                                   |
| `react-native-web`      | `^0.21.4`  | Cross-platform React Native primitives (`View`, `Text`, `Pressable`, `StyleSheet`) compiled to accessible web DOM/CSS. |
| `react-router-dom`      | `^7.18.7`  | Client-side routing, nested layouts, and protected route wrappers.                                                     |
| `@tanstack/react-query` | `^5.108.4` | Server-state fetching, caching, deduplication, pagination, and mutation invalidation.                                  |
| `@tanstack/react-table` | `^9.3.1`   | Headless data table engine for sorting, filtering, and server-backed pagination.                                       |
| `react-hook-form`       | `^7.92.0`  | Performant, uncontrolled-first form state management for user/admin CRUD forms.                                        |
| `zod`                   | `^4.6.7`   | Schema-based runtime validation and TypeScript type inference for forms and payloads.                                  |
| `lucide-react-native`   | `^1.81.0`  | Crisp SVG icon library compatible with React Native Web (installs `react-native-svg` as peer dependency).              |

---

## 2. Development & Testing Dependencies

| Package                     | Version    | Purpose                                                                                       |
| --------------------------- | ---------- | --------------------------------------------------------------------------------------------- |
| `vite`                      | `^8.3.8`   | Fast ESM dev server and production bundler with `react-native` → `react-native-web` aliasing. |
| `@vitejs/plugin-react`      | `^6.3.0`   | React Fast Refresh and JSX transform plugin for Vite.                                         |
| `typescript`                | `^6.0.3`   | Static type checking (`strict: true`) across application and test code.                       |
| `@types/react`              | `^19.3.3`  | TypeScript type definitions for React.                                                        |
| `@types/react-dom`          | `^19.3.0`  | TypeScript type definitions for React DOM.                                                    |
| `eslint`                    | `^10.15.0` | Static code analysis and bug/style rule enforcement.                                          |
| `@eslint/js`                | `^10.0.1`  | Official ESLint recommended JavaScript/base ruleset.                                          |
| `typescript-eslint`         | `^8.74.0`  | TypeScript parser and recommended lint rules for ESLint flat config.                          |
| `eslint-plugin-react-hooks` | `^7.1.1`   | Enforces Rules of Hooks and exhaustive effect dependencies.                                   |
| `eslint-config-prettier`    | `^10.1.8`  | Disables ESLint formatting rules that conflict with Prettier.                                 |
| `prettier`                  | `^3.10.1`  | Deterministic code formatting across `.ts`, `.tsx`, `.json`, and `.md` files.                 |
| `vitest`                    | `^5.1.2`   | Fast Vite-native unit and component test runner.                                              |
| `jsdom`                     | `^31.0.1`  | Browser-like DOM environment for Vitest component tests.                                      |
| `@testing-library/react`    | `^16.3.3`  | User-centric React component testing utilities.                                               |
| `@testing-library/dom`      | `^10.4.2`  | Core DOM query and assertion helpers required by React Testing Library.                       |

---

## 3. Proposed Backend Dependencies (`backend/package.json` — Pending Approval Before Installation)

| Package                     | Version              | Purpose                               | Benefits                                                                | Limitations                                                | Alternatives                |
| --------------------------- | -------------------- | ------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------- |
| `express`                   | `^5.1.0`             | HTTP server & REST routing            | Minimal, mature, native async error forwarding in v5                    | Requires explicit middleware composition                   | Fastify, NestJS, Hono       |
| `@prisma/client` & `prisma` | `^6.6.0`             | Type-safe PostgreSQL ORM & migrations | Auto-generated TS types, declarative schema, safe parameterized queries | Migration & schema learning curve; binary engine footprint | Drizzle ORM, TypeORM, Knex  |
| `zod`                       | `^3.24.2`            | Request & env validation              | Shares validation paradigm with frontend; runtime + TS inference        | Extra schema boilerplate                                   | Joi, Valibot, Yup           |
| `cors`                      | `^2.8.5`             | CORS middleware                       | Simple origin allowlist & credential support                            | Basic feature set                                          | Custom header middleware    |
| `helmet`                    | `^8.1.0`             | Security HTTP headers                 | Sets CSP, HSTS, X-Frame-Options, etc. out of the box                    | May need CSP tuning for specific assets                    | Manual header middleware    |
| `morgan`                    | `^1.10.0`            | HTTP request logging                  | Standard formats (`dev`, `combined`), minimal setup                     | Not structured JSON by default                             | Pino (`pino-http`), Winston |
| `dotenv`                    | `^16.5.0`            | `.env` loader                         | Standard local env loading                                              | Not for production secret management                       | Node `--env-file` flag      |
| `tsx` & `typescript`        | `^4.19.3` / `^5.8.3` | TS execution & compilation            | Fast ESM dev watch & strict type checking                               | Requires build step for production                         | `ts-node`, SWC              |

---

## 4. Planned Future Integrations (Excluded From Initial Setup)

- **Frontend:** `@hookform/resolvers` (for connecting `react-hook-form` with `zod` schemas).
- **Infrastructure & Services (Future):** **Redis** (caching & rate limiting), **Cloudinary / S3** (avatar/media storage), **FCM** (push notifications), and **Docker** (containerization).
