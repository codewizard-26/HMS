import { notFound, redirect } from "next/navigation";
import { currentUser } from "../../../features/auth/session";
import { listDues, indiaDate, money } from "../../../features/dues/data";
import { PrintButton } from "../../../features/dues/components/PrintButton";
import "../../../features/workspace/workspace.css";
export default async function Receipt({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await currentUser();
  if (
    !user ||
    user.role === "super_admin" ||
    user.role === "resident" ||
    user.role === "warden"
  )
    redirect("/");
  const { id } = await params;
  const due = (await listDues()).find((d) =>
    d.receipts.some((r) => r.id === id),
  );
  const receipt = due?.receipts.find((r) => r.id === id);
  if (!due || !receipt) notFound();
  return (
    <main className="workspace receipt">
      <header>
        <a href="/dues">Back to dues</a>
        <PrintButton />
      </header>
      <section>
        <p>{user.name}</p>
        <h1>Payment receipt</h1>
        <p>Receipt ID {id}</p>
        <p>{indiaDate(receipt.recordedAt)}</p>
        <article>
          <div>
            Received from<b>{due.resident}</b>
            <p>
              {due.property} / {due.number} / Bed {due.bed}
            </p>
          </div>
        </article>
        <article>
          <div>
            {due.description}
            <p>
              {receipt.method} {receipt.reference}
            </p>
          </div>
          <b>{money(receipt.amount)}</b>
        </article>
      </section>
    </main>
  );
}
