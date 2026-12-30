import { read } from "../../lib/read";
import { Platform } from "../../features/platform/components/Platform";
import type { Dashboard } from "../../features/platform/types";

type Search = { org?: string; q?: string; page?: string };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { org, q, page } = await searchParams;
  const params = new URLSearchParams();
  if (
    typeof org === "string" &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(org)
  )
    params.set("org", org);
  if (typeof page === "string" && /^[1-9]\d{0,5}$/.test(page))
    params.set("page", page);
  const search = typeof q === "string" ? q.trim().slice(0, 254) : "";
  if (search) params.set("q", search);
  const data = await read<Dashboard>("platform?" + params);
  return <Platform data={data} search={search} />;
}
