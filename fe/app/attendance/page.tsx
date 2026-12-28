import { requireRole } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Register } from "../../features/attendance/components/Register";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("owner", "warden", "resident");
  return (
    <Shell path="/attendance" name={user.name} role={user.role}>
      <Register error={(await searchParams).error} role={user.role} />
    </Shell>
  );
}
