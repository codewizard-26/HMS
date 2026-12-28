import { requireRole } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { VisitorLog } from "../../features/visitors/components/VisitorLog";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("owner", "warden", "resident");
  return (
    <Shell path="/visitors" name={user.name} role={user.role}>
      <VisitorLog error={(await searchParams).error} role={user.role} />
    </Shell>
  );
}
