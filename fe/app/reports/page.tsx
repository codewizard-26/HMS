import { requireRole } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Reports } from "../../features/reports/components/Reports";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; before?: string }>;
}) {
  const user = await requireRole("owner");
  const params = await searchParams;
  const days = ["7", "30", "90"].includes(params.days ?? "")
    ? params.days!
    : "30";
  const before =
    typeof params.before === "string" && /^[1-9]\d{0,17}$/.test(params.before)
      ? params.before
      : null;
  return (
    <Shell path="/reports" name={user.name} role={user.role}>
      <Reports days={days} before={before} />
    </Shell>
  );
}
