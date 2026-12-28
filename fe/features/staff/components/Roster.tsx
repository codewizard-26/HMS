import { listStays } from "../../stays/data";
import { request } from "../../../lib/api";
import { cancel, setAccess } from "../actions";
import { Invite } from "./Invite";
type Entry = { id: string; email: string; role: string };
type RosterData = {
  members: (Entry & { enabled: boolean })[];
  pending: (Entry & { expiresAt: string })[];
};
export async function Roster() {
  const [response, stays] = await Promise.all([request("staff"), listStays()]);
  if (!response.ok) throw Error("Unable to load staff");
  const { members, pending }: RosterData = await response.json();
  return (
    <div className="columns">
      <div>
        <section>
          <h3>Member accounts</h3>
          {!members.length && <p>No members have joined yet.</p>}
          {members.map((m) => (
            <article key={m.id}>
              <div>
                <b>{m.email}</b>
                <p>
                  {m.role} · {m.enabled ? "Active" : "Disabled"}
                </p>
              </div>
              <form action={setAccess}>
                <input type="hidden" name="id" value={m.id} />
                <input
                  type="hidden"
                  name="enabled"
                  value={String(!m.enabled)}
                />
                <button>
                  {m.enabled ? "Disable access" : "Enable access"}
                </button>
              </form>
            </article>
          ))}
        </section>
        <section>
          <h3>Pending invitations</h3>
          {!pending.length ? (
            <p>No outstanding invitations.</p>
          ) : (
            <p>Inviting the same email again replaces the previous code.</p>
          )}
          {pending.map((i) => (
            <article key={i.id}>
              <div>
                <b>{i.email}</b>
                <p>
                  {i.role} · Expires{" "}
                  {new Date(i.expiresAt).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                </p>
              </div>
              <form action={cancel}>
                <input type="hidden" name="id" value={i.id} />
                <button>Cancel invite</button>
              </form>
            </article>
          ))}
        </section>
      </div>
      <aside>
        <Invite
          stays={stays
            .filter((s) => !s.departed)
            .map((s) => ({
              id: s.id,
              label:
                s.resident +
                " / " +
                s.property +
                " / " +
                s.number +
                " / Bed " +
                s.bed,
            }))}
        />
      </aside>
    </div>
  );
}
