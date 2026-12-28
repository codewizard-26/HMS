"use server";
import { save } from "../../lib/save";
export async function report(data: FormData) {
  await save("portal/complaints", data, "/portal");
}
