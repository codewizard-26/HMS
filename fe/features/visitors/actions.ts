"use server";
import { save } from "../../lib/save";
export async function register(form: FormData) {
  await save("visitors", form, "/visitors");
}
export async function update(form: FormData) {
  await save("visitors/update", form, "/visitors");
}
