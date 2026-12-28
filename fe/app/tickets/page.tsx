import { redirect } from "next/navigation";
import { currentUser } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Queue } from "../../features/tickets/components/Queue";
export default async function Tickets({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const owner = await currentUser();
  if (!owner) redirect("/");
  return (
    <Shell path="/tickets" name={owner.name}>
      <Queue error={(await searchParams).error} />
    </Shell>
  );
}
