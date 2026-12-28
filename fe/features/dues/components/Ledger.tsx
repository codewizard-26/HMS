import { listStays } from "../../stays/data";
import { listDues, money, today } from "../data";
import { Charge } from "./Charge";
import { ChargeForm } from "./ChargeForm";
export async function Ledger({ error }: { error?: string }) {
  const [dues, stays] = await Promise.all([listDues(), listStays()]);
  const date = today();
  const outstanding = dues.reduce((n, d) => n + d.amount - d.paid, 0);
  const paid = dues.reduce((n, d) => n + d.paid, 0);
  const overdue = dues.filter(
    (d) => d.paid < d.amount && d.dueOn < date,
  ).length;
  return (
    <>
      <dl>
        <div>
          <dt>Outstanding</dt>
          <dd>{money(outstanding)}</dd>
        </div>
        <div>
          <dt>Collected</dt>
          <dd>{money(paid)}</dd>
        </div>
        <div>
          <dt>Overdue charges</dt>
          <dd>{overdue}</dd>
        </div>
      </dl>
      {error && (
        <p role="alert">
          {error === "conflict"
            ? "Already submitted or amount exceeds the balance. Review the receipts."
            : "Unable to save. Check the amount and resident."}
        </p>
      )}
      <div className="columns">
        <div>
          {!dues.length && (
            <section>
              <h3>No charges yet</h3>
              <p>
                Add a charge to track a resident’s balance and record payments.
              </p>
            </section>
          )}
          {dues.map((d) => (
            <Charge key={d.id} due={d} today={date} />
          ))}
        </div>
        <aside>
          <ChargeForm active={stays.filter((s) => !s.departed)} />
        </aside>
      </div>
    </>
  );
}
