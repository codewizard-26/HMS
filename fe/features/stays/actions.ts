"use server";
import { save } from "../../lib/save";
import { request } from "../../lib/api";
import { revalidatePath } from "next/cache";

export type Result = {
  error?: string;
  code?: string;
  email?: string;
  inviteId?: string;
  id?: string;
};
export async function onboard(
  _previous: Result,
  form: FormData,
): Promise<Result> {
  const arrival = form.has("roomId");
  const response = await request(
    arrival ? "check-in" : "residents/invite",
    Object.fromEntries(form),
  );
  if (!response.ok)
    return {
      error:
        response.status === 409
          ? "Check bed availability and whether this email already has an account or invitation."
          : "Unable to confirm. Refresh the resident list before trying again.",
    };
  const { code, email, inviteId, id } = await response.json();
  revalidatePath("/");
  return { code, email, inviteId, id };
}
export async function cancelInvite(data: FormData) {
  await save("residents/cancel", data);
}
export async function changeAccess(data: FormData) {
  await save("residents/access", data);
}
export async function checkOut(data: FormData) {
  await save("check-out", data);
}
