import { HistoryPages } from "./HistoryPages";
import { NavigationLink as Link } from "../../loading/NavigationLink";
import { Clock3, DoorOpen, CalendarCheck, History } from "lucide-react";
import { indiaDate } from "../../dues/data";
import { VisitRow } from "./VisitRow";
import { ResidentVisits } from "./ResidentVisits";
import type { Register, VisitParams, View } from "../types";
import "../visitors.css";

const messages = new Map([
  ["requested", "Request sent for review."],
  [
    "Approved",
    "Visit approved. The guest will appear in the gate register on the visit date.",
  ],
  ["Declined", "Visit declined."],
  ["Inside", "Arrival recorded."],
  ["Left", "Exit recorded."],
]);
function StaffVisits({ data, view }: { data: Register; view?: string }) {
  const pending = data.active.filter((v) => v.state === "Pending");
  const inside = data.active.filter((v) => v.state === "Inside");
  const expected = data.active.filter(
    (v) => v.state === "Approved" && v.expected === data.day,
  );
  const upcoming = data.active.filter(
    (v) => v.state === "Approved" && v.expected > data.day,
  );
  const tabs = {
    review: {
      label: "Needs review",
      icon: Clock3,
      rows: pending,
      empty: "No requests need review.",
      help: "New requests from residents appear here for approval.",
    },
    gate: {
      label: "Gate register",
      icon: DoorOpen,
      rows: [...inside, ...expected],
      empty: "No visitors on site or expected today.",
      help: inside.length + " on site · " + expected.length + " expected today",
    },
    upcoming: {
      label: "Upcoming",
      icon: CalendarCheck,
      rows: upcoming,
      empty: "No future visits approved.",
      help: "Approved visitors move to the gate register on their visit date.",
    },
    history: {
      label: "History",
      icon: History,
      rows: data.history,
      empty: "No past visits.",
      help: "Completed, expired and declined visits.",
    },
  };
  const order: View[] =
    data.role === "warden"
      ? ["gate", "review", "upcoming", "history"]
      : ["review", "gate", "upcoming", "history"];
  const selected = order.find((key) => key === view) ?? order[0];
  const current = tabs[selected];
  const EmptyIcon = current.icon;
  return (
    <>
      <div className="visit-tabs" role="navigation" aria-label="Visitor lists">
        {order.map((key) => {
          const { label, icon: Icon, rows } = tabs[key];
          return (
            <Link
              key={key}
              href={"/visitors?view=" + key}
              aria-current={selected === key ? "page" : undefined}
              scroll={false}
            >
              <Icon size={18} />
              {label}
              {key !== "history" && <b>{rows.length}</b>}
            </Link>
          );
        })}
      </div>
      <section
        className="visit-panel"
        id={selected === "history" ? "history" : undefined}
      >
        <div className="row">
          <h3>{current.label}</h3>
          <p>{indiaDate(data.day)}</p>
        </div>
        <p>{current.help}</p>
        {!current.rows.length && (
          <div className="visit-empty">
            <EmptyIcon size={26} />
            <b>{current.empty}</b>
            {selected !== "review" && pending.length > 0 && (
              <Link href="/visitors?view=review">
                Review requests ({pending.length})
              </Link>
            )}
          </div>
        )}
        {current.rows.map((v) => (
          <VisitRow
            key={v.id}
            visit={v}
            view={selected}
            history={selected === "history"}
          />
        ))}
        {selected === "history" && <HistoryPages data={data} />}{" "}
      </section>
    </>
  );
}
export function VisitorLog({
  data,
  params,
}: {
  data: Register;
  params: VisitParams;
}) {
  const resident = data.role === "resident";
  const status = messages.get(params.done ?? "");
  return (
    <>
      {params.error ? (
        <p role="alert">
          {params.error === "unavailable"
            ? "Could not confirm the update. Check the register before retrying."
            : resident
              ? params.error === "conflict"
                ? "You already have a request for this guest on that date."
                : "Check the visitor details and choose a date outside your approved leave."
              : "The visit or the host’s availability changed. Review the current register."}
        </p>
      ) : (
        status && (
          <p role="status" className="visit-notice">
            {status}
          </p>
        )
      )}
      {resident ? (
        <ResidentVisits data={data} />
      ) : (
        <StaffVisits data={data} view={params.view} />
      )}
    </>
  );
}
