import { requireRole } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Platform } from "../../features/platform/components/Platform";
export default async function Page() {
  const user = await requireRole("super_admin");
  return (
    <Shell name="Super admin · Demo" path="/platform" role={user.role}>
      <Platform />
    </Shell>
  );
}
