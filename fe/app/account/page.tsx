import { AccountForm } from "../../features/auth/components/AccountForm";
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ purpose?: string }>;
}) {
  const purpose =
    (await searchParams).purpose === "verify" ? "verify" : "reset";
  return (
    <main className="account">
      <AccountForm purpose={purpose} />
    </main>
  );
}
