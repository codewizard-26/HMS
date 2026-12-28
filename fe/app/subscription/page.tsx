import { requireRole } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Subscription } from "../../features/subscription/components/Subscription";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("owner");
  return (
    <Shell path="/subscription" name={user.name} role={user.role}>
      <Subscription error={(await searchParams).error} />
    </Shell>
  );
}
