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

This is an owner-only development build. Before public rollout add email verification, abuse controls per client behind the proxy, recovery and operational monitoring.
