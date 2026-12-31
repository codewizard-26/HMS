import type { Role } from "../../auth/session";
import { indiaDate } from "../../dues/data";
import { requestLeave, review } from "../actions";
type Location = {
  resident: string;
  property: string;
  number: string;
  bed: number;
};
type Entry = Location & { id: string; status: "Present" | "Absent" };
type Leave = Location & {
  id: string;
  starts: string;
  ends: string;
  decision: string;
  reason: string;
};
export type Attendance = {
  role: Role;
  name: string;
  day: string;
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
export function Register({
  data,
  error,
}: {
  data: Attendance;
  error?: string;
}) {
  const { roll, leave, history, day, role } = data;
  const absent = roll.filter((p) => p.status === "Absent").length;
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
            <h3>Attendance · {indiaDate(day)}</h3>
            <p>
              Residents are present unless they have approved leave for the day.
            </p>
            {!resident && roll.length > 0 && (
              <h4>
                {roll.length - absent} present · {absent} absent
              </h4>
            )}
            {!roll.length && <p>No active stays.</p>}
            {roll.map((person) => (
              <article key={person.id}>
                <div>
                  <Identity person={person} />
                </div>
                <span
                  className={
                    person.status === "Absent" ? "tag Overdue" : "tag Paid"
                  }
                >
                  {person.status === "Absent"
                    ? "Absent · approved leave"
                    : "Present"}
                </span>
              </article>
            ))}
          </section>
          <section id="leave">
            <h3>{resident ? "My leave requests" : "Leave requests"}</h3>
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
                  {q.decision === "Pending" && q.ends < day && (
                    <p>Dates passed. Only decline is available.</p>
                  )}
                </div>
                {!resident && q.decision === "Pending" && (
                  <form action={review} className="row">
                    <input type="hidden" name="id" value={q.id} />
                    <button
                      name="decision"
                      value="Approved"
                      disabled={q.ends < day}
                    >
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
            <form action={requestLeave} id="request-leave">
              <h3>Request leave</h3>
              <label>
                First day
                <input required type="date" min={day} name="starts" />
              </label>
              <label>
                Last day
                <input required type="date" min={day} name="ends" />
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
            <p>Up to 100 entries from the last 30 days.</p>
            {!history.length && <p>No prior days for active stays.</p>}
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
