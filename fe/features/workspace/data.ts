import { cookies } from "next/headers";
import { request, session } from "../../lib/api";
import type { Property, Room } from "../inventory/data";
import type { Stay } from "../stays/data";
export type Overview = {
  name: string;
  role: "owner" | "warden";
  pendingVisits: number;
  gateToday: number;
  pendingLeave: number;
  openTickets: number;
  properties: Property[];
  rooms: Room[];
  stays: Stay[];
};
type Home =
  | Overview
  | { role: "accountant" }
  | { role: "resident" }
  | { role: "super_admin" };
export async function home(): Promise<Home | null> {
  if (!(await cookies()).has(session)) return null;
  const response = await request("workspace");
  if (response.status === 401) return null;
  if (!response.ok) throw Error("Unable to load workspace");
  return response.json();
}
