"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { request } from "../../lib/api";
import type { View } from "./types";

async function submit(path: string, body: object, done: string, view?: View) {
  const response = await request(path, body);
  if (response.status === 401 || response.status === 403) redirect("/");
  const params = new URLSearchParams();
  if (view) params.set("view", view);
  if (response.ok) {
    revalidatePath("/");
    revalidatePath("/visitors");
    params.set("done", done);
  } else
    params.set(
      "error",
      response.status >= 500
        ? "unavailable"
        : response.status === 409
          ? "conflict"
          : "invalid",
    );
  redirect("/visitors?" + params);
}
export async function register(form: FormData) {
  await submit(
    "visitors",
    {
      guest: form.get("guest"),
      purpose: form.get("purpose"),
      expected: form.get("expected"),
    },
    "requested",
  );
}
export async function update(view: View, form: FormData) {
  const state = form.get("state");
  await submit(
    "visitors/update",
    { id: form.get("id"), from: form.get("from"), state },
    String(state),
    view,
  );
}
