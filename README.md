# Haven • Hostel management

One npm workspace with a Next.js frontend in `fe/` and a private Fastify API in `be/`. The backend uses Drizzle ORM with the node-postgres driver for PostgreSQL on Supabase. Database credentials stay in the backend.

## Local setup

Use Node 22.20+ and npm. From the repository root run `npm ci`, copy `.env.example` to `.env.local`, and set the Supabase Drizzle or direct URI and database password. Use the Postgres password from Database Settings. The API uses the bundled Supabase CA to verify both pooled and direct connections. Run `npm run migrate`, then `npm run dev`. Open http://localhost:3000 and create a workspace. The API binds to loopback on port 4000. No payment account is required.

Use `npm run check` and `npm run build` before committing. Append new numbered SQL migrations instead of changing applied files. Keep production secrets in the runtime environment.

## Database development and diagnostics

The Drizzle table mappings live in `be/db/schema.ts`. The numbered SQL files in `be/migrations/` own the schema, triggers and constraints. For schema changes, append a migration and update the mapping together. The migration runner checks the stored digest of each applied file.

Use Drizzle's query builder for normal reads and writes. Use its parameterized SQL templates for PostgreSQL-specific operations such as atomic bed selection and multi-step CTEs. Authenticated writes and activity records share a transaction.

- Run `npm run db:check` to check the API and direct migration connections in read-only transactions. The command checks migration history without printing credentials. If either reports ENOTFOUND, verify the hostname in the provider dashboard for the intended project and check DNS on the machine running the API. A lookup failure occurs before authentication or migrations.
- Open `http://127.0.0.1:4000/health/live` to check the server process. The `/health/ready` endpoint also probes the database. Keep port 3000 free for Next.js.
- The backend development server and database commands read shell variables first, then root `.env.local`, then `be/.env`. Supply production API secrets through the process environment.

## Features

1. Organization owner signup, sign-in and revocable sessions.
2. Property inventory, room capacity and occupancy.
3. Resident check-in, checkout and stay history.
4. Resident dues, manual receipts, complaints and maintenance.
5. Staff permissions, resident access, attendance, leave, visitors and mess.
6. Organization subscriptions based on room count. Pricing undecided and collection disabled. No Razorpay.
7. Reporting, audit history, account recovery, tenant isolation review, backups and deployment.

See [deployment and recovery](DEPLOYMENT.md) for SMTP, health checks, tenant access, backups and release steps.

## Structure

In `be/`, routes attach middleware and map requests to controllers. Controllers validate inputs with schemas and call services. Services scope SQL to the authenticated organization. In `fe/`, pages compose feature components. Each feature owns its data access and actions. Shared server utilities live in `fe/lib/`.

Stay dates use India time.

## Resident dues

Owners add charges against active stays under **Dues**. Amounts are in INR and stored as integer paise. Receipts record money already collected by cash, UPI or bank transfer. Partial payments and settlement after checkout are supported. Review the method and amount before saving because receipt editing and reversals are unavailable. Open a receipt to print it or save a PDF. Organization subscription billing remains disabled.

## Complaints and maintenance

Use **Tickets** to log a room issue or link a current resident. Urgent issues appear first. Assignment is a person or team label and does not send notifications. Every update records an author, timestamp, status and note. Reopen a resolved item by expanding the resolved list and changing its status to Open. If another update wins, refresh and review history before retrying.

## Staff and resident access

Owners can issue a one-time code under **Staff**. Share it privately with the intended person, who selects **Join with an invite code** and supplies the invited email and a new password. Invitations expire after 24 hours. Issuing another code for the same address in the organization replaces the first. Codes are displayed once. No emails are sent. Each address belongs to one account.

| Role | Access |
| --- | --- |
| Platform super admin | Search all organizations and accounts, suspend or restore organizations, revoke sessions and manage staff and resident logins |
| Owner | Manage properties, access, reports, dues and subscriptions. Review resident requests and cover the front desk when needed |
| Warden | Manage stays, visitor approvals and the gate register, leave reviews, tickets and meals |
| Accountant | View current residents and manage dues and receipts, including outstanding balances after checkout |
| Resident | Own active stay, dues, complaints, attendance, leave, visits and property menu |

The configured platform administrator uses **Platform overview** to select an organization. Suspending an organization blocks sign-in and closes existing user sessions. Restoring it preserves individual account settings. **Manage** can sign out owners and other members. Only staff and resident accounts can be disabled or permanently deleted. Deletion requires the email and preserves stays, dues and receipts. Platform actions are logged against the affected organization.

Disabling a staff account revokes its sessions. Re-enabling requires a fresh login. Staff roles apply across all properties in their organization.


The owner overview and warden front desk link to pending visits, leave requests, unresolved tickets and the gate register. The gate count includes approved guests expected today and guests still on site. The resident portal links directly to visit, leave, meal and complaint forms.

## Daily workflows

- Under **Staff**, choose Resident and select the current stay. Use one email per account. Check the email, room and bed before sharing the code. Checkout ends access. Returning residents currently need a new email for a new stay.
- **Attendance** uses India time. Active residents are present by default. Approved leave marks them absent on every covered date, including both endpoints. Pending and declined requests leave attendance unchanged. Staff review requests of up to 90 days. The recent history uses the same rule for up to 100 entries over the preceding 30 days. Legacy manual records remain in the database.
- Only residents can **request a visit**. The API links each request to the signed-in resident’s current stay. Owners open **Visitors** on the review list. Wardens open **Visitor desk** on the gate register. Both can approve or decline pending requests and revoke approval before arrival. Approved guests appear at the gate on the visit date. Approved host leave blocks new requests, approval and arrival on the covered dates. Staff can decline a pending request, revoke approval or sign out a guest who arrived before leave was approved. Staff record arrival on that date and can still record exit after checkout. Residents see only their own visits.
- In **Mess**, staff publish a menu per property, date and meal. Republishing replaces the menu and retains responses. Residents opt in or skip. Staff mark each serving once on the meal date.

## Subscription preview

Only owners can edit the contact and preferred cycle. Every recorded room counts once, regardless of occupancy or bed count. Leave both optional preview rates blank while pricing is undecided. Each rate is a whole number of paise per room for the complete cycle, configured on the backend. The annual rate is independent of the monthly rate. Settings never initiate a charge or invoice.
