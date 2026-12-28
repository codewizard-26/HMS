# Haven • Hostel management

One npm workspace with a Next.js frontend in `fe/` and a private Fastify API in `be/`. Only the API and migration runner connect to Neon PostgreSQL.

## Local setup

Use Node 22.20+ and npm. From the repository root run `npm ci`, copy `.env.example` to `.env.local`, and replace both URLs with credentials for your Neon development branch. Run `npm run migrate`, then `npm run dev`. Open http://localhost:3000 and create a workspace. The API binds to loopback on port 4000. No payment account is required.

Use `npm run check`, `npm test` and `npm run build` before committing. Append new numbered SQL migrations instead of changing applied files. Keep production secrets in the runtime environment.

## Delivery phases

1. Organization owner signup, sign-in and revocable sessions.
2. Property inventory, room capacity and occupancy.
3. Resident check-in, checkout and stay history.
4. Resident dues, manual receipts, complaints and maintenance.
5. Staff permissions, resident access, attendance, leave, visitors and mess.
6. Organization subscriptions based on room count. Pricing undecided and collection disabled. No Razorpay.
7. Reporting, audit history, account recovery, tenant isolation review, backups and deployment.

This is a development build. Before public rollout add email verification, abuse controls per client behind the proxy, recovery and operational monitoring.


## Structure and checks

In `be/`, routes attach middleware and map requests to controllers. Controllers validate inputs with schemas and call services. Services scope SQL to the authenticated organization. In `fe/`, pages compose feature components. Each feature owns its data access and actions. Shared server utilities live in `fe/lib/`.

Phases 1 through 4 and staff access in Phase 5 are implemented. Run `npm run test:browser` after a build with Chrome installed. Tests use temporary PGlite databases and do not access Neon. Stay dates use India time.


## Resident dues

Owners add charges against active stays under **Dues**. Amounts are in INR and stored as integer paise. Receipts record money already collected by cash, UPI or bank transfer. Partial payments and settlement after checkout are supported. Review the method and amount before saving because receipt editing and reversals are unavailable. Open a receipt to print it or save a PDF. Organization subscription billing remains disabled.


## Complaints and maintenance

Use **Tickets** to log a room issue or link a current resident. Urgent issues appear first. Assignment is a person or team label and does not send notifications. Every update records an author, timestamp, status and note. Reopen a resolved item by expanding the resolved list and changing its status to Open. If another update wins, refresh and review history before retrying.


## Staff access

Owners can issue a one-time code under **Staff**. Share it privately with the intended person, who selects **Join with an invite code** and supplies the invited email and a new password. Invitations expire after 24 hours. Issuing another code for the same address in the organization replaces the first. Codes are displayed once. No emails are sent. Each address belongs to one account.

| Role | Organization-wide access |
| --- | --- |
| Owner | All features, including property setup, invitations and account suspension |
| Warden | View inventory, manage stays and tickets |
| Accountant | View current residents and manage dues and receipts, including outstanding balances after checkout |

Disabling a staff account revokes its sessions. Re-enabling requires a fresh login. Roles apply across the organization. Resident access and property-specific permissions are still pending.
