import { NavigationLink as Link } from "../../loading/NavigationLink";
import { read } from "../../../lib/read";
import { report } from "../actions";
import type { Role } from "../../auth/session";
import type { Stay } from "../../stays/data";
import { money, indiaDate, type Due } from "../../dues/data";
type Profile = {
  stay: Pick<Stay, "resident" | "property" | "bed" | "number" | "arrived">;
  dues: Due[];
  tickets: { id: string; title: string; status: string }[];
};
export async function Portal({ error }: { role: Role; error?: string }) {
  const { stay, dues, tickets } = await read<Profile>("portal");
  return (
    <>
      <dl>
        <div>
          <dt>
            {stay.resident} · {stay.property}
          </dt>
          <dd>
            Room {stay.number} · Bed {stay.bed}
          </dd>
        </div>
        <div>
          <dt>Outstanding</dt>
          <dd>{money(dues.reduce((n, d) => n + d.amount - d.paid, 0))}</dd>
        </div>
      </dl>
      <div className="work-queue">
        <Link href="/visitors">Request a visit</Link>
        <Link href="/attendance#request-leave">Request leave</Link>
        <Link href="/mess">Choose meals</Link>
        <Link href="#complaint">Report an issue</Link>
      </div>
      {error && (
        <p role="alert">
          Unable to submit. Check your complaint and try again.
        </p>
      )}
      <div className="columns">
        <div>
          <section>
            <h3>My dues</h3>
            {!dues.length && <p>No charges yet.</p>}
            {dues.map((d) => (
              <article key={d.id}>
                <div>
                  <b>{d.description}</b>
                  <p>
                    Due {indiaDate(d.dueOn)} · {money(d.paid)} of{" "}
                    {money(d.amount)} paid
                  </p>
                  {d.receipts.map((r) => (
                    <p key={r.id}>
                      {indiaDate(r.recordedAt)} · {r.method} · {money(r.amount)}
                    </p>
                  ))}
                </div>
                <b>{money(d.amount - d.paid)} left</b>
              </article>
            ))}
          </section>
          <section>
            <h3>My complaints</h3>
            {!tickets.length && <p>No complaints filed.</p>}
            {tickets.map((t) => (
              <article key={t.id}>
                <b>{t.title}</b>
                <span className="tag">{t.status}</span>
              </article>
            ))}
          </section>
        </div>
        <aside>
          <form id="complaint" action={report}>
            <h3>Report an issue</h3>
            <label>
              Issue
              <input name="title" required maxLength={120} />
            </label>
            <label>
              Details
              <textarea name="details" rows={4} maxLength={1500} />
            </label>
            <button>Submit complaint</button>
          </form>
        </aside>
      </div>
    </>
  );
}
