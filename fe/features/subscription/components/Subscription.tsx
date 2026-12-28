import { read } from "../../../lib/read";
import { money } from "../../dues/data";
import { update } from "../actions";
type Summary = {
  cycle: string;
  contact: string;
  properties: { name: string; rooms: number }[];
  rooms: number;
  rate: number | null;
  estimate: number | null;
};
export async function Subscription({ error }: { error?: string }) {
  const info = await read<Summary>("subscription");
  return (
    <>
      <dl>
        <div>
          <dt>Rooms</dt>
          <dd>{info.rooms}</dd>
        </div>
        <div>
          <dt>Preferred cycle</dt>
          <dd>{info.cycle}</dd>
        </div>
        <div>
          <dt>Payment collection</dt>
          <dd>Disabled</dd>
        </div>
      </dl>
      {error && <p role="alert">Check the email address and cycle.</p>}
      <div className="columns">
        <div>
          <section>
            <h3>Room count</h3>
            <p>
              Each room counts once, including vacant rooms. Beds and residents
              do not change the count.
            </p>
            {info.properties.map((p) => (
              <article key={p.name}>
                <b>{p.name}</b>
                <span>{p.rooms} rooms</span>
              </article>
            ))}
            {!info.properties.length && (
              <a href="/">Set up your first property</a>
            )}
          </section>
          <section>
            <h3>{info.cycle} estimate</h3>
            {info.estimate === null || info.rate === null ? (
              <p>Pricing has not been set for this cycle.</p>
            ) : (
              <article>
                <p>
                  {info.rooms} rooms × {money(info.rate)}
                </p>
                <b>{money(info.estimate)}</b>
              </article>
            )}
            <p>No invoices or payment requests will be sent.</p>
          </section>
        </div>
        <aside>
          <form action={update}>
            <h3>Preferences</h3>
            <label>
              Billing contact
              <input
                name="contact"
                required
                type="email"
                defaultValue={info.contact}
              />
            </label>
            <label>
              Cycle
              <select name="cycle" defaultValue={info.cycle}>
                <option>Monthly</option>
                <option>Annual</option>
              </select>
            </label>
            <button>Save preferences</button>
          </form>
        </aside>
      </div>
    </>
  );
}
