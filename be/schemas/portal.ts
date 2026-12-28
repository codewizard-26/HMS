import { ticket } from "./tickets.js";
export const complaint = ticket.pick({ title: true, details: true });
