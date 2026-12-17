# AdminFlow — Architecture Blueprint (`ARCHITECTURE.md`)

> Single source of architectural truth for **AdminFlow**. Consult this document before exploring or modifying code, and update it whenever files, routes, hooks, services, repositories, or configurations change.

---

## 1. Full Tree Hierarchy

```text
c:\React Native\AdminPanel\
├── index.html                      # Vite HTML entry point mounting #root
├── package.json                    # Scripts, project metadata, and approved dependencies
├── tsconfig.json                   # Strict TypeScript config + @/* and react-native aliases
├── tsconfig.node.json              # TypeScript config for Vite/Vitest config files
├── vite.config.ts                  # Vite bundler config (react-native -> react-native-web)
├── vitest.config.ts                # Vitest test runner config (jsdom + RNW aliases)
├── eslint.config.js                # ESLint flat config (TS + React Hooks + Prettier)
├── .prettierrc                     # Prettier formatting rules
├── .prettierignore                 # Files excluded from Prettier
├── .gitignore                      # Git ignore rules
├── REQUIREMENTS.md                 # Project scope, modules, RBAC matrix, workflows, FR/NFRs
├── ARCHITECTURE.md                 # This architecture blueprint
├── BACKEND_DISCOVERY.md            # Phase 4-5 backend discovery & integration blueprint
├── API_CONTRACT.md                 # Proposed /api/v1 REST endpoints, envelopes & error codes
├── BUSINESS_LOGIC.md               # Proposed service/repository workflows, audit & transactions
├── RBAC_MATRIX.md                  # Proposed server-side RBAC & self-protection matrix
├── DATABASE_DESIGN.md              # Proposed PostgreSQL & Prisma schema design
├── TECH_STACK.md                   # Approved dependencies and purposes
├── AGENTS.md                       # Permanent engineering and security rules
├── CHANGELOG.md                    # Phase-by-phase change history
├── INTEGRATION_MATRIX.md           # Route, nav, RBAC, and future API integration matrix
├── TEST_REPORT.md                  # Recorded verification and test results
├── backend/                        # Separate Node.js + Express + Prisma backend
│   ├── package.json                # Backend manifest (install pending user approval)
│   ├── tsconfig.json               # Strict NodeNext TypeScript configuration
│   ├── .env.example                # Safe environment variable template
│   ├── .gitignore                  # Backend ignore rules
│   ├── prisma/
│   │   ├── schema.prisma           # PostgreSQL schema (applied via init migration)
│   │   └── migrations/             # Prisma migration history (20261126121814_init)
│   └── src/
│       ├── server.ts               # HTTP server bootstrap & graceful shutdown
│       ├── app.ts                  # Express app (helmet, cors, logging, /api/v1, errors)
│       ├── config/                 # env.ts, cors.ts, prisma.ts
│       ├── types/                  # api.ts, auth.ts, express.d.ts
│       ├── utils/                  # ApiError.ts, apiResponse.ts, password.ts (Argon2id), token.ts (JWT/SHA-256)
│       ├── middleware/             # requestId, requestLogger, validateRequest, rateLimiter, authenticateAdmin, notFound, errorHandler
│       ├── validators/             # common.validator.ts, auth.validator.ts (Zod)
│       ├── repositories/           # base.repository.ts, auth.repository.ts, interfaces.ts
│       ├── services/               # health.service.ts, firebase.service.ts, auth.service.ts, interfaces.ts
│       ├── controllers/            # health.controller.ts, auth.controller.ts
│       ├── routes/                 # index.ts (/api/v1), health, placeholder, auth, users, admins, roles, notifications, auditLogs
│       └── __tests__/              # app.test.ts, auth.test.ts
└── src/
    ├── main.tsx                    # Application bootstrap (createRoot -> App)
    ├── App.tsx                     # Root providers (QueryClientProvider + AppRouter)
    ├── vite-env.d.ts               # Vite client environment type definitions
    ├── config/
    │   ├── emptyModule.ts          # Web stub for native-only modules (e.g. NativeSvgSoundModule)
    │   ├── env.ts                  # Typed runtime environment variables (VITE_*)
    │   ├── queryClient.ts          # TanStack Query client configuration
    │   └── routes.ts               # Canonical route path constants
    ├── navigation/
    │   ├── AppRouter.tsx           # React Router configuration and nested route tree
    │   ├── AppRouter.test.tsx      # Navigation, responsive shell, and route guard tests
    │   ├── navItems.ts             # Canonical sidebar navigation items & path lookup
    │   └── ProtectedRoute.tsx      # Auth & RBAC route guard wrapper
    ├── screens/
    │   ├── ActivityLogsScreen.tsx  # Activity Logs module placeholder
    │   ├── AdminsScreen.tsx        # Administrators module placeholder
    │   ├── DashboardScreen.tsx     # Dashboard module placeholder
    │   ├── LoginScreen.tsx         # Sign-in placeholder route for unauthenticated redirects
    │   ├── NotificationsScreen.tsx # Notifications module placeholder
    │   ├── RolesScreen.tsx         # Roles & Permissions module placeholder
    │   ├── SettingsScreen.tsx      # Settings module placeholder
    │   ├── UnauthorizedScreen.tsx  # 403 Unauthorized route
    │   └── UsersScreen.tsx         # Users module placeholder
    ├── components/
    │   ├── layout/
    │   │   ├── AdminLayout.tsx     # Main authenticated shell (Sidebar + TopHeader + Outlet)
    │   │   ├── AppShell.tsx        # Responsive React Native Web outer container
    │   │   ├── ModulePlaceholder.tsx # Reusable placeholder card for module routes
    │   │   ├── PageHeader.tsx      # Reusable PageHeader & PageContainer
    │   │   ├── Sidebar.tsx         # Collapsible desktop sidebar & mobile/tablet drawer
    │   │   └── TopHeader.tsx       # Breadcrumbs, page title, theme/notifications/profile controls
    │   ├── theme/
    │   │   ├── ThemeProvider.tsx   # Light/dark theme context & persistence
    │   │   ├── ThemeProvider.test.tsx
    │   │   └── ToastProvider.tsx   # Toast notification queue & live region
    │   └── ui/
    │       ├── index.ts            # Reusable UI component barrel exports
    │       ├── Avatar.tsx          # User avatar with initials fallback
    │       ├── Badge.tsx           # Badge & StatusIndicator
    │       ├── Button.tsx          # Multi-variant accessible button
    │       ├── Card.tsx            # Card & StatCard
    │       ├── Checkbox.tsx        # Accessible checkbox
    │       ├── DataDisplay.test.tsx
    │       ├── DataTable.tsx       # TanStack Table wrapper with sorting & states
    │       ├── FormControls.test.tsx
    │       ├── Input.tsx           # Labeled text input with validation states
    │       ├── Modal.tsx           # Modal & ConfirmDialog
    │       ├── Pagination.tsx      # Responsive pagination bar
    │       ├── Radio.tsx           # Radio & RadioGroup
    │       ├── SearchInput.tsx     # Clearable search input
    │       ├── Select.tsx          # Accessible dropdown select
    │       ├── Spinner.tsx         # Spinner & Skeleton loaders
    │       ├── StateDisplay.tsx    # EmptyState & ErrorState
    │       ├── Tabs.tsx            # Accessible tab bar
    │       └── Tooltip.tsx         # Hover tooltip popover
    ├── hooks/
    │   ├── useDocumentTitle.ts     # Updates browser document.title per screen
    │   ├── useResponsive.ts        # Breakpoint & viewport helper hook
    │   ├── useResponsive.test.ts
    │   ├── useTheme.ts             # Theme context consumer hook
    │   └── useToast.ts             # Toast context consumer hook
    ├── theme/
    │   └── tokens.ts               # Design tokens, spacing, typography, light/dark palettes
    ├── services/
    │   └── index.ts                # Domain service layer barrel (pending API contracts)
    ├── repositories/
    │   └── types.ts                # Abstract HttpClient contract for data adapters
    ├── types/
    │   ├── auth.ts                 # AuthStatus & AuthSession contracts
    │   ├── common.ts               # Generic pagination types
    │   ├── rbac.ts                 # AdminRole & ROLE_HIERARCHY definitions
    │   └── react-native.d.ts       # TypeScript module declarations for react-native / react-native-web
    └── utils/
        ├── permissions.ts          # Pure RBAC role-checking helpers
        └── permissions.test.ts     # Unit tests for permission helpers
```

