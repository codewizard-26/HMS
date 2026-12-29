// Drizzle wraps driver errors. Never log the SQL, parameters or connection URL.
export function databaseCode(error: unknown) {
  let current = error;
  for (
    let depth = 0;
    depth < 5 && typeof current === "object" && current !== null;
    depth++
  ) {
    if ("code" in current && typeof current.code === "string")
      return current.code;
    current = "cause" in current ? current.cause : null;
  }
}
export function databaseFailure(error: unknown) {
  const code = databaseCode(error);
  if (!code) return;
  if (code === "23505") return { status: 409, error: "duplicate" };
  if (code === "23503") return { status: 409, error: "conflict" };
  if (
    [
      "ENOTFOUND",
      "EAI_AGAIN",
      "ETIMEDOUT",
      "ECONNREFUSED",
      "ECONNRESET",
      "57P01",
      "57P03",
      "53300",
      "57014",
      "28P01",
      "3D000",
      "42P01",
      "42703",
    ].includes(code) ||
    code.startsWith("08")
  )
    return { status: 503, error: "unavailable" };
}
