# TeamFlow

TeamFlow is a collaborative workspace for projects, tasks, and team conversations. The repository is a pnpm monorepo with a Next.js web app, a separate realtime service, a shared package, and a Prisma/PostgreSQL data package.

## Local development

Requirements: Node.js 22+, pnpm 11+, and Docker Compose.

1. Copy `.env.example` to `packages/db/.env` (and copy each app's `.env.example` to its `.env`).
2. Start PostgreSQL with `docker compose up -d`.
3. Install packages with `pnpm install`.
4. Generate the Prisma client and apply the migration: `pnpm db:generate`, then `pnpm db:migrate`.
5. Create the demo data with `pnpm db:seed`.
6. Run the apps with `pnpm dev` (web at port 3000, realtime at port 4001).

The demo seed creates three synthetic users, the Northstar Studio workspace, two projects, and 40 tasks. Sign-in and the functional product features are built in later phases.

## Workspace layout

- `apps/web`: Next.js App Router application.
- `apps/realtime`: standalone Node service for persistent WebSocket connections.
- `packages/db`: Prisma schema, migrations, and demo seed.
- `packages/shared`: shared contracts and validation schemas.

## Environment

Database variables are documented in the root and package-specific `.env.example` files. The app examples reserve names for OAuth, realtime, R2, and optional Resend credentials; those integrations are added in later phases. Never commit populated `.env` files.

## Checks

`pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` run the workspace checks. `pnpm test:e2e` runs the marketing browser checks; install Chromium once with `pnpm --filter @teamflow/web exec playwright install chromium`. CI runs lint, typecheck, unit tests, the browser suite, and build on pushes to `main` and pull requests.

## Current progress

Phases 1–3 establish the monorepo and database foundation, the shared design system, and the public marketing experience. The marketing routes are statically rendered; account forms and pricing remain previews while their application and billing integrations are implemented in later phases.
