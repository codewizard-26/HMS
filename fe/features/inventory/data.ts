import { request } from "../../lib/api";
export type Property = { id: string; name: string };
export type Room = {
  id: string;
  number: string;
  capacity: number;
  occupied: number;
  property: string;
};
export async function inventory() {
  const response = await request("inventory");
  if (!response.ok) throw Error("Cannot load inventory");
  return response.json() as Promise<{ properties: Property[]; rooms: Room[] }>;
}
