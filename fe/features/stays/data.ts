import { request } from "../../lib/api";
export type Stay = {
  id: string;
  roomId: string;
  resident: string;
  bed: number;
  property: string;
  number: string;
  arrived: string;
  departed: string | null;
};
export async function listStays(): Promise<Stay[]> {
  const response = await request("stays");
  if (!response.ok) throw Error("Could not load stays");
  return response.json();
}
