import { redirect } from "next/navigation";
export type Role =
  "owner" | "warden" | "accountant" | "resident" | "super_admin";
import { cookies } from "next/headers";
import { request, session } from "../../lib/api";
export async function currentUser() {
  if (!(await cookies()).has(session)) return null;
  const response = await request("me");
  if (response.status === 401) return null;
  if (!response.ok) throw Error("Unable to load workspace");
  return response.json() as Promise<{
    name: string;
    org: string;
    role: Role;
    email: string;
  }>;
}

export async function requireRole(...roles: Role[]) {
  const user = await currentUser();
  if (!user || !roles.includes(user.role)) redirect("/");
  return user;
}
