import type { Role } from "../../auth/session";
import { today, indiaDate } from "../../dues/data";
import { read } from "../../../lib/read";
import { listStays } from "../../stays/data";
import { register, update } from "../actions";
type Visit = {
  id: string;
  guest: string;
  expected: string;
  resident: string;
  property: string;
  number: string;
  state: string;
  purpose: string;
  enteredAt: string | null;
  exitedAt: string | null;
  departed: boolean;
};
const stamp = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
export async function VisitorLog({
  role,
  error,
}: {
  role: Role;
  error?: string;
}) {
  const staff = role !== "resident";
  const [visits, stays] = await Promise.all([
    read<Visit[]>("visitors"),
    staff ? listStays() : [],
  ]);
  const date = today();
  const hosts = stays.filter((s) => !s.departed);
  const current = visits.filter(
    (v) =>
      v.state === "Inside" ||
      (!v.departed &&
        v.expected >= date &&
        ["Pending", "Approved"].includes(v.state)),
  );
  const history = visits.filter((v) => !current.includes(v));
  return (
    <>
      {error && (
        <p role="alert">
          Unable to save. Check for duplicate visits, changed status or an
          inactive stay.
        </p>
      )}
      <div className="columns">
        <div>
          <section>
            <h3>
              Visitor register ·{" "}
              {current.filter((v) => v.state === "Inside").length} inside
            </h3>
            {!current.length && <p>No upcoming or active visits.</p>}
            {current.map((v) => (
              <article key={v.id}>
                <div>
                  <b>
                    {v.guest} · {v.state}
                  </b>
                  <p>
                    {v.resident} · {v.property} / {v.number}
                  </p>
                  <p>
                    {indiaDate(v.expected)} · {v.purpose}
                  </p>
                  {v.enteredAt && <p>Arrived {stamp(v.enteredAt)}</p>}
                </div>
                {staff && (
                  <form className="row" action={update}>
                    <input name="id" type="hidden" value={v.id} />
                    {v.state === "Pending" && (
                      <button name="state" value="Approved">
                        Approve visit
                      </button>
                    )}
                    {v.state === "Approved" && v.expected === date && (
                      <button name="state" value="Inside">
                        Record arrival
                      </button>
                    )}
                    {v.state === "Inside" ? (
                      <button name="state" value="Left">
                        Record exit
                      </button>
                    ) : (
                      <button name="state" value="Declined">
                        Decline
                      </button>
                    )}
                  </form>
                )}
              </article>
            ))}
          </section>
          <section>
            <h3>Visit history</h3>
            {!history.length && <p>No past visits.</p>}
            {history.map((v) => (
              <article key={v.id}>
                <div>
                  <b>
                    {v.guest} ·{" "}
                    {v.enteredAt || v.state === "Declined"
                      ? v.state
                      : "Expired"}
                  </b>
                  <p>
                    {v.resident} · {v.property} / {v.number} ·{" "}
                    {indiaDate(v.expected)}
                  </p>
                  {v.enteredAt && <p>In {stamp(v.enteredAt)}</p>}
                  {v.exitedAt && <p>Out {stamp(v.exitedAt)}</p>}
                </div>
              </article>
            ))}
          </section>
        </div>
        <aside>
          {staff && !hosts.length ? (
            <section>Check in a resident to register a visit.</section>
          ) : (
            <form action={register}>
              <h3>New visit</h3>
              {staff && (
                <label>
                  Host
                  <select name="stayId">
                    {hosts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.resident} · {s.property} / {s.number} / Bed {s.bed}
                      </option>
                    ))}
                  </select>
                </label>
              )}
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
                  defaultValue={date}
                  min={date}
                  required
                />
              </label>
              <button>Request visit</button>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}
