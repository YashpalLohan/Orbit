# TeamFlow

TeamFlow is a collaborative project workspace built with Next.js, PostgreSQL, Prisma, Auth.js, Socket.IO, Yjs, and Cloudflare R2. It combines a warm project board, collaborative task descriptions, comments, notifications, file attachments, and project analytics.

## Architecture

```mermaid
flowchart LR
  Browser[Browser: Next.js UI, Yjs, IndexedDB] -->|HTTPS, Auth.js JWT| Web[Vercel Hobby: Next.js App Router]
  Browser -->|Socket.IO + Yjs WebSocket| RT[Render Free: Express realtime service]
  Web -->|Prisma pooled connection| Neon[(Neon PostgreSQL)]
  RT -->|Prisma direct connection| Neon
  Web -->|presigned PUT / GET| R2[(Cloudflare R2)]
  Web -->|daily due-soon request| Cron[Vercel Cron]
  Cron --> Web
  RT -->|room broadcasts, presence| Browser
```

The attached FlowSync image is a visual reference only. Product names, illustration, and copy in this app are original TeamFlow work.

## Local development

Requirements: Node.js 22+, pnpm 11+, and Docker Compose.

1. Copy `.env.example` to `packages/db/.env` and copy `apps/web/.env.example` and `apps/realtime/.env.example` to the corresponding `.env` files.
2. Set the same random `AUTH_SECRET` in both app files. OAuth is optional; email/password sign-in works without provider credentials.
3. Run `pnpm install`.
4. Run `pnpm dev`. It starts local PostgreSQL, applies migrations, seeds the demo data, and runs the web app at `http://localhost:3000` plus realtime at `http://localhost:4001`.

The demo seed creates three synthetic users, the Northstar Studio workspace, two projects, and 40 tasks. Re-running `pnpm db:seed` refreshes the sample records. The realtime service health check is `http://localhost:4001/api/health`; the web health check is `http://localhost:3000/api/health`.

Useful database commands: `pnpm db:up`, `pnpm db:migrate`, `pnpm db:seed`, and `pnpm db:generate`.

## Environment variables

Copy the example files; never commit populated `.env` files.

| Variable | App | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | web, realtime, db | PostgreSQL connection; use Neon’s pooled URL for web and its direct URL for the realtime service. |
| `DIRECT_URL` | db, deploy build | Unpooled Neon URL for Prisma migrations. |
| `AUTH_SECRET` | web, realtime | Shared Auth.js secret used for sessions and five-minute realtime tickets. Use a long random value. |
| `AUTH_URL` | web | Public web origin, such as `https://teamflow.example.com`. |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | web | Optional GitHub OAuth credentials. |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | web | Optional Google OAuth credentials. |
| `PORT` | realtime | HTTP, Socket.IO, and Yjs WebSocket port; defaults to `4001`. |
| `WEB_ORIGIN` | realtime | Comma-separated allowed browser origins, including the production Vercel domain. |
| `REALTIME_URL` | web | Server-side realtime URL. |
| `NEXT_PUBLIC_REALTIME_URL` | web | Browser-visible realtime URL, such as `https://teamflow-realtime.onrender.com`. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | web | Cloudflare R2 S3-compatible credentials and bucket. Leave blank to disable file uploads. |
| `CRON_SECRET` | web | Secret bearer token for `/api/cron/due-soon`. Vercel Cron sends it as `Authorization: Bearer …`. |
| `RESEND_API_KEY`, `EMAIL_ENABLED` | web | Reserved optional email configuration. Email delivery is disabled by default. |

`DATABASE_URL` and `DIRECT_URL` point to the same local Compose database during development. Compose publishes PostgreSQL on host port `5433` so an existing local PostgreSQL service on the usual `5432` port can keep running. On Neon, use its pooled connection string for `DATABASE_URL` and the unpooled connection string for `DIRECT_URL`.

## Free-tier deployment

Pricing and quotas change. Check each provider’s current dashboard before launch; these notes describe the selected deployment shape and the main free-tier constraints.

### 1. Neon PostgreSQL

