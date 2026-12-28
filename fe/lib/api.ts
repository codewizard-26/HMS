import { cookies } from "next/headers";
export const session = "hmss_session";
export async function request(path: string, body?: object) {
  const token = (await cookies()).get(session)?.value;
  return fetch(
    (process.env.API_URL || "http://127.0.0.1:4000") + "/api/" + path,
    {
      method: body ? "POST" : "GET",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
}
