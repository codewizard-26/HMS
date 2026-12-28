import { inventory } from "../../inventory/data";
import { listStays } from "../../stays/data";
import { listTickets } from "../data";
import { NewTicket } from "./NewTicket";
import { TicketCard } from "./TicketCard";
import "../tickets.css";
export async function Queue({ error }: { error?: string }) {
  const [tickets, { rooms }, stays] = await Promise.all([
    listTickets(),
    inventory(),
    listStays(),
  ]);
  const active = tickets.filter((t) => t.updates[0]?.status !== "Resolved");
  const resolved = tickets.filter((t) => t.updates[0]?.status === "Resolved");
  const pending = active.filter(
    (t) => t.updates[0]?.status === "In progress",
  ).length;
  return (
    <>
      <dl>
        <div>
          <dt>Open</dt>
          <dd>{active.length - pending}</dd>
        </div>
        <div>
          <dt>In progress</dt>
          <dd>{pending}</dd>
        </div>
        <div>
          <dt>Resolved</dt>
          <dd>{resolved.length}</dd>
        </div>
      </dl>
      {error && (
        <p role="alert">
          {error === "conflict"
            ? "This ticket has changed. Review its history before updating."
            : "Unable to save. Check the ticket details and room."}
        </p>
      )}
      <div className="columns">
        <div>
          {!active.length && (
            <section>
              <h3>No active tickets</h3>
              <p>Log a complaint or maintenance request to track it here.</p>
            </section>
          )}
          {active.map((t) => (
            <TicketCard key={t.id} ticket={t} />
          ))}
          {resolved.length > 0 && (
            <details>
              <summary>Resolved tickets ({resolved.length})</summary>
              {resolved.map((t) => (
                <TicketCard key={t.id} ticket={t} />
              ))}
            </details>
          )}
        </div>
        <aside>
          <NewTicket
            rooms={rooms}
            stays={stays
              .filter((s) => !s.departed)
              .map(({ id, roomId, resident, bed }) => ({
                id,
                roomId,
                resident,
                bed,
              }))}
          />
        </aside>
      </div>
    </>
  );
}
