"use server";
import { save } from "../../lib/save";
export async function createTicket(form: FormData) {
  await save("tickets", form, "/tickets");
}
export async function updateTicket(form: FormData) {
  await save("tickets/update", form, "/tickets");
}
