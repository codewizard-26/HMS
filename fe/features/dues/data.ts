import { request } from "../../lib/api";
export type Receipt = {
  id: string;
  amount: number;
  method: string;
  reference: string;
  recordedAt: string;
};
export type Due = {
  id: string;
  resident: string;
  bed: number;
  property: string;
  number: string;
  departed: string | null;
  description: string;
  amount: number;
  paid: number;
  dueOn: string;
  receipts: Receipt[];
};
export async function listDues(): Promise<Due[]> {
  const response = await request("dues");
  if (!response.ok) throw Error("Could not load dues");
  return response.json();
}
const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
export const money = (paise: number) => currency.format(paise / 100);
export const indiaDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  });
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
