import { fileURLToPath } from "node:url";

export function supabaseProject(url) {
  const direct = /^db\.([a-z0-9-]+)\.supabase\.co$/.exec(url.hostname);
  if (direct) return direct[1];
  if (url.hostname.endsWith(".pooler.supabase.com")) {
    const user = decodeURIComponent(url.username);
    if (!/^.+\.[a-z0-9]{20}$/.test(user))
      throw Error("Supabase pooler user needs a project reference");
    return user.split(".").at(-1);
  }
}

export function postgresUrl(value) {
  if (!value || !URL.canParse(value))
    throw Error("Check the PostgreSQL connection URL");
  const url = new URL(value);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    url.hash
  )
    throw Error(
      "Invalid PostgreSQL URL. Encode password characters or use the separate password setting.",
    );
  const project = supabaseProject(url);
  if (project || url.hostname.endsWith(".neon.tech")) {
    url.searchParams.set("sslmode", "verify-full");
  }
  if (project && !url.searchParams.has("sslrootcert")) {
    url.searchParams.set(
      "sslrootcert",
      fileURLToPath(import.meta.resolve("#supabase-ca")),
    );
  }
  return url;
}

export function runtimeUrl() {
  const url = postgresUrl(process.env.DATABASE_URL);
  const password = process.env.SUPABASE_DB_PASSWORD;
  if (password && supabaseProject(url))
    url.password = encodeURIComponent(password);
  if (
    supabaseProject(url) &&
    (!url.password ||
      /^\[?YOUR.PASSWORD\]?$/i.test(decodeURIComponent(url.password)))
  )
    throw Error(
      "Set the Supabase database password in DATABASE_URL or SUPABASE_DB_PASSWORD.",
    );
  return url;
}
