import { cookies } from "next/headers";
export const session = "hmss_session";
export async function request(path: string, body?: object) {
  const token = (await cookies()).get(session)?.value;
  const base = process.env.API_URL || "http://127.0.0.1:4000";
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
