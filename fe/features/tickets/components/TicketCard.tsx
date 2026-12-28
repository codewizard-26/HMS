import type { Ticket } from "../data";
import { updateTicket } from "../actions";
const when = (date: string) =>
  new Date(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
export function TicketCard({ ticket }: { ticket: Ticket }) {
  const latest = ticket.updates[0];
  const status = latest?.status ?? "Open";
  return (
    <section className="ticket">
      <div className="row">
        <b>{ticket.kind}</b>
        <span className={"tag " + ticket.priority}>{ticket.priority}</span>
      </div>
      <h3>{ticket.title}</h3>
      <p>
        {ticket.property} / {ticket.number}
        {ticket.resident && " · " + ticket.resident}
      </p>
      <p>{when(ticket.createdAt)}</p>
      {ticket.details && <p className="note">{ticket.details}</p>}
      <article>
        <b>{status}</b>
        <p>{latest?.assignee || "Unassigned"}</p>
      </article>
      <details key={ticket.version}>
        <summary>Update ticket</summary>
        <form action={updateTicket}>
          <input type="hidden" name="id" value={ticket.id} />
          <input type="hidden" name="version" value={ticket.version} />
          <label>
            Status
            <select name="status" defaultValue={status}>
              <option>Open</option>
              <option>In progress</option>
              <option>Resolved</option>
            </select>
          </label>
          <label>
            Assigned to
            <input
              name="assignee"
              maxLength={80}
              defaultValue={latest?.assignee}
              placeholder="Person or team"
            />
          </label>
          <label>
            Update note
            <textarea name="note" maxLength={1000} required rows={2} />
          </label>
          <button>Save update</button>
        </form>
      </details>
      {latest && (
        <details>
          <summary>History ({ticket.version})</summary>
          {ticket.updates.map((u) => (
            <div key={u.version} className="change">
              <b>
                {u.status} · {u.assignee || "Unassigned"}
              </b>
              <p className="note">{u.note}</p>
              <p>
                {u.author} · {when(u.recordedAt)}
              </p>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
