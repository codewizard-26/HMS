import { cookies } from "next/headers";
export const session = "hmss_session";
const primaryApi = process.env.API_URL || "http://127.0.0.1:4000";
const showcaseApi = "http://127.0.0.1:4311";
const showcasePrefix = "showcase.";
const showcaseEmails = new Set(
  process.env.NODE_ENV === "development"
    ? process.env.LOCAL_SHOWCASE_EMAILS?.split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [],
);

// Choose a backend before sending credentials. Never retry a failed login on a second API.
export async function requestAccess(
  path: "login" | "join" | "signup",
  body: Record<string, FormDataEntryValue>,
) {
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const showcase = path === "login" && showcaseEmails.has(email);
  const response = await send(showcase ? showcaseApi : primaryApi, path, body);
  return { response, showcase, prefix: showcase ? showcasePrefix : "" };
}

export async function request(path: string, body?: object) {
  if (path === "codes" || path === "codes/confirm")
    return send(primaryApi, path, body);
  const token = (await cookies()).get(session)?.value;
  if (token?.startsWith(showcasePrefix)) {
    if (!showcaseEmails.size)
      return Response.json({ error: "session" }, { status: 401 });
    return send(showcaseApi, path, body, token.slice(showcasePrefix.length));
  }
  return send(primaryApi, path, body, token);
}

async function send(base: string, path: string, body?: object, token?: string) {
  try {
    return await fetch(base + "/api/" + path, {
      method: body ? "POST" : "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(18000),
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (cause) {
    if (!(cause instanceof TypeError) && !(cause instanceof DOMException))
      throw cause;
    console.error("API unavailable", path, cause.name);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