---

## 2. Architectural Layers

| Layer             | Directory           | Responsibility                                             | Rules                                     |
| ----------------- | ------------------- | ---------------------------------------------------------- | ----------------------------------------- |
| **Configuration** | `src/config/`       | Runtime env, route constants, QueryClient setup            | No UI or business logic                   |
| **Navigation**    | `src/navigation/`   | React Router setup, protected routes, role guards          | Delegates rendering to `screens/`         |
| **Screens**       | `src/screens/`      | Page-level views composing components and hooks            | No direct `fetch`/HTTP calls              |
| **Components**    | `src/components/`   | Reusable React Native Web UI primitives & widgets          | Presentational or localized UI state only |
| **Hooks**         | `src/hooks/`        | TanStack Query hooks (`useQuery`/`useMutation`) & UI hooks | Calls `services/`, never raw `fetch`      |
| **Services**      | `src/services/`     | Business orchestration, Zod validation, error mapping      | Calls `repositories/`                     |
| **Repositories**  | `src/repositories/` | Typed HTTP/API client adapters implementing `HttpClient`   | Only layer aware of transport/endpoints   |
| **Types**         | `src/types/`        | Domain models, RBAC types, pagination contracts            | Zero runtime side effects                 |
| **Utilities**     | `src/utils/`        | Pure helper functions (permissions, formatting)            | Stateless and unit-tested                 |

