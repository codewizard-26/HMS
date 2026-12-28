"use server";
import { save } from "../../lib/save";
export async function mark(form: FormData) {
  await save("attendance", form, "/attendance");
}
export async function requestLeave(form: FormData) {
  await save("leave", form, "/attendance");
}
export async function review(form: FormData) {
  await save("leave/review", form, "/attendance");
}
