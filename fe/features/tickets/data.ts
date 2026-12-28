import { request } from "../../lib/api";
type Update = {
  version: number;
  status: "Open" | "In progress" | "Resolved";
  assignee: string;
  note: string;
  author: string;
  recordedAt: string;
};
export type Ticket = {
  id: string;
  title: string;
  details: string;
  kind: string;
  priority: string;
  createdAt: string;
  version: number;
  property: string;
  number: string;
  resident: string | null;
  updates: Update[];
};
export async function listTickets(): Promise<Ticket[]> {
  const response = await request("tickets");
  if (!response.ok) throw Error("Unable to load tickets");
  return response.json();
}
