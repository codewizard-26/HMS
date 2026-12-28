"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { request, session } from "../../lib/api";
export async function access(data: FormData) {
  const signup = data.get("mode") === "signup";
  const response = await request(
    signup ? "signup" : "login",
    Object.fromEntries(data),
  );
  if (!response.ok) {
    const error =
      response.status === 401
        ? "login"
        : response.status === 409
          ? "account"
          : response.status === 429
            ? "limit"
            : "invalid";
    redirect((signup ? "/?signup=1&" : "/?") + "error=" + error);
  }
  const { token } = await response.json();
  (await cookies()).set(session, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 604800,
  });
  redirect("/");
}
export async function logout() {
  await request("logout", {});
  (await cookies()).delete(session);
  redirect("/");
}
