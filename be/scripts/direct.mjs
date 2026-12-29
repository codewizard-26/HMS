export function directUrl() {
  if (process.env.DATABASE_URL_UNPOOLED)
    return process.env.DATABASE_URL_UNPOOLED;
  if (!process.env.DATABASE_URL)
    throw Error("Set DATABASE_URL_UNPOOLED or a Neon DATABASE_URL");
  const url = new URL(process.env.DATABASE_URL);
  if (!url.hostname.endsWith(".neon.tech"))
    throw Error("Set DATABASE_URL_UNPOOLED for a non-Neon database");
  url.hostname = url.hostname.replace("-pooler.", ".");
  url.searchParams.set("sslmode", "verify-full");
  return url.href;
}
