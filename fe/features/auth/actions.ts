"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { request, requestAccess, session } from "../../lib/api";
export async function access(data: FormData) {
  const join = data.get("mode") === "join";
  const signup = data.get("mode") === "signup";
  const { response, showcase, prefix } = await requestAccess(
    join ? "join" : signup ? "signup" : "login",
    Object.fromEntries(data),
  );
  if (!response.ok) {
    if (showcase && response.status >= 500) redirect("/?error=showcase");
    if (response.status >= 500)
      redirect(
        (join ? "/?join=1&" : signup ? "/?signup=1&" : "/?") +
          "error=unavailable",
      );
    const error =
      response.status === 401
        ? "login"
        : response.status === 409
          ? "account"
          : response.status === 429
            ? "limit"
            : "invalid";
    redirect(
      (join ? "/?join=1&" : signup ? "/?signup=1&" : "/?") + "error=" + error,
    );
  }
  const { token, verificationRequired, role } = await response.json();
  if (verificationRequired) redirect("/account?purpose=verify");
  (await cookies()).set(session, prefix + token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 604800,
  });
  if (role === "super_admin") redirect("/platform");
  if (role === "resident") redirect("/portal");
  if (role === "accountant") redirect("/dues");
  redirect("/");
}
export async function logout() {
  await request("logout", {});
  (await cookies()).delete(session);
  redirect("/");
}
