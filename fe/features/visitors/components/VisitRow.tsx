import { indiaDate } from "../../dues/data";
import { update } from "../actions";
import type { Visit, View } from "../types";

const stamp = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
export function VisitRow({
  visit: v,
  view,
  history = false,
}: {
  visit: Visit;
  view?: View;
  history?: boolean;
}) {
  const expired = history && (v.state === "Approved" || v.state === "Pending");
  const label = expired
    ? "Expired"
    : v.state === "Inside"
      ? "On site"
      : v.state === "Left"
        ? "Checked out"
        : v.state;
  return (
    <article className="visit-entry">
      <div>
        <div className="visit-title">
          <b>{v.guest}</b>
          <span className={"tag " + (expired ? "" : v.state)}>{label}</span>
        </div>
        {view && (
          <p>
            Visiting {v.resident} · {v.property} / Room {v.number}
          </p>
        )}
        <p>
          {indiaDate(v.expected)} · {v.purpose}
        </p>
        {v.enteredAt && <p>Arrived {stamp(v.enteredAt)}</p>}
        {v.exitedAt && <p>Left {stamp(v.exitedAt)}</p>}
        {v.onLeave && !history && v.state !== "Inside" && (
          <p className="visit-warning">
            {view ? "Host on approved leave" : "You have approved leave"} on
            this date. Entry is unavailable.
          </p>
        )}
      </div>
      {view && !history && (
        <form action={update.bind(null, view)} className="visit-buttons">
          <input type="hidden" name="id" value={v.id} />
          <input type="hidden" name="from" value={v.state} />
          {v.state === "Pending" && (
            <>
              <button name="state" value="Approved" disabled={v.onLeave}>
                Approve visit
              </button>
              <button className="secondary" name="state" value="Declined">
                Decline
              </button>
            </>
          )}
          {v.state === "Approved" && view === "gate" && (
            <button name="state" value="Inside" disabled={v.onLeave}>
              Record arrival
            </button>
          )}
          {v.state === "Approved" && (
            <button className="secondary" name="state" value="Declined">
              Revoke approval
            </button>
          )}
          {v.state === "Inside" && (
            <button name="state" value="Left">
              Record exit
            </button>
          )}
        </form>
      )}
    </article>
  );
}
