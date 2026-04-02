# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Smart Home MoniK — Мобилно приложение

`artifacts/smart-home-monik/` — Expo (React Native) приложение за управление на умен дом, изцяло на **български**.

### Архитектура на Smart Home MoniK

- **Local-first**: Всичко работи локално чрез AsyncStorage и Tuya LAN протокол. Cloud само при нужда.
- **Tuya SDK**: `lib/tuyaLocal.ts` — директна TCP/UDP комуникация с Tuya устройства по местна мрежа (порт 6668/6666). Без нужда от cloud key при базово управление.
- **Гласов помощник**: `lib/commandParser.ts` — изцяло локален Bulgarian NLP parser без онлайн обучение. Поддържа команди без задължително назоваване на помощника.
- **Сменяемо име на помощника**: Настройки →名 на помощника (по подразбиране "Мони"). Запазва се в AsyncStorage.
- **Alexa**: Интеграция чрез Tuya Smart Alexa Skill — настройва се от екрана Настройки → Интеграции.
- **Алисия App**: Webhook-базирана интеграция, конфигурируема от Настройки.

### Структура на Smart Home MoniK

```text
artifacts/smart-home-monik/
├── app/
│   ├── _layout.tsx              # Root layout + AppProvider + onboarding redirect
│   ├── onboarding.tsx           # 3-стъпков onboarding с настройка на дома и помощника
│   └── (tabs)/
│       ├── index.tsx            # Начален екран (статус, бързи сцени, устройства)
│       ├── devices.tsx          # Управление на устройства + търсене + стаи
│       ├── scenes.tsx           # Сцени (вградени + потребителски)
│       ├── assistant.tsx        # Чат интерфейс с помощника (Мони)
│       └── settings.tsx         # Настройки (помощник, дом, Alexa, Алисия, Tuya)
├── components/
│   ├── DeviceCard.tsx           # Карта за устройство с toggle и статус
│   ├── SceneCard.tsx            # Карта за сцена с бутон за стартиране
│   ├── RoomFilter.tsx           # Хоризонтален филтър по стаи
│   └── AddDeviceModal.tsx       # Модал за добавяне на устройство (авто/ръчно)
├── context/AppContext.tsx        # Глобален state: устройства, сцени, настройки
├── constants/
│   ├── colors.ts                # Дизайн токени (light/dark, оранжево + тъмно синьо)
│   ├── i18n.ts                  # Пълен Bulgarian i18n speech layer (ЛОКАЛЕН)
│   └── deviceTypes.ts           # Конфигурация на 20+ типа Tuya устройства
├── lib/
│   ├── tuyaLocal.ts             # Tuya LAN протокол (TCP порт 6668, UDP 6666)
│   ├── commandParser.ts         # Bulgarian NLP команден parser (100% локален)
│   └── storage.ts               # AsyncStorage wrapper за локален store
└── hooks/useColors.ts           # Light/dark тема hook
```

### Как да се тества

**Онлайн (Replit preview):**
- Отвори preview → сканирай QR код с Expo Go

**Локално на компютър:**
```bash
git clone <repo>
pnpm install
cd artifacts/smart-home-monik
pnpm dev
```

**На Android (физическо устройство):**
- Инсталирай Expo Go от Google Play
- Сканирай QR кода от терминала

**Build за Android APK:**
```bash
npx eas build --platform android --profile preview
```

### Какво работи локално (без интернет)
- Управление на устройства чрез Tuya LAN (TCP порт 6668)
- Bulgarian NLP parser и команден интерфейс
- Всички настройки (AsyncStorage)
- Сцени и устройства (AsyncStorage)
- Автоматично UDP discovery (порт 6666)

### Какво използва cloud при нужда
- Синхронизация с Tuya облак (опционално, от настройки)
- Alexa интеграция (OAuth)
- Push известия (ако са активирани)

### Съвместимост с Alexa и Алисия
- **Alexa**: Настрой се от Настройки → Интеграции → Amazon Alexa. Използва Tuya Smart Alexa Skill.
- **Алисия App**: Webhook-базирана интеграция от Настройки → Интеграции → Алисия App.

### Смяна на името на помощника
- Настройки → Название на помощника → напиши ново → запази
- Работи без рестарт на приложението
- Командите работят и без да казваш името на помощника

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health` (full path: `/api/health`)
- Depends on: `@workspace/db`, `@workspace/api-zod`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.
