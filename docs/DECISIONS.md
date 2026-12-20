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

## Phase 5

- Keep task descriptions for the collaborative editor phase in the Yjs byte field rather than introduce a second plain-text source of truth.
- Project archive toggles the existing `Project.status`; it does not delete tasks. Task deletion remains explicit and cascades its subtasks through the Prisma relation.
- Search and status filters are immediately responsive over the authorized project task set; the API also supports bounded title search and status filtering for later paginated views.
- Subtasks are restricted server-side to one child level. Project teams supply the assignee choices; workspace membership is rechecked on every assignment write.

## Phase 6

- Use the `fractional-indexing` library for task ordering keys so moving a task writes only its new key and status. Existing demo seed rows are rewritten with valid fractional keys on each seed run.
- Keep list and board views side by side. Board lanes accept keyboard and pointer drags; failed writes restore the prior task list and show an error.
- Dragging inserts before the hovered card or appends when dropped on a lane body. Lanes remain horizontally scrollable and snap on narrow screens.

## Phase 7

- Issue five-minute Auth.js encrypted realtime tickets from the authenticated web app using a dedicated salt and the shared `AUTH_SECRET`. The realtime server decrypts the ticket and rechecks the user record.
- Join workspace and project rooms only after checking workspace membership and project ownership. Every task broadcast rechecks membership and write permission and reads the task from Postgres before emitting it.
- Treat Socket.IO as a delivery and presence channel; the existing authenticated HTTP APIs remain the mutation source of truth. Clients broadcast after successful writes and refresh from Postgres after reconnect.
- Disconnect sockets when their short-lived ticket expires; clients request a fresh ticket and reconnect with Socket.IO backoff.

## Phase 8

- Store task description updates as Yjs state in `YDocument` and mirror the snapshot into `Task.descriptionYDoc`; debounce writes to Postgres and flush on room eviction and service shutdown.
- Use the y-websocket wire protocol with the WebSocket upgrade handler attached to the same HTTP server as Express and Socket.IO. Yjs merges concurrent edits; task membership and the shared `task:write` permission are checked before document access.
- Keep a browser IndexedDB copy of each task document so edits made while Render is asleep survive refreshes and replay when the provider reconnects. The in-memory provider also uses exponential reconnect backoff.
- VIEWER members may receive document state but the server closes the connection if they send a document update; presence awareness remains per Yjs room.

## Phase 9

- Store comments as plain text and render them as text nodes. Mentions use workspace member email addresses (`@name@example.com`) so notifications resolve to verified workspace membership without accepting arbitrary user IDs.
- Restrict replies to one level, and allow only the comment author to edit or delete. Every comment and task activity query is scoped by workspace and project membership.
- Persist notifications in Postgres, expose per-user read/unread APIs, and deliver new assignment, mention, and reply alerts through authenticated user-specific Socket.IO rooms. Daily due-soon notifications are idempotent per task and calendar day; set `CRON_SECRET` and schedule `/api/cron/due-soon` once per day in Vercel Cron.
- Activity entries are append-only, and the task drawer shows comment and task activity together. Pagination uses stable comment/activity cursors.

## Phase 10

- Uploads go directly from the browser to Cloudflare R2 with five-minute signed PUT URLs. The web app stores only metadata in Postgres and issues short-lived signed GET URLs after checking task membership.
- Restrict files to JPEG, PNG, GIF, WebP, PDF, plain text, and CSV, with a 10 MiB maximum. Validate ownership metadata, actual object size, content type, and file signature when the client confirms an upload.
- Workspace members with `attachment:write` may upload and delete files; all task readers may preview/download. A failed confirm can leave an untracked object, so configure an R2 lifecycle rule to remove unfinished uploads after one day.

## Phase 11

- Compute analytics from workspace-scoped Prisma aggregates and activity records, with a 7, 30, or 90 day range. Project analytics further scopes tasks and completion events to the selected project.
- Record completions from task update activity entries that include `status: DONE`; reopenings and later completions count as separate completion events. Average cycle time measures task creation to each completion event.
- Exclude completed tasks from the current workload chart; show unassigned open tasks as a separate bucket. Subtasks are excluded from top-level status, workload, and overdue totals to avoid double counting.
- Use Recharts with the TeamFlow palette and compact rounded bars; keep charts dynamically data-driven with loading and error states.

## Phase 12

- Use `cmdk` for the command palette and query only workspace projects and top-level tasks for which the signed-in user has a membership. Open it with `/` or Cmd/Ctrl+K, and preserve keyboard selection and Escape dismissal.
- Persist the light/dark choice in local storage and default to the operating-system preference. A small pre-hydration script applies the saved theme to prevent a flash; CSS variables keep both modes in the warm palette.
- Set CSP and browser security headers in Next config. Allow inline scripts for Next’s inline payload and theme bootstrap; allow `unsafe-eval` only in development. Keep image and connection sources restricted to HTTPS and websocket endpoints.
- Run CI against an ephemeral PostgreSQL service, apply Prisma migrations, start the realtime service alongside Next, and exercise signup, task/comment flows, realtime updates, keyboard drag, search, theme switching, and a simulated signed-upload exchange.
- Run the realtime production entry through `tsx` so Node can execute the TypeScript workspace package exports as configured; keep its separate build step as a compile check.
