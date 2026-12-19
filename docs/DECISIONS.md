# Decisions

## Phase 1

- Use pnpm workspaces with independently deployable `apps/web` and `apps/realtime`, plus `packages/db` and `packages/shared`.
- Use Prisma 6 with PostgreSQL and separate pooled (`DATABASE_URL`) and direct (`DIRECT_URL`) connection strings for hosted pooling and migrations.
- Keep pricing UI-only. OAuth, realtime auth, and storage credentials are represented in app-specific env examples and will be implemented in later phases.
- Use deterministic demo records so rerunning the seed is safe; use synthetic identities and no real email addresses.
- Check the initial migration SQL into source control and apply deployed migrations through Prisma.
