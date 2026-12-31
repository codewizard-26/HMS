# Haven

**Multi-tenant hostel management for owners, wardens, accountants and residents.**

Haven brings room allocation, resident records, daily operations and fee tracking into one workspace per organization. An organization can manage multiple properties. A designated platform administrator manages access across organizations.

[Quick start](#quick-start) · [Roles](#roles-and-access) · [Workflows](#daily-workflows) · [Configuration](#configuration) · [Deployment](DEPLOYMENT.md)

## Quick start

Use **Node.js 22.20 or later**, npm and a PostgreSQL database. Haven uses npm workspaces. Run commands from the repository root.

### 1. Install dependencies

```sh
npm ci
```

### 2. Connect PostgreSQL

Create `be/.env` for local development. Set `DATABASE_URL` to the connection URI for a **development database**. Replace the sample values with your own.

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
API_PORT=4000
```

For Supabase, copy the PostgreSQL URI from **Connect → ORM → Drizzle**. You can supply the raw database password separately with `SUPABASE_DB_PASSWORD`. If you put it in the URI, URL-encode special characters. The migration command needs access to the direct database endpoint. See [Supabase connection](DEPLOYMENT.md#supabase-connection) for network and TLS requirements.

### 3. Initialize the database and start Haven

Confirm the target database before applying migrations. Back up an existing database first.

```sh
npm run migrate
npm run db:check
npm run dev
```

Open [Haven on localhost](http://localhost:3000). The root development command starts **both** Next.js and Fastify. Run it once per checkout. The API listens on `127.0.0.1:4000`.

### 4. Set up your first hostel

1. As the designated super admin, choose **New organization** on **Platform overview**. Enter the name and owner email. Share the one-time code privately. The owner selects **Join with an invite code** and sets a password. Use **Replace owner invite** for an unused or expired code. Public signup is disabled.
2. In **Overview**, add a property and a room with its bed capacity.
3. Under **Residents**, owners can enter an email during check-in or select **Invite resident** beside an active stay. Leave email blank for a bed assignment only. Owners can replace or cancel invites and manage access here.
4. Open **Staff** to invite a warden or accountant.
5. Share the one-time code privately. The recipient selects **Join with an invite code** and enters the invited email and a new password.

Invitations expire after 24 hours. Issuing another code for the same address in that organization replaces the previous one. Haven displays the code once. When configured, email delivery supports verification and password recovery.

## Roles and access

| Role | Starting page | Responsibilities |
| --- | --- | --- |
| Platform super admin | `/platform` | Review organizations and occupancy, suspend or restore access, revoke sessions and manage staff and resident logins |
| Organization owner | `/` | Manage properties, staff, reports, dues and subscription preferences. Review resident requests and cover the front desk |
| Warden | `/` | Check residents in and out, review leave and visits, record visitor arrivals and exits, manage tickets and meals |
| Accountant | `/dues` | Issue charges, record payments and print receipts, including settlement after checkout |
| Resident | `/portal` | View personal balances, receipts and attendance. Request leave and visits, report issues and choose meals |

Staff access spans the properties in their organization. Resident access follows the linked active stay and ends at checkout. Each email belongs to one account. Returning residents currently need a new email for a new stay.

Suspending an organization revokes member sessions. Restoring access preserves individual account settings. The platform administrator can delete staff or resident logins while retaining stay and payment records. Owner and super-admin logins are protected from deletion.

Platform-wide access requires a verified, enabled super-admin account explicitly designated in the backend. See [platform administration](DEPLOYMENT.md#platform-administration) before enabling it.

## Daily workflows

| Workflow | How it works |
| --- | --- |
| Attendance and leave | Active residents are present by default. Approved leave marks them absent on each covered date, including the first and last day. Pending and declined requests leave attendance unchanged. Requests can span up to 90 days. |
| Visitors | Only residents can request visits. Owners and wardens review requests. Approved guests appear at the gate on the visit date. Host leave blocks requests, approval and arrival on affected dates. Staff can still record an exit after leave or checkout. |
| Meals | Publish a menu for a property, date and meal. Residents opt in or skip. Staff record each serving once. Republishing a menu retains responses. |
| Complaints and maintenance | Residents report issues from their portal. Staff prioritize, assign, resolve and reopen tickets. Updates record the author, time and note. Assignment labels do not send notifications. |
| Reports | Owners can review occupancy, outstanding balances, collections over 7, 30 or 90 days and account activity. |

Calendar days use India time (`Asia/Kolkata`). The owner and warden dashboards link directly to pending visits, leave requests, unresolved tickets and the gate register.

### Resident payments and SaaS billing

Haven records resident charges in INR using integer paise. Owners and accountants record payments already received by cash, UPI or bank transfer. Partial payments are supported. Review receipts before saving because editing and reversals are unavailable. Open a receipt to print it or save it as a PDF.

**Organization subscriptions are preview-only.** Each room counts once, regardless of occupancy or bed capacity. Owners can save a billing contact and cycle. Optional rates produce estimates. Haven does not initiate payments or issue subscription invoices.

## Configuration

Backend development commands read process variables first, then the root `.env.local`, then `be/.env`. For frontend overrides, use `fe/.env.local`. Keep database and mail credentials in the backend. The production API reads its settings from the process environment.

| Setting | Used by | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API | Required PostgreSQL connection URI |
| `SUPABASE_DB_PASSWORD` | API and database tools | Optional raw password override for the Supabase runtime URI |
| `DATABASE_URL_UNPOOLED` | Migration and backup jobs | Optional direct URI with its own credentials for the same database |
| `PORT` | API | Render supplies this port. When set, Fastify listens on `0.0.0.0` and ignores `API_PORT`. |
| `API_PORT` | API | Local loopback port, default `4000` when `PORT` is unset |
| `API_URL` | Next.js server | Defaults to `http://127.0.0.1:4000`. Supply the base URL without `/api` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | API | Optional as a group. Use an email address for the sender and TLS on port 465 or STARTTLS on 587 |
| `PLATFORM_ADMIN_ID` | API | Optional account UUID for platform-wide management |
| `PREVIEW_MONTHLY_PAISE`, `PREVIEW_ANNUAL_PAISE` | API | Optional amount per room for the complete cycle. Leave unset until pricing is approved |

For password sign-in, set `DATABASE_URL` with its database password. Add `PLATFORM_ADMIN_ID` to enable the designated super admin. The production start script sets `NODE_ENV` automatically.

With SMTP unset, new owners and invitees can use passwords immediately. Email addresses are unverified and email recovery is unavailable. Existing accounts awaiting verification stay blocked. Enabling SMTP requires unverified users to verify before they can continue. A partial mail configuration fails at startup.

## Architecture

The browser talks to Next.js. Server components and actions call the private Fastify API, which derives access from the session and queries PostgreSQL through Drizzle ORM and node-postgres.

| Directory | Responsibility |
| --- | --- |
| [fe/app](fe/app) | Next.js App Router pages, layouts and error handling |
| [fe/features](fe/features) | Feature components, server actions and data access |
| [fe/lib](fe/lib) | Shared server-side API and session transport |
| [be/routes](be/routes) and [be/middleware](be/middleware) | HTTP routes, session checks, role restrictions and activity logging |
| [be/controllers](be/controllers) and [be/schemas](be/schemas) | Request handling and Zod validation |
| [be/services](be/services) and [be/db](be/db) | Business rules, organization-scoped queries and Drizzle mappings |
| [be/migrations](be/migrations) and [be/scripts](be/scripts) | Numbered SQL migrations, diagnostics, backup and restore tooling |

For schema changes, append a numbered SQL migration and update [the Drizzle schema](be/db/schema.ts) together. The migration runner compares checksums with the database ledger. Editing an applied migration breaks that check.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start both development servers |
| `npm run check` | Type-check the frontend and backend |
| `npm run build` | Compile the API and build the production web app |
| `npm run migrate` | Apply pending migrations to the configured database |
| `npm run db:check` | Verify connections, migration history and required columns in read-only transactions |
| `npm run backup` | Create a PostgreSQL archive of the public schema |
| `npm run restore -- /absolute/path/file.dump` | Restore a trusted archive into an empty, separate target |

## Deployment

Follow the [deployment and recovery guide](DEPLOYMENT.md) for Render with a separate Next.js host or for running both services on one host.

| Symptom | First check |
| --- | --- |
| `EADDRINUSE` on port 4000 | Check [API liveness](http://127.0.0.1:4000/health/live). If Haven is already running, reuse it or stop the earlier development command before restarting. |
| Sign-in reports an unavailable service | Check [API readiness](http://127.0.0.1:4000/health/ready), then run `npm run db:check`. Confirm the frontend API URL matches the backend port. |
| Database hostname fails to resolve | Check the provider hostname, DNS and network access to the direct endpoint as well as the pooler. |
| PostgreSQL returns `28P01` | Verify the database role, database password and URI encoding. |
