import { redirect } from "next/navigation";
import { currentUser } from "../../features/auth/session";
import { Shell } from "../../features/workspace/components/Shell";
import { Ledger } from "../../features/dues/components/Ledger";
export default async function Dues({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const owner = await currentUser();
  if (!owner) redirect("/");
  return (
    <Shell path="/dues" name={owner.name}>
      <Ledger error={(await searchParams).error} />
    </Shell>
  );
}
