"use server";
import { save } from "../../lib/save";
export async function publish(form: FormData) {
  await save("mess", form, "/mess");
}
export async function selectMeal(form: FormData) {
  await save("mess/choice", form, "/mess");
}
export async function serve(form: FormData) {
  await save("mess/serve", form, "/mess");
}
