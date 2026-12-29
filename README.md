# Haven • Hostel management

One npm workspace with a Next.js frontend in `fe/` and a private Fastify API in `be/`. The backend uses Drizzle ORM with the node-postgres driver for Neon PostgreSQL. Database credentials stay in the backend.

## Local setup

Use Node 22.20+ and npm. From the repository root run `npm ci`, copy `.env.example` to `.env.local`, and replace both URLs with credentials for your Neon development branch. Run `npm run migrate`, then `npm run dev`. Open http://localhost:3000 and create a workspace. The API binds to loopback on port 4000. No payment account is required.

Use `npm run check`, `npm test` and `npm run build` before committing. Append new numbered SQL migrations instead of changing applied files. Keep production secrets in the runtime environment.

## Database development and diagnostics

The Drizzle table mappings live in `be/db/schema.ts`. The numbered SQL files in `be/migrations/` own the schema, triggers and constraints. For schema changes, append a migration and update the mapping together. The migration runner checks the stored digest of each applied file. The backend tests compare the Drizzle columns, types and nullability against a freshly migrated database.

Use Drizzle's query builder for normal reads and writes. Use its parameterized SQL templates for PostgreSQL-specific operations such as atomic bed selection and multi-step CTEs. Authenticated writes and activity records share a transaction.

- Run `npm run db:check` to check the API and direct migration connections in read-only transactions. The command checks migration history without printing credentials. If either reports ENOTFOUND, verify the hostname in Neon Connect for the intended branch and check DNS on the machine running the API. A lookup failure occurs before authentication or migrations.
- Open `http://127.0.0.1:4000/health/live` to check the server process. The `/health/ready` endpoint also probes the database. Keep port 3000 free for Next.js.
- Run `npm run test:postgres` with PostgreSQL tools on PATH or set PG_BIN to the PostgreSQL bin directory. This starts a temporary loopback cluster, exercises migrations, demo setup, duplicate registration, competing check-ins and backup/restore, then removes the cluster. It also writes local demo artifacts.
- With the development frontend running, use `npm run test:hydration -w fe` to check auth forms in Chrome with and without extension-style attributes.

## Demo accounts and Neon setup

Run `npm run demo` to start a disposable preview at http://127.0.0.1:4310. It uses local PGlite and resets on restart. Open `DEMO.local.md` in the repository root for the five generated email IDs and passwords. Use **Sign in** and switch accounts by signing out. The demo includes Maple Grove Hostels, one property, four rooms, one active stay, sample dues, a receipt, attendance, leave, a visit, a menu and a ticket.

On a dedicated development branch, run `npm run demo:setup` to apply all migrations and load the same demo into Neon. Existing shell variables take precedence, followed by root `.env.local` and then `be/.env`. The migration runner can derive a direct Neon URL from a pooled URL when DATABASE_URL_UNPOOLED is absent. If DNS or PostgreSQL access is blocked, run `npm run demo:export`, open the intended branch and database in Neon SQL Editor and run all of `.neon-demo/setup.sql`. Refresh the public schema. The generated SQL contains password hashes. Keep both generated files private. Reruns preserve existing accounts and do not reset passwords.

The demo super admin has a read-only organization overview, restricted to the marked demo organization. This role cannot be issued by invitation. Use `npm run test:demo` with Chrome while the local preview is running. Use `npm run migrate` alone for real environments.

## Delivery phases

1. Organization owner signup, sign-in and revocable sessions.
2. Property inventory, room capacity and occupancy.
3. Resident check-in, checkout and stay history.
4. Resident dues, manual receipts, complaints and maintenance.
5. Staff permissions, resident access, attendance, leave, visitors and mess.
6. Organization subscriptions based on room count. Pricing undecided and collection disabled. No Razorpay.
7. Reporting, audit history, account recovery, tenant isolation review, backups and deployment.

See [deployment and recovery](DEPLOYMENT.md) for SMTP, health checks, tenant access, backups and release steps.

## Structure and checks

In `be/`, routes attach middleware and map requests to controllers. Controllers validate inputs with schemas and call services. Services scope SQL to the authenticated organization. In `fe/`, pages compose feature components. Each feature owns its data access and actions. Shared server utilities live in `fe/lib/`.

Core workflows, subscription previews, owner reports, activity logs, account recovery and deployment tooling are available. Run `npm run test:browser` after a build with Chrome installed. Tests use temporary PGlite databases and do not access Neon. Stay dates use India time.

## Resident dues

Owners add charges against active stays under **Dues**. Amounts are in INR and stored as integer paise. Receipts record money already collected by cash, UPI or bank transfer. Partial payments and settlement after checkout are supported. Review the method and amount before saving because receipt editing and reversals are unavailable. Open a receipt to print it or save a PDF. Organization subscription billing remains disabled.

## Complaints and maintenance

Use **Tickets** to log a room issue or link a current resident. Urgent issues appear first. Assignment is a person or team label and does not send notifications. Every update records an author, timestamp, status and note. Reopen a resolved item by expanding the resolved list and changing its status to Open. If another update wins, refresh and review history before retrying.

## Staff and resident access

Owners can issue a one-time code under **Staff**. Share it privately with the intended person, who selects **Join with an invite code** and supplies the invited email and a new password. Invitations expire after 24 hours. Issuing another code for the same address in the organization replaces the first. Codes are displayed once. No emails are sent. Each address belongs to one account.

| Role | Access |
| --- | --- |
| Owner | All features, including property setup, invitations and account suspension |
| Warden | View inventory, manage stays, tickets, attendance, leave, visitors and meals |
| Accountant | View current residents and manage dues and receipts, including outstanding balances after checkout |
| Resident | Own active stay, dues, complaints, attendance, leave, visits and property menu |

Disabling a staff account revokes its sessions. Re-enabling requires a fresh login. Staff roles apply across all properties in their organization.


## Daily workflows

- Under **Staff**, choose Resident and select the current stay. Use one email per account. Check the email, room and bed before sharing the code. Checkout ends access. Returning residents currently need a new email for a new stay.
- **Attendance** uses India time. Staff mark or correct today's roll call and review leave. Residents request up to 90 inclusive days. Approval appears alongside attendance and does not automatically mark absence.
- In **Visitors**, residents or staff register visits. Staff approve or decline requests and record entry on the visit date. A visitor already inside can still be signed out after the host checks out.
- In **Mess**, staff publish a menu per property, date and meal. Republishing replaces the menu and retains responses. Residents opt in or skip. Staff mark each serving once on the meal date.

## Subscription preview

Only owners can edit the contact and preferred cycle. Every recorded room counts once, regardless of occupancy or bed count. Leave both optional preview rates blank while pricing is undecided. Each rate is a whole number of paise per room for the complete cycle, configured on the backend. The annual rate is independent of the monthly rate. Settings never initiate a charge or invoice.
