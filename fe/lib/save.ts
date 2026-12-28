import { request } from "./api";
import { redirect } from "next/navigation";
export async function save(path: string, form: FormData) {
  const response = await request(path, Object.fromEntries(form));
  if (response.ok || response.status === 401) redirect("/");
  redirect("/?error=" + (response.status === 409 ? "conflict" : "invalid"));
}
