# Haven deployment

## Before release

Deploy from a clean checkout on a host with Node 22.20+ and npm. The web and API processes run on the same host. Keep local credentials, archives, PostgreSQL management tools and migration credentials out of the web process. Use separate database projects for staging and production.

1. Run `npm ci`, `npm run check`, `npm run build` and `npm audit --omit=dev`. Deploy the production output with its runtime dependencies, package manifests and the public certificate file `be/supabase-ca.crt`. Keep the migration files and management scripts available to the release job.
2. Set `DATABASE_URL` or supply a separate `DATABASE_URL_UNPOOLED` with migration credentials. Check the target project, branch and database. Back up existing data before running `npm run migrate`. This command checks migration hashes and serializes concurrent runs. Run pending migrations on the staging branch first. Run `npm run db:check` in the release job after migration. This checks the history and required columns using read-only connections. The API role needs SELECT on hmss_migrations for this check.
3. Provide `DATABASE_URL` and SMTP variables in `.env.example` as backend runtime secrets. Use a runtime role with only the required table and sequence permissions. Supply the certificate-verified connection string from the target branch. Use a separate database owner for migrations and archives. Leave both preview rates unset while pricing is undecided.
4. Run `npm start -w be` and `npm start -w fe` as supervised processes with `NODE_ENV=production`. The production API requires SMTP and database settings injected at runtime. It does not automatically load local env files. Use default ports 4000 and 3000 or provide matching API_PORT and frontend API_URL values. Only the web process needs API_URL. The production API binds to loopback. Restart both processes after a release.
5. Terminate HTTPS at a reverse proxy. Route the application hostname to port 3000. Keep both raw ports private. Preserve Host, overwrite forwarded headers at the trusted edge and rate-limit submissions per client there. Never cache authenticated responses. The API uses per-email, per-process limits for login and recovery. Add shared throttling before horizontal scaling.
6. Probe `http://127.0.0.1:4000/health/live` and `/health/ready` from the host. Readiness checks the database and required account columns. Alert on repeated failures, backup errors, failed email delivery and abnormal API errors. Never log submitted forms or auth headers.

Verify email delivery with a controlled mailbox before inviting users. Existing unverified accounts must verify before receiving a production session. Issue a code using **Send code** and enter it in the same form. Codes are single-use, valid for 20 minutes and rate limited. A password reset revokes existing sessions. In development without SMTP, signup and sign-in work, verification is skipped and recovery is unavailable.

## Supabase connection

Use the URI from **Connect → ORM → Drizzle** for the shared pooler or **Direct connection** for an IPv6 host. The backend derives the direct connection on port 5432 from the shared pooler username for migrations and backups. Set `DATABASE_URL` and optionally put the raw database password in `SUPABASE_DB_PASSWORD`. The latter takes precedence only for the runtime URL and for migrations that reuse it. If you configure a separate direct migration URL, include its own encoded password. Never put database secrets in frontend environment variables.

The shared pooler supports IPv4. Run migrations from a host that can reach the direct endpoint. Both URLs must refer to the same project and database. PostgreSQL error 28P01 means authentication failed. Check the role and database password before retrying.

The bundled [Supabase root certificate](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) is public. For rotation, obtain the current certificate from Supabase Database Settings and verify it before replacing the file. The migration job runs `be/scripts/supabase-access.sql` before committing Supabase schema changes. Apply the same access restrictions before serving a restored database.

## Release verification

Use a controlled staging organization to confirm that verification, sign-in, password recovery and logout work. Add a property and room, check in a resident and verify that another organization cannot view the stay. Verify staff permissions and check the owner report. Confirm that the retired /platform path returns 404. Check the health probes and logs before routing customer traffic to a new release.

## Local presentation access

When running the separate local presentation server on ports 4310 and 4311, use its own sign-in page at http://127.0.0.1:4310. To also sign in from a Next.js development server on port 3000, set `LOCAL_SHOWCASE_EMAILS` in `fe/.env.development.local` to the comma-separated presentation email addresses. Only these logins and their sessions use the loopback API on port 4311. All other sign-ins, registrations and account recovery requests use the configured primary API. Production builds ignore this setting.

## Backups and rollback

Install PostgreSQL client tools of a compatible version on the backup host. Use PG_BIN for a nonstandard installation. Set BACKUP_DIR to a private encrypted location outside the checkout. In scheduled infrastructure run `npm run backup` with the direct URL. Choose frequency, off-site replication and retention according to recovery needs. No scheduler is installed by this repository.

The custom archive contains private resident data and password hashes. The script excludes session rows, unused account codes and staff invitations. Archives are not encrypted by the script. Restrict file access, encrypt at rest, and avoid untrusted archives. Only completed files end with .dump. The archive covers the public schema, omitting cluster roles and grants.

For a restore, set RESTORE_DATABASE_URL to a separate database with an empty public schema and use `npm run restore -- /absolute/path/file.dump`. Reapply runtime grants, inspect organization and receipt counts, then verify login and balance reports in isolation. Switch traffic only after validation. Retain the previous database for rollback.

Roll back application binaries only if compatible with the migrated schema. Otherwise restore to a separate target or use a tested forward migration. Never edit existing migration files.

## Access review

The API derives organization and resident scope from the authenticated session. Authorization is enforced in the API and scoped queries. Supabase migrations also enable row-level security and revoke Data API grants on the application tables. Tenant isolation inside the backend relies on the scoped queries. A separate non-owner API role needs explicit table grants and corresponding RLS policies. The historical migration 014 remains intact for checksum compatibility. It creates no accounts. Keep SHOWCASE_ORG_ID unset on customer deployments. A dedicated presentation API can opt in to one marked organization by setting this variable to its UUID. Showcase access alone only allows the super admin to view their own organization.

## Platform administration

Run migration 015 before deploying this version of the API. Set backend-only `PLATFORM_ADMIN_ID` to the account UUID of a verified, enabled `super_admin` and restart the API. This grants management of every organization, including permission to delete staff and resident accounts. The designated login can restore its own suspended organization. An empty or invalid setting grants no global access. Sign-up and invitations cannot grant this role.

Before onboarding real customers, use a private administrator login with credentials that have never been shared. Remove presentation access, revoke existing presentation sessions and keep credential sheets out of source control.

Owner reports show current occupancy and balances alongside collections over 7, 30 or 90 India calendar days. The activity log covers successful API business mutations, session creation and revocation, password resets and verification. It excludes raw form bodies and credentials. It does not record every read, failed login, direct database edit or infrastructure event. Plan retention and separate protected log storage before production.
