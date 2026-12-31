import { NavigationLink as Link } from "../../loading/NavigationLink";
import type { Role } from "../../auth/session";
import {
  Building2,
  ChartColumn,
  LayoutGrid,
  Users,
  Wrench,
  ReceiptText,
  BedDouble,
  CalendarCheck,
  ContactRound,
  Utensils,
  Settings2,
  LogOut,
} from "lucide-react";
import { logout } from "../../auth/actions";
import "../workspace.css";

const pages = {
  overview: { href: "/", title: "Overview", icon: LayoutGrid },
  reports: { href: "/reports", title: "Reports", icon: ChartColumn },
  stay: { href: "/portal", title: "My stay", icon: BedDouble },
  attendance: {
    href: "/attendance",
    title: "Attendance & leave",
    icon: CalendarCheck,
  },
  visitors: { href: "/visitors", title: "Visitors", icon: ContactRound },
  mess: { href: "/mess", title: "Mess", icon: Utensils },
  tickets: { href: "/tickets", title: "Tickets", icon: Wrench },
  dues: { href: "/dues", title: "Dues", icon: ReceiptText },
  staff: { href: "/staff", title: "Staff", icon: Users },
  subscription: {
    href: "/subscription",
    title: "Subscription",
    icon: Settings2,
  },
};
type WorkspaceRole = Exclude<Role, "super_admin">;
const menus: Record<
  WorkspaceRole,
  { label: string; pages: (keyof typeof pages)[] }
> = {
  owner: {
    label: "Organization owner",
    pages: [
      "overview",
      "reports",
      "dues",
      "staff",
      "attendance",
      "visitors",
      "tickets",
      "mess",
      "subscription",
    ],
  },
  warden: {
    label: "Warden",
    pages: ["overview", "visitors", "attendance", "tickets", "mess"],
  },
  resident: {
    label: "Resident",
    pages: ["stay", "attendance", "visitors", "mess"],
  },
  accountant: { label: "Accountant", pages: ["dues"] },
};
function navigation(role: WorkspaceRole) {
  return menus[role].pages.map((key) => {
    const page = pages[key];
    if (key === "visitors" && role === "warden")
      return { ...page, title: "Visitor desk" };
    if (key === "visitors" && role === "resident")
      return { ...page, title: "My visitors" };
    if (key === "overview" && role === "warden")
      return { ...page, title: "Front desk" };
    if (key === "dues" && role === "accountant")
      return { ...page, title: "Dues & receipts" };
    if (key === "mess" && role === "resident")
      return { ...page, title: "My meals" };
    return page;
  });
}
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
  if (role === "super_admin")
    throw Error("Super admins use the platform dashboard.");
  const links = navigation(role);
  return (
    <>
      <header className="workspace-bar">
        <div>
          <strong>
            <Building2 />
            Haven
          </strong>
          <span>{menus[role].label}</span>
          <form action={logout}>
            <button>
              <LogOut size={16} />
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="workspace">
        {links.length > 1 && (
          <nav aria-label="Workspace">
            {links.map(({ href, title, icon: Icon }) => (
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
        )}
        <h1>{links.find((item) => item.href === path)?.title}</h1>
        <p className="org">{name}</p>
        {children}
      </main>
    </>
  );
}
