import { cookies } from "next/headers";
export const session = "hmss_session";
const primaryApi = process.env.API_URL || "http://127.0.0.1:4000";

export async function emailRecoveryEnabled() {
  const response = await request("auth/options");
  return response.ok && (await response.json()).emailRecovery === true;
}

const publicRoutes = new Set([
  "login",
  "join",
  "signup",
  "codes",
  "codes/confirm",
  "auth/options",
]);

export async function request(path: string, body?: object) {
  const token = publicRoutes.has(path)
    ? undefined
    : (await cookies()).get(session)?.value;
  try {
    return await fetch(primaryApi + "/api/" + path, {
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
