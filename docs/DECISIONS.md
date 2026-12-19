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

## Phase 4

- Use Auth.js JWT sessions with the Prisma adapter for account persistence; credentials are bcrypt-hashed and GitHub/Google providers are enabled only when their environment variables are set.
- Store only a SHA-256 digest of each invite token. Invites expire after seven days and acceptance requires a signed-in user whose email matches the invitation.
- Return 404 for workspace resources when the requester is not a member, avoiding workspace-existence leaks. Every workspace read/write checks membership and the shared role matrix.
- OWNER alone can grant ADMIN or change workspace settings; ADMIN can manage members at MEMBER/VIEWER level and teams. Workspace deletion and transfer are deferred until their UX and data-retention rules are defined.
- Apply small in-memory rate limits to auth and write endpoints; limits reset on process restart and are suitable for this single-instance free-tier deployment.
