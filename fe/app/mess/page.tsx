import { requireRole } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Meals } from "../../features/mess/components/Meals";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("owner", "warden", "resident");
  return (
    <Shell path="/mess" name={user.name} role={user.role}>
      <Meals error={(await searchParams).error} role={user.role} />
    </Shell>
  );
}
