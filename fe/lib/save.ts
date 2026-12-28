import { request } from "./api";
import { redirect } from "next/navigation";
export async function save(path: string, form: FormData, returnTo = "/") {
  const response = await request(path, Object.fromEntries(form));
  if (response.status === 401) redirect("/");
  if (response.ok) redirect(returnTo);
  redirect(
    returnTo + "?error=" + (response.status === 409 ? "conflict" : "invalid"),
  );
}
