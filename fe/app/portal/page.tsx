import { requireRole } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Portal } from "../../features/portal/components/Portal";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("resident");
  return (
    <Shell path="/portal" name={user.name} role={user.role}>
      <Portal error={(await searchParams).error} role={user.role} />
    </Shell>
  );
}