---

## 3. Data Flow & State Lifecycle

```mermaid
flowchart LR
    UI["Screens & Components (React Native Web)"] -->|"calls"| Hooks["Hooks (TanStack Query)"]
    Hooks -->|"validates & orchestrates"| Services["Services (Business Logic + Zod)"]
    Services -->|"invokes"| Repos["Repositories (HttpClient Adapter)"]
    Repos -->|"HTTPS / JSON"| API["Existing Backend API"]
    API -->|"Response / 401 / Errors"| Repos
    Repos -->|"Typed DTOs"| Services
    Services -->|"Domain Models"| Hooks
    Hooks -->|"Cached Server State"| UI
```

### State Boundaries

- **Server State:** Managed exclusively by **TanStack Query** (`@tanstack/react-query`) via `src/config/queryClient.ts`.
- **Form State:** Managed by **React Hook Form** + **Zod** schemas inside form components.
- **Navigation State:** Managed by **React Router** (`src/navigation/AppRouter.tsx`).
- **Backend Integration:** Deferred until backend API specifications are provided; `src/repositories/types.ts` defines the transport boundary without inventing endpoints.

---

## 4. Feature-to-File Fast Lookup Matrix

| Feature / Concern    | File Path                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| App Bootstrap        | [`src/main.tsx`](file:///c:/React%20Native/AdminPanel/src/main.tsx)                                             |
| Root Providers       | [`src/App.tsx`](file:///c:/React%20Native/AdminPanel/src/App.tsx)                                               |
| Routing & Navigation | [`src/navigation/AppRouter.tsx`](file:///c:/React%20Native/AdminPanel/src/navigation/AppRouter.tsx)             |
| Route Constants      | [`src/config/routes.ts`](file:///c:/React%20Native/AdminPanel/src/config/routes.ts)                             |
| Environment Config   | [`src/config/env.ts`](file:///c:/React%20Native/AdminPanel/src/config/env.ts)                                   |
| Query Client Config  | [`src/config/queryClient.ts`](file:///c:/React%20Native/AdminPanel/src/config/queryClient.ts)                   |
| Layout Shell         | [`src/components/layout/AppShell.tsx`](file:///c:/React%20Native/AdminPanel/src/components/layout/AppShell.tsx) |
| Initial Entry Screen | [`src/screens/HomeScreen.tsx`](file:///c:/React%20Native/AdminPanel/src/screens/HomeScreen.tsx)                 |
| RBAC Types           | [`src/types/rbac.ts`](file:///c:/React%20Native/AdminPanel/src/types/rbac.ts)                                   |
| Permission Helpers   | [`src/utils/permissions.ts`](file:///c:/React%20Native/AdminPanel/src/utils/permissions.ts)                     |
| Repository Contract  | [`src/repositories/types.ts`](file:///c:/React%20Native/AdminPanel/src/repositories/types.ts)                   |
| Vite RNW Config      | [`vite.config.ts`](file:///c:/React%20Native/AdminPanel/vite.config.ts)                                         |
| Vitest Config        | [`vitest.config.ts`](file:///c:/React%20Native/AdminPanel/vitest.config.ts)                                     |