Create a Neon Free project and database. Copy the pooled connection string into `DATABASE_URL` and the direct connection string into `DIRECT_URL`. The current Free plan includes 100 CU-hours per project/month, 1 GB Postgres storage per project, and scale-to-zero after five minutes of inactivity; a sleeping compute adds a short first-query delay. See [Neon Free plan limits](https://neon.com/docs/introduction/plans).

Apply migrations from a trusted local machine or CI using `pnpm db:migrate`. Seed demo data only for development.

### 2. Cloudflare R2

Create a Standard storage bucket and an API token scoped to that bucket with object read/write permission. Set the four `R2_*` values on the web deployment. Uploads are capped at 10 MiB and restricted to JPEG, PNG, GIF, WebP, PDF, plain text, and CSV; the server verifies signed object metadata, actual size, MIME type, and file signature before recording a file. Downloads and image previews use five-minute signed URLs. R2 currently includes 10 GB-month storage, 1 million Class A operations, and 10 million Class B operations each month for Standard storage; internet egress is free. See [R2 pricing and free tier](https://developers.cloudflare.com/r2/pricing/).

Optionally set a one-day lifecycle rule for untracked objects from interrupted uploads.

### 3. Render realtime service

Create a Render Web Service from `render.yaml` on the Free plan. Set its `DATABASE_URL` to Neon’s direct (non-pooled) connection string and `DIRECT_URL` to the same direct URL, set `AUTH_SECRET` to the same value as the web app, and set `WEB_ORIGIN` to the Vercel production domain (comma-separate approved preview origins). The service exposes `/api/health` and shares one HTTP server between Express, Socket.IO, and Yjs.

Render Free services sleep after 15 minutes without inbound HTTP requests or WebSocket messages, and can take about a minute to wake. Clients reconnect with backoff and retain local Yjs updates in IndexedDB. To reduce cold starts, configure [cron-job.org](https://cron-job.org/) to `GET https://YOUR-REALTIME-SERVICE.onrender.com/api/health` every 10–14 minutes. Keep-alive pings use the free instance-hour allowance, and Render allocates 750 free instance hours per workspace each month. See [Render Free service limits](https://render.com/docs/free).

### 4. Vercel web app

Import the repository as a Vercel project and set **Root Directory** to `apps/web`; enable inclusion of files outside the root directory. Keep the repository’s pnpm workspace lockfile. Configure the build from the repository root with Prisma generation followed by the web build. Set the web variables from the table above, use the Vercel production URL for `AUTH_URL` and `WEB_ORIGIN`, and configure the OAuth callback URLs as `https://YOUR-DOMAIN/api/auth/callback/github` and `https://YOUR-DOMAIN/api/auth/callback/google`.

`vercel.json` registers a daily 09:00 UTC due-soon job. Set `CRON_SECRET` in Vercel. Hobby scheduled jobs run once per day and can start at any point within the scheduled hour; the job is idempotent per task and calendar day. Vercel has announced Cron Jobs as a legacy feature; if Schedules is enabled for your account, use its `GET` request method when migrating this route. See [Vercel Schedules and Cron Jobs](https://vercel.com/changelog/vercel-cron-jobs-will-migrate-to-schedules).

Pricing is an informational UI only; there is no payment processing.

## Quality checks

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

The browser suite covers the responsive marketing routes and an authenticated flow that signs up, creates a workspace/project/task, posts a comment, exercises keyboard drag-and-drop, checks command search and theme switching, and simulates a presigned file upload. CI starts PostgreSQL, applies migrations, and runs the suite with Chromium. For local browser setup, install Chromium with `pnpm --filter @teamflow/web exec playwright install chromium`.

## Current product scope and limitations

- Workspaces, teams, projects, tasks, roles, invites, comments, mentions, activity, notifications, file attachments, and analytics persist in PostgreSQL; realtime task updates and presence use authorized Socket.IO rooms.
- Yjs description documents persist to PostgreSQL and local browser IndexedDB; offline edits merge after reconnection.
- Auth.js supports email/password plus optional GitHub and Google OAuth. Resend credentials are documented but outbound email delivery is not wired; the app works with email disabled.
- Due-soon alerts run once daily on Vercel Hobby. Free-tier timing is not exact, and Neon/Render scale-to-zero can delay requests.
- Activity records and comments use cursor pagination APIs. Search is scoped to projects and top-level tasks the signed-in user can access.
- The pricing page does not collect payment. No Redis or paid runtime service is required.
