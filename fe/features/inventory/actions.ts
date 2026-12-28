"use server";
import { save } from "../../lib/save";
export async function addProperty(form: FormData) {
  await save("properties", form);
}
export async function addRoom(form: FormData) {
  await save("rooms", form);
}
