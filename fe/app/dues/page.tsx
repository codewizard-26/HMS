import { redirect } from "next/navigation";
import { currentUser } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Ledger } from "../../features/dues/components/Ledger";
export default async function Dues({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await currentUser();
  if (
    !user ||
    user.role === "super_admin" ||
    user.role === "resident" ||
    user.role === "warden"
  )
    redirect("/");
  return (
    <Shell role={user.role} path="/dues" name={user.name}>
      <Ledger error={(await searchParams).error} />
    </Shell>
  );
}
