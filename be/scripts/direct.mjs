import { postgresUrl, runtimeUrl, supabaseProject } from "../lib/postgres.mjs";

export function directUrl() {
  const runtime = process.env.DATABASE_URL ? runtimeUrl() : undefined;
  const explicit = process.env.DATABASE_URL_UNPOOLED;
  const target = explicit ? postgresUrl(explicit) : runtime && new URL(runtime);
  if (!target) throw Error("Set DATABASE_URL or DATABASE_URL_UNPOOLED");
  // The shared Supavisor username is role.project-ref. The direct host uses just the role.
  if (!explicit && target.hostname.endsWith(".pooler.supabase.com")) {
    const project = supabaseProject(target);
    const role = decodeURIComponent(target.username).slice(
      0,
      -(project.length + 1),
    );
    target.hostname = "db." + project + ".supabase.co";
    target.username = encodeURIComponent(role);
    target.port = "5432";
    target.searchParams.delete("pgbouncer");
  }
  if (!explicit && target.hostname.endsWith(".neon.tech")) {
    target.hostname = target.hostname.replace("-pooler.", ".");
  }
  if (
    target.hostname.includes("-pooler.") ||
    target.hostname.endsWith(".pooler.supabase.com") ||
    (supabaseProject(target) && target.port === "6543")
  )
    throw Error("Use a direct database URL for migrations and backups");
  if (runtime) {
    const project = supabaseProject(runtime);
    const targetProject = supabaseProject(target);
    const sameHost =
      runtime.hostname.replace("-pooler.", ".") === target.hostname;
    if (
      (project || targetProject ? project !== targetProject : !sameHost) ||
      runtime.pathname !== target.pathname
    )
      throw Error(
        "API and migration URLs must target the same database and project",
      );
  }
  return target.href;
}
