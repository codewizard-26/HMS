import { Building2, LayoutGrid, Wrench, ReceiptText } from "lucide-react";
import { logout } from "../../auth/actions";
import "../workspace.css";
const pages = [
  { href: "/", title: "Overview", icon: LayoutGrid },
  { href: "/dues", title: "Dues", icon: ReceiptText },
  { href: "/tickets", title: "Tickets", icon: Wrench },
];
export function Shell({
  name,
  path,
  children,
}: {
  name: string;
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
        {pages.map(({ href, title, icon: Icon }) => (
          <a
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
          >
            <Icon size={17} />
            {title}
          </a>
        ))}
      </nav>
      <h1>{path === "/" ? name : pages.find((p) => p.href === path)?.title}</h1>
      {path !== "/" && <p className="org">{name}</p>}
      {children}
    </main>
  );
}
