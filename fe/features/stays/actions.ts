"use server";
import { save } from "../../lib/save";
export async function checkIn(data: FormData) {
  await save("check-in", data);
}
export async function checkOut(data: FormData) {
  await save("check-out", data);
}
