import { requireRole } from "../../features/auth/session";
import { Platform } from "../../features/platform/components/Platform";
import { Shell } from "../../features/workspace/components/Shell";

export default async function Page() {
  const user = await requireRole("super_admin");
  return (
    <Shell name={user.name} path="/platform" role={user.role}>
      <Platform />
    </Shell>
  );
}
