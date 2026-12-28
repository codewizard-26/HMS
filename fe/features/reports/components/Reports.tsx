import { read } from "../../../lib/read";
import { money } from "../../dues/data";
import "./reports.css";
type Property = {
  name: string;
  beds: number;
  rooms: number;
  occupied: number;
  outstanding: string;
  collected: string;
  unresolved: number;
};
type Activity = {
  id: string;
  actor: string;
  role: string;
  action: string;
  occurredAt: string;
  subject: string | null;
};
type Summary = { properties: Property[]; events: Activity[]; more: boolean };
const percent = (occupied: number, beds: number) =>
  beds ? Math.round((occupied * 100) / beds) + "%" : "—";
export async function Reports({
  days,
  before,
}: {
  days: string;
  before: string | null;
}) {
  const { properties, events, more } = await read<Summary>(
    "reports?days=" + days + (before ? "&before=" + before : ""),
  );
  const total = (field: Exclude<keyof Property, "name">) =>
    properties.reduce((n, p) => n + Number(p[field]), 0);
  return (
    <div className="reports">
      <div className="row">
        <h2>Portfolio overview</h2>
        <div className="row">
          {["7", "30", "90"].map((d) => (
            <a
              key={d}
              aria-current={days === d ? "page" : undefined}
              href={"/reports?days=" + d}
            >
              {d} days
            </a>
          ))}
        </div>
      </div>
      <dl>
        <div>
          <dt>Occupancy now</dt>
          <dd>{percent(total("occupied"), total("beds"))}</dd>
        </div>
        <div>
          <dt>Collected · {days} days</dt>
          <dd>{money(total("collected"))}</dd>
        </div>
        <div>
          <dt>Outstanding now</dt>
          <dd>{money(total("outstanding"))}</dd>
        </div>
        <div>
          <dt>Unresolved tickets</dt>
          <dd>{total("unresolved")}</dd>
        </div>
      </dl>
      <section>
        <h3>By property</h3>
        <p>
          Only collections use the selected period, including today in India.
        </p>
        {!properties.length && <a href="/">Add a property</a>}
        {properties.map((p) => (
          <article key={p.name}>
            <div>
              <b>{p.name}</b>
              <p>
                {p.rooms} rooms · {p.occupied} / {p.beds} beds occupied
              </p>
              <progress
                aria-label={p.name + " occupied beds"}
                value={p.occupied}
                max={p.beds || 1}
              />
            </div>
            <div>
              <b>{money(Number(p.collected))} collected</b>
              <p>
                {money(Number(p.outstanding))} outstanding · {p.unresolved}{" "}
                unresolved tickets
              </p>
            </div>
          </article>
        ))}
      </section>
      <section>
        <h3>Activity log</h3>
        {events.map((event) => (
          <article key={event.id}>
            <div>
              <b>{event.action}</b>
              <p>
                {event.actor} · {event.role}
              </p>
              {event.subject && <p>Record {event.subject}</p>}
            </div>
            <time dateTime={event.occurredAt}>
              {new Date(event.occurredAt).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              IST
            </time>
          </article>
        ))}
        <div className="row">
          {before && <a href={"/reports?days=" + days}>Latest events</a>}
          {more && (
            <a href={"/reports?days=" + days + "&before=" + events.at(-1)?.id}>
              Older events
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
