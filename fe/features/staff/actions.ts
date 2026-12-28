"use server";
import { revalidatePath } from "next/cache";
import { request } from "../../lib/api";
import { save } from "../../lib/save";
export async function invite(
  _state: { code?: string; error?: string },
  form: FormData,
) {
  const response = await request("staff/invite", Object.fromEntries(form));
  if (!response.ok)
    return {
      error:
        "Cannot invite this address. Check the email and whether the account already exists.",
    };
  const { code } = await response.json();
  revalidatePath("/staff");
  return { code: code as string };
}
export async function cancel(form: FormData) {
  await save("staff/cancel", form, "/staff");
}
export async function setAccess(form: FormData) {
  await save("staff/access", form, "/staff");
}
