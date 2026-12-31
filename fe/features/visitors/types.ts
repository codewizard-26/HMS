export type Visit = {
  id: string;
  guest: string;
  expected: string;
  resident: string;
  property: string;
  number: string;
  state: "Pending" | "Approved" | "Declined" | "Inside" | "Left";
  purpose: string;
  enteredAt: string | null;
  exitedAt: string | null;
  onLeave: boolean;
};
export type Register = {
  role: "owner" | "warden" | "resident";
  name: string;
  day: string;
  active: Visit[];
  history: Visit[];
  page: number;
  pages: number;
};
export type VisitParams = {
  view?: string;
  page?: string;
  error?: string;
  done?: string;
};
export type View = "review" | "gate" | "upcoming" | "history";
