import { redirect } from "next/navigation";
import { currentUser } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Roster } from "../../features/staff/components/Roster";
export default async function Staff({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await currentUser();
  if (!user || user.role !== "owner") redirect("/");
  return (
    <Shell path="/staff" name={user.name} role={user.role}>
      {(await searchParams).error && (
        <p role="alert">
          Unable to update access. Review the current staff list.
        </p>
      )}
      <Roster />
    </Shell>
  );
}
