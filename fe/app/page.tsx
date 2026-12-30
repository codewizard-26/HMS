import { redirect } from "next/navigation";
import { Access } from "../features/auth/components/Access";
import { Workspace } from "../features/workspace/components/Workspace";
import { home } from "../features/workspace/data";
export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const signup = params.signup === "1";
  const user = await home();
  if (user?.role === "super_admin") redirect("/platform");
  if (user?.role === "resident") redirect("/portal");
  if (user?.role === "accountant") redirect("/dues");
  return user ? (
    <Workspace data={user} error={params.error} />
  ) : (
    <Access
      done={params.done}
      join={params.join === "1" && !signup}
      signup={signup}
      error={params.error}
    />
  );
}
