"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { request, session } from "../../lib/api";
export type CodeState = { email?: string; error?: string };
export async function submitCode(
  state: CodeState,
  data: FormData,
): Promise<CodeState> {
  const purpose = data.get("purpose") === "verify" ? "verify" : "reset";
  const email = String(data.get("email") ?? "").trim();
  const confirm = data.get("intent") === "confirm";
  const response = await request(
    confirm ? "codes/confirm" : "codes",
    confirm
      ? {
          email,
          purpose,
          code: data.get("code"),
          password: data.get("password"),
        }
      : { email, purpose },
  );
  if (!response.ok) {
    const error =
      response.status === 503
        ? "Email delivery is unavailable. Contact the administrator."
        : response.status === 429
          ? "Too many attempts. Try again later."
          : confirm
            ? "Check your code or request a new one."
            : "Check your email address.";
    return { error, email: state.email };
  }
  if (!confirm) return { email };
  (await cookies()).delete(session);
  redirect("/?done=" + purpose);
}
