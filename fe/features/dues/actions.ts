"use server";
import { save } from "../../lib/save";
export async function charge(form: FormData) {
  await save("dues", form, "/dues");
}
export async function record(form: FormData) {
  await save("receipts", form, "/dues");
}
