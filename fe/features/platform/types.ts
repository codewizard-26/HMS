import type { Role } from "../auth/session";
export type Member = {
  id: string;
  email: string;
  role: Role;
  enabled: boolean;
  departed: boolean;
};
export type Organization = {
  id: string;
  name: string;
  suspended: boolean;
  pendingOwner: string | null;
  cycle: string | null;
  members: number;
  properties: number;
  rooms: number;
  beds: number;
  occupied: number;
};
export type Dashboard = {
  email: string;
  platform: boolean;
  organizations: Organization[];
  selected: string;
  members: Member[];
  total: number;
  page: number;
  pageSize: number;
};
export type Change = { org: string } & (
  | { action: "suspend" | "restore" }
  | { action: "enable" | "disable" | "revoke"; id: string }
  | { action: "delete"; id: string; email: string }
);
