import { read } from "../../lib/read";
import { Shell } from "../../features/workspace/components/Shell";
import { VisitorLog } from "../../features/visitors/components/VisitorLog";
import type { Register, VisitParams } from "../../features/visitors/types";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<VisitParams>;
}) {
  const params = await searchParams;
  const page =
    typeof params.page === "string" && /^[1-9]\d{0,5}$/.test(params.page)
      ? params.page
      : "1";
  const data = await read<Register>("visitors?page=" + page);
  return (
    <Shell path="/visitors" name={data.name} role={data.role}>
      <VisitorLog data={data} params={params} />
    </Shell>
  );
}
