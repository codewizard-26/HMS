# Deploying Haven

[Project overview](README.md) · [Configuration](README.md#configuration) · [Backups and rollback](#backups-and-rollback)

## Render API with a separate Next.js host

Use a Render Node web service with root directory `be`. Set the build command to `npm install --include=dev && npm run build`, the start command to `npm start` and the health check path to `/health/live`. Set `DATABASE_URL` and the designated `PLATFORM_ADMIN_ID` in the service environment.

Render supplies [the HTTP port](https://render.com/docs/web-services#port-binding). When `PORT` is set, Fastify binds to `0.0.0.0` on that port. Check `/health/ready` on the Render HTTPS URL to verify database access after migration. Set the Next.js server's `API_URL` to that HTTPS origin without a trailing slash or `/api`, then redeploy the frontend.

## Single-host alternative

Leave `PORT` unset for the API. A reverse proxy serves Next.js over HTTPS. Next.js reaches Fastify on loopback. Fastify connects to PostgreSQL and optionally an SMTP server.

```text
Browser ── HTTPS ── Reverse proxy ── Next.js :3000 ── Fastify 127.0.0.1:4000
                                                            ├── PostgreSQL
                                                            └── SMTP (optional)
```

The startup commands and local probe URLs below assume the single-host setup.

## 1. Prepare the release

Use a clean checkout of the intended commit, Node.js 22.20 or later and npm. Keep development credentials, database dumps and presentation files out of the release package.

```sh
npm ci
npm run check
npm run build
npm audit --omit=dev
```

The build produces `be/dist/server.js` and `fe/.next`. Preserve the workspace layout, production dependencies, package manifests, Next.js configuration and `be/supabase-ca.crt`. The release job also needs the SQL migrations and database scripts. Build and verify the same revision that will receive production traffic.

## 2. Configure each process

Use the [environment variable reference](README.md#configuration). Inject production values through the deployment environment. The production API does not load development env files.

| Process | Settings |
| --- | --- |
| Fastify API | `DATABASE_URL` with password and `PLATFORM_ADMIN_ID` for platform management. The start script sets `NODE_ENV=production`. |
| Next.js | `NODE_ENV=production` and `API_URL=http://127.0.0.1:4000` unless the API port changes |
| Release job | Runtime database URI for verification and a direct migration URI when using a separate database owner |
| Backup job | Direct connection credentials, PostgreSQL client tools and a private `BACKUP_DIR` |

Use separate staging and production databases. Limit the runtime role to the required tables and sequences. A non-owner role also needs compatible row-level security policies. The role used for `db:check` needs read access to `hmss_migrations`.

### Supabase connection

- Set `DATABASE_URL` to the shared pooler URI or the direct PostgreSQL URI. The application uses Drizzle and node-postgres. A Supabase API key cannot substitute for a database password.
- For a shared pooler, the tools derive the direct host and port 5432 from the project reference in the username. The release and backup hosts must be able to reach that endpoint, even when the runtime pooler works over IPv4.
- Set `DATABASE_URL_UNPOOLED` when a dedicated migration owner is needed. Include its own encoded password. Both URLs must resolve to the same project and database.
- The backend verifies Supabase connections using the bundled public root certificate. For rotation, obtain the replacement from Supabase Database Settings and verify it before updating `be/supabase-ca.crt`.

### Platform administration

`PLATFORM_ADMIN_ID` selects one verified, enabled `super_admin` account by UUID. It grants access across organizations, including account deletion and organization suspension. Owner and staff invitations cannot create this role. An unset or invalid ID grants no platform-wide access.

Use a private administrator account before onboarding customers. Rotate any shared credentials and revoke previous sessions. Accounts use the same API regardless of email address.

### Email and billing

Password sign-in, owner onboarding and one-time invitations work without SMTP. Without mail, new accounts have no proof of mailbox ownership and password recovery is unavailable. Use deliverable addresses and enable verification before inviting customers.

To enable verification and recovery, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `SMTP_FROM`. The sender must be an email address. Verify delivery with a controlled mailbox before inviting users.

Leave both preview rates unset until pricing is approved. Setting a rate changes estimates only.

## 3. Back up and migrate

Confirm the database project, branch and database name. Back up existing data and rehearse the upgrade in staging first. Run migrations once from the release job before switching application traffic.

```sh
npm run migrate
npm run db:check
```

The migration runner serializes concurrent runs, checks file digests and applies pending SQL in one transaction. For Supabase it runs [the access script](be/scripts/supabase-access.sql) before commit to enable row-level security and revoke direct Data API grants on application tables.

The read-only check compares migration history and probes the required account and organization columns through the configured connections. Resolve drift or connection failures before rollout. Never edit applied migration files.

## 4. Start the services

Run the commands below as separate supervised processes from the repository root. Start the API first.

```sh
npm start -w be
```

```sh
npm start -w fe -- --hostname 127.0.0.1 --port 3000
```

Terminate HTTPS at the reverse proxy. Forward the application hostname to the web process, preserve the host header and overwrite forwarded headers at the trusted edge. Keep raw application ports private and disable caching of authenticated responses. Apply per-client limits at the edge. The API's login and recovery limits are per process.

## 5. Verify the release

Run these probes from the application host.

| Probe | Expected result |
| --- | --- |
| `GET http://127.0.0.1:4000/health/live` | HTTP 200 when Fastify is responding |
| `GET http://127.0.0.1:4000/health/ready` | HTTP 200 when the database and required columns are accessible. HTTP 503 indicates a failed probe. |
| `GET https://<application-host>/` | The sign-in page loads for a signed-out browser |

Use a controlled staging organization for the following checks.

- [ ] As the designated admin, create an organization, then redeem the invitation as its owner and sign in. Without SMTP, confirm the recovery link is hidden. With SMTP, verify the email address and confirm password reset revokes existing sessions. Codes expire after 20 minutes and are single-use.
- [ ] Create a property, room and stay. Verify that an owner from another organization cannot see the stay.
- [ ] Invite staff and a resident. Submit a visit as the resident, approve it as the owner, then record arrival and exit as the warden.
- [ ] Approve leave and confirm attendance and visitor restrictions on the covered dates.
- [ ] Record a charge and a partial receipt. Check the remaining balance and the owner report.
- [ ] If platform administration is enabled, verify the designated login can manage organizations at `/platform`. Confirm an ordinary owner cannot access that dashboard.
- [ ] Review service logs, sign out and verify protected pages require authentication again.

Monitor readiness failures, application errors, email delivery and backup completion. Keep credentials, session headers and submitted forms out of logs. Owner activity reports cover successful business changes and session events. They do not capture every read, failed sign-in or direct database edit.

## Backups and rollback

Install compatible `pg_dump` and `pg_restore` tools. Set `PG_BIN` if the executables are outside the system path. Set `BACKUP_DIR` to a private, encrypted location outside the checkout and schedule backups through your infrastructure.

```sh
npm run backup
```

A completed archive ends in `.dump`. A `.partial` file is incomplete. The archive contains the public schema, resident data and password hashes. It excludes session, account-code and staff-invitation rows, and omits cluster roles and grants. The script does not encrypt the archive.

For recovery, set `RESTORE_DATABASE_URL` to a separate direct connection with an empty public schema. Use a trusted archive and an absolute path.

```sh
npm run restore -- /absolute/path/haven-backup.dump
```

Reapply access restrictions and runtime grants on the restored target. Point the verification job at that target, run `npm run db:check`, compare organization and receipt totals and verify sign-in and balances before switching traffic.

For an application rollback, redeploy the previous revision only if it supports the current schema. Otherwise use a tested forward migration or recover to a separate target. Retain the previous database until recovery is verified.
