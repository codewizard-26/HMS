import { randomUUID } from "node:crypto";
import { money, indiaDate, type Due } from "../data";
import { record } from "../actions";
export function Charge({ due, today }: { due: Due; today: string }) {
  const balance = due.amount - due.paid;
  const state = !balance
    ? "Paid"
    : due.dueOn < today
      ? "Overdue"
      : due.paid
        ? "Partial"
        : "Unpaid";
  return (
    <section className="charge">
      <div className="row">
        <h3>{due.resident}</h3>
        <span className={"tag " + state}>{state}</span>
      </div>
      <p>
        {due.property} / {due.number} / Bed {due.bed}
        {due.departed ? " · Checked out" : ""}
      </p>
      <article>
        <div>
          <b>{due.description}</b>
          <p>Due {indiaDate(due.dueOn)}</p>
        </div>
        <div className="amount">
          <b>{money(balance)} left</b>
          <p>
            {money(due.paid)} of {money(due.amount)} paid
          </p>
        </div>
      </article>
      {balance > 0 && (
        <details>
          <summary>Record payment</summary>
          <form action={record}>
            <input type="hidden" name="requestId" value={randomUUID()} />
            <input type="hidden" name="dueId" value={due.id} />
            <label>
              Amount received (₹)
              <input
                type="number"
                name="amount"
                min="0.01"
                step="0.01"
                max={balance / 100}
                required
                defaultValue={(balance / 100).toFixed(2)}
              />
            </label>
            <label>
              Method
              <select name="method">
                <option>Cash</option>
                <option>UPI</option>
                <option>Bank transfer</option>
              </select>
            </label>
            <label>
              Reference (optional)
              <input name="reference" maxLength={100} />
            </label>
            <p>
              Only record money already received. Saved receipts cannot be
              edited.
            </p>
            <button>Save receipt</button>
          </form>
        </details>
      )}
      {due.receipts.map((r) => (
        <article key={r.id}>
          <div>
            <b>
              {money(r.amount)} · {r.method}
            </b>
            <p>{indiaDate(r.recordedAt)}</p>
          </div>
          <a href={"/dues/" + r.id}>View receipt</a>
        </article>
      ))}
    </section>
  );
}
