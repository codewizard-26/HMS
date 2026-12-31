import { NavigationLink as Link } from "../../loading/NavigationLink";
import {
  ArrowUpRight,
  CalendarCheck,
  DoorOpen,
  Users,
  Wrench,
} from "lucide-react";
import type { Overview } from "../data";
export function WorkQueue({ data }: { data: Overview }) {
  const visits = {
    href: "/visitors?view=review",
    label: "Visitor requests",
    count: data.pendingVisits,
    icon: Users,
  };
  const gate = {
    href: "/visitors?view=gate",
    label: "At the gate today",
    count: data.gateToday,
    icon: DoorOpen,
  };
  const leave = {
    href: "/attendance#leave",
    label: "Leave requests",
    count: data.pendingLeave,
    icon: CalendarCheck,
  };
  const tickets = {
    href: "/tickets",
    label: "Open tickets",
    count: data.openTickets,
    icon: Wrench,
  };
  const priorities =
    data.role === "owner"
      ? [visits, leave, tickets, gate]
      : [gate, visits, leave, tickets];
  return (
    <div className="work-queue" aria-label="Daily operations" role="group">
      {priorities.map(({ label, href, count, icon: Icon }) => (
        <Link key={href} href={href}>
          <Icon size={18} />
          {label}
          <b>{count}</b>
          <ArrowUpRight size={15} />
        </Link>
      ))}
    </div>
  );
}
