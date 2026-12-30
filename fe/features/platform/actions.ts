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
