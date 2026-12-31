import { HistoryPages } from "./HistoryPages";
import { register } from "../actions";
import type { Register } from "../types";
import { VisitRow } from "./VisitRow";

export function ResidentVisits({ data }: { data: Register }) {
  return (
    <div className="columns resident-visits">
      <div>
        <section>
          <h3>My visits</h3>
          {data.active.length === 0 && (
            <p>
              No upcoming visitors. Submit a request before your guest arrives.
            </p>
          )}
          {data.active.map((v) => (
            <VisitRow key={v.id} visit={v} />
          ))}
        </section>
        <section id="history">
          <h3>Visit history</h3>
          {data.history.length === 0 && <p>No past visits.</p>}
          {data.history.map((v) => (
            <VisitRow key={v.id} visit={v} history />
          ))}
          <HistoryPages data={data} />
        </section>
      </div>
      <aside>
        <form action={register}>
          <h3>Request a visit</h3>
          <p>
            Your warden or hostel owner will review the request for your current
            stay. Choose a date outside your approved leave.
          </p>
          <label>
            Visitor name
            <input name="guest" required maxLength={80} />
          </label>
          <label>
            Purpose
            <input name="purpose" required maxLength={160} />
          </label>
          <label>
            Visit date
            <input
              type="date"
              name="expected"
              defaultValue={data.day}
              min={data.day}
              required
            />
          </label>
          <button>Request visit</button>
        </form>
      </aside>
    </div>
  );
}
