"use server";
import { request } from "../../lib/api";
import { revalidatePath } from "next/cache";
import type { Change } from "./types";

export async function manage(change: Change) {
  const response = await request("platform/manage", change);
  if (response.status === 409)
    return "This account or organization has changed. Refresh the page and try again.";
  if (response.status === 401 || response.status === 403)
    return "Your session lacks platform access. Sign in again.";
  if (!response.ok)
    return "Could not confirm this change. Check the current status before retrying.";
  revalidatePath("/platform");
  return null;
}

export async function provisionOwner(
  input: { name: string; email: string } | { org: string; email: string },
): Promise<{ error: string } | { org: string; code: string; email: string }> {
  const response = await request("platform/organizations", input);
  if (response.status === 409)
    return {
      error:
        "This email is already in use or the invitation has changed. Check the directory and try again.",
    };
  if (response.status === 400)
    return { error: "Check the organization name and email address." };
  if (!response.ok)
    return {
      error:
        "Unable to confirm the invitation. Refresh the directory before retrying.",
    };
  const result = await response.json();
  revalidatePath("/platform");
  return result;
}
