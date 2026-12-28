"use server";
import { save } from "../../lib/save";
export async function update(form: FormData) {
  await save("subscription", form, "/subscription");
}
