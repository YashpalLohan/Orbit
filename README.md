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

The demo seed creates three synthetic users, the Northstar Studio workspace, two projects, and 40 tasks. Configure `AUTH_SECRET` and optional OAuth credentials from `apps/web/.env.example` to enable sign-in. Email/password registration is available from the signup page.

## Workspace layout

- `apps/web`: Next.js App Router application.
- `apps/realtime`: standalone Node service for persistent WebSocket connections.
- `packages/db`: Prisma schema, migrations, and demo seed.
- `packages/shared`: shared contracts and validation schemas.

## Environment

Database variables are documented in the root and package-specific `.env.example` files. Set `AUTH_SECRET` to a long random secret; configure `AUTH_GITHUB_ID`/`AUTH_GITHUB_SECRET` and `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` to enable those providers. OAuth buttons appear only when provider credentials are present. Never commit populated `.env` files.

## Checks

`pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` run the workspace checks. `pnpm test:e2e` runs the marketing browser checks; install Chromium once with `pnpm --filter @teamflow/web exec playwright install chromium`. CI runs lint, typecheck, unit tests, the browser suite, and build on pushes to `main` and pull requests.

## Current progress

Phases 1–3 established the monorepo and database foundation, shared design system, and public marketing experience. Phase 4 adds JWT sessions, credentials/OAuth sign-in, workspace-scoped APIs, role checks, invites, and team membership. Phase 5 adds the authenticated workspace shell, project CRUD/archive, task CRUD, assignment, status/priority/due date fields, filters/search, and one-level subtasks. Phase 6 adds a keyboard-accessible drag-and-drop board with optimistic moves and rollback, plus fractional position keys for ordering. Phase 7 adds the authenticated Socket.IO service, project rooms, live task broadcasts, presence, and reconnecting client indicators. Phase 8 adds Yjs/Tiptap task descriptions, Postgres snapshots, awareness cursors, and IndexedDB-backed offline edits. Pricing remains UI-only; payment processing is intentionally not included.
