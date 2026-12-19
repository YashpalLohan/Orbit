# Decisions

## Phase 1

- Use pnpm workspaces with independently deployable `apps/web` and `apps/realtime`, plus `packages/db` and `packages/shared`.
- Use Prisma 6 with PostgreSQL and separate pooled (`DATABASE_URL`) and direct (`DIRECT_URL`) connection strings for hosted pooling and migrations.
- Keep pricing UI-only. OAuth, realtime auth, and storage credentials are represented in app-specific env examples and will be implemented in later phases.
- Use deterministic demo records so rerunning the seed is safe; use synthetic identities and no real email addresses.
- Check the initial migration SQL into source control and apply deployed migrations through Prisma.

## Phase 3

- Keep marketing pricing and account entry points as honest UI previews until the payments and authentication phases ship; the pricing page says payments are not enabled, and account forms do not claim to create sessions.
- Use three authored MDX samples with static generation for the blog. Use fictional customer quotes and text-only placeholder logos so no real customer marks or photos are implied.
- Use Playwright Chromium checks at 375, 768, 1280, and 1536 pixels for the responsive marketing homepage. The UI-only feature pages share the same responsive shell.
