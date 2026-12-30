import Link from "next/link";
import { ChartColumn } from "lucide-react";
import type { Role } from "../../auth/session";
import {
  Building2,
  LayoutGrid,
  Users,
  Wrench,
  ReceiptText,
  BedDouble,
  CalendarCheck,
  ContactRound,
  Utensils,
  Settings2,
} from "lucide-react";
import { logout } from "../../auth/actions";
import "../workspace.css";
const pages = [
  {
    href: "/platform",
    title: "Super admin",
    icon: Users,
    roles: ["super_admin"],
  },
  { href: "/reports", title: "Reports", icon: ChartColumn, roles: ["owner"] },
  {
    href: "/",
    title: "Overview",
    roles: ["owner", "warden"],
    icon: LayoutGrid,
  },
  { href: "/portal", title: "My stay", icon: BedDouble, roles: ["resident"] },
  {
    href: "/attendance",
    title: "Attendance",
    icon: CalendarCheck,
    roles: ["owner", "warden", "resident"],
  },
  {
    href: "/visitors",
    title: "Visitors",
    icon: ContactRound,
    roles: ["owner", "warden", "resident"],
  },
  {
    href: "/mess",
    title: "Mess",
    icon: Utensils,
    roles: ["owner", "warden", "resident"],
  },
  {
    href: "/tickets",
    title: "Tickets",
    roles: ["owner", "warden"],
    icon: Wrench,
  },
  {
    href: "/dues",
    title: "Dues",
    roles: ["owner", "accountant"],
    icon: ReceiptText,
  },
  { href: "/staff", title: "Staff", roles: ["owner"], icon: Users },
  {
    href: "/subscription",
    title: "Subscription",
    icon: Settings2,
    roles: ["owner"],
  },
];
export function Shell({
  name,
  role,
  path,
  children,
}: {
  name: string;
  role: Role;
  path: string;
  children: React.ReactNode;
}) {
  return (
    <main className="workspace">
      <header>
        <strong>
          <Building2 /> Haven
        </strong>
        <form action={logout}>
          <button>Sign out</button>
        </form>
      </header>
      <nav aria-label="Workspace">
        {pages
          .filter((page) => page.roles.includes(role))
          .map(({ href, title, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon size={17} />
              {title}
            </Link>
          ))}
      </nav>
      <h1>{path === "/" ? name : pages.find((p) => p.href === path)?.title}</h1>
      {path !== "/" && <p className="org">{name}</p>}
      {children}
    </main>
  );
}
