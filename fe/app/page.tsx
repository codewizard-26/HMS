import { Access } from "../features/auth/components/Access";
import { Workspace } from "../features/workspace/components/Workspace";
import { currentUser } from "../features/auth/session";
export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const signup = params.signup === "1";
  const user = await currentUser();
  return user ? (
    <Workspace error={params.error} name={user.name} />
  ) : (
    <Access signup={signup} error={params.error} />
  );
}
