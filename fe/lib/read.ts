import { request } from "./api";
import { redirect } from "next/navigation";
export async function read<T>(path: string): Promise<T> {
  const response = await request(path);
  if ([401, 403].includes(response.status)) redirect("/");
  if (!response.ok) throw Error("Could not load " + path);
  return response.json();
}
