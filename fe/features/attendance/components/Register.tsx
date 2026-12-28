import type { Role } from "../../auth/session";
import { today, indiaDate } from "../../dues/data";
import { read } from "../../../lib/read";
import { mark, requestLeave, review } from "../actions";
type Location = {
  resident: string;
  property: string;
  number: string;
  bed: number;
};
type Entry = Location & { id: string; status: string | null; onLeave: boolean };
type Leave = Location & {
  id: string;
  starts: string;
  ends: string;
  decision: string;
  reason: string;
};
type Attendance = {
  roll: Entry[];
  leave: Leave[];
  history: (Location & { day: string; status: string })[];
};
function Identity({ person }: { person: Location }) {
  return (
    <>
      <b>{person.resident}</b>
      <p>
        {person.property} / {person.number} / Bed {person.bed}
      </p>
    </>
  );
}
export async function Register({
  role,
  error,
}: {
  role: Role;
  error?: string;
}) {
  const { roll, leave, history } = await read<Attendance>("attendance");
  const resident = role === "resident";
  return (
    <>
      {error && (
        <p role="alert">
          Check that the dates are current, within 90 days of each other and do
          not overlap an existing request. Decisions can only be made once.
        </p>
      )}
      <div className="columns">
        <div>
          <section>
            <h3>Roll call · {indiaDate(today())}</h3>
            {!roll.length && <p>No active stays.</p>}
            {roll.map((person) => (
              <article key={person.id}>
                <div>
                  <Identity person={person} />
                  <b>{person.status ?? "Unmarked"}</b>
                  {person.onLeave && <p>Approved leave</p>}
                </div>
                {!resident && (
                  <form className="row" action={mark}>
                    <input type="hidden" name="stayId" value={person.id} />
                    {["Present", "Absent"].map((status) => (
                      <button
                        key={status}
                        name="status"
                        value={status}
                        disabled={status === person.status}
                      >
                        {status}
                      </button>
                    ))}
                  </form>
                )}
              </article>
            ))}
          </section>
          <section>
            <h3>Leave requests</h3>
            {!leave.length && <p>No requests yet.</p>}
            {leave.map((q) => (
              <article key={q.id}>
                <div>
                  <Identity person={q} />
                  <p>
                    {indiaDate(q.starts)} to {indiaDate(q.ends)}
                  </p>
                  <p>{q.reason}</p>
                  <b>{q.decision}</b>
                </div>
                {!resident && q.decision === "Pending" && (
                  <form action={review} className="row">
                    <input type="hidden" name="id" value={q.id} />
                    <button name="decision" value="Approved">
                      Approve
                    </button>
                    <button name="decision" value="Declined">
                      Decline
                    </button>
                  </form>
                )}
              </article>
            ))}
          </section>
        </div>
        <aside>
          {resident && (
            <form action={requestLeave}>
              <h3>Request leave</h3>
              <label>
                First day
                <input required type="date" min={today()} name="starts" />
              </label>
              <label>
                Last day
                <input required type="date" min={today()} name="ends" />
              </label>
              <label>
                Reason
                <textarea name="reason" required maxLength={400} />
              </label>
              <button>Request leave</button>
            </form>
          )}
          <section>
            <h3>Recent attendance</h3>
            {!history.length && <p>No previous marks for active stays.</p>}
            {history.map((row, i) => (
              <article key={i}>
                <div>
                  <Identity person={row} />
                  <p>
                    {indiaDate(row.day)} · {row.status}
                  </p>
                </div>
              </article>
            ))}
          </section>
        </aside>
      </div>
    </>
  );
}
