import { emailRecoveryEnabled } from "../../lib/api";
import { AccountForm } from "../../features/auth/components/AccountForm";
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ purpose?: string }>;
}) {
  const purpose =
    (await searchParams).purpose === "verify" ? "verify" : "reset";
  if (!(await emailRecoveryEnabled())) {
    return (
      <main className="account">
        <section>
          <h1>Email service unavailable</h1>
          <p>Contact your administrator for help with your account.</p>
          <a href="/">Back to sign in</a>
        </section>
      </main>
    );
  }
  return (
    <main className="account">
      <AccountForm purpose={purpose} />
    </main>
  );
}
