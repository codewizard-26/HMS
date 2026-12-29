import { redirect } from "next/navigation";
import { currentUser } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Queue } from "../../features/tickets/components/Queue";
export default async function Tickets({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await currentUser();
  if (
    !user ||
    user.role === "super_admin" ||
    user.role === "resident" ||
    user.role === "accountant"
  )
    redirect("/");
  return (
    <Shell role={user.role} path="/tickets" name={user.name}>
      <Queue error={(await searchParams).error} />
    </Shell>
  );
}
