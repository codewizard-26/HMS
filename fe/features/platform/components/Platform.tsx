"use client";
import { OwnerInvite } from "./OwnerInvite";
import { Spinner } from "../../loading/Spinner";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { NavigationLink as Link } from "../../loading/NavigationLink";
import {
  Building2,
  Users,
  DoorOpen,
  BedDouble,
  ChevronRight,
  LogOut,
  Search,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  ArrowRight,
} from "lucide-react";
import { logout } from "../../auth/actions";
import type { Dashboard, Member } from "../types";
import { AccessDialog } from "./AccessDialog";
import "../platform.css";

import { AccountList } from "./AccountList";
function pageLink(org: string, q = "", page = 1) {
  return "/platform?" + new URLSearchParams({ org, q, page: String(page) });
}
function count(n: number, label: string) {
  return n + " " + label + (n === 1 ? "" : "s");
}
function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function Platform({
  data,
  search,
}: {
  data: Dashboard;
  search: string;
}) {
  const { organizations, selected, platform, page, total, pageSize } = data;
  const org = organizations.find((o) => o.id === selected)!;
  const [filter, setFilter] = useState("");
  const [target, setTarget] = useState<Member | null | undefined>(undefined);
  const [notice, setNotice] = useState("");
  const [loading, start] = useTransition();
  const router = useRouter();
  const visible = organizations.filter((o) =>
    o.name.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  const sum = (key: "members" | "rooms" | "occupied" | "beds") =>
    organizations.reduce((n, o) => n + o[key], 0);
  const metrics = [
    {
      label: "Organizations",
      value: organizations.length,
      icon: Building2,
      detail: organizations.filter((o) => !o.suspended).length + " active",
    },
    {
      label: "User accounts",
      value: sum("members"),
      icon: Users,
      detail: "All roles",
    },
    {
      label: "Rooms",
      value: sum("rooms"),
      icon: DoorOpen,
      detail: count(sum("beds"), "bed"),
    },
    {
      label: "Occupied beds",
      value: sum("occupied"),
      icon: BedDouble,
      detail: sum("beds")
        ? Math.round((100 * sum("occupied")) / sum("beds")) + "% occupancy"
        : "No beds yet",
    },
  ];
  function open(member: Member | null) {
    setNotice("");
    setTarget(member);
  }
  function go(url: string) {
    setNotice("");
    start(() => router.push(url, { scroll: false }));
  }
  return (
    <div className="platform">
      <header>
        <div className="pa-wrap pa-row">
          <div className="pa-inline">
            <strong>
              <Building2 />
              Haven
            </strong>
            <span className="pa-admin">
              <ShieldCheck size={16} />
              Super admin
            </span>
          </div>
          <div className="pa-inline">
            <span className="pa-email">{data.email}</span>
            <form action={logout}>
              <button>
                <LogOut size={16} />
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="pa-wrap">
        <div className="pa-row pa-heading">
          <h1>Platform overview</h1>
          {platform && (
            <OwnerInvite
              onDone={(id) => {
                setFilter("");
                go(pageLink(id));
              }}
            />
          )}
        </div>
        <div className="pa-metrics">
          {metrics.map(({ label, value, icon: Icon, detail }) => (
            <div key={label}>
              <Icon size={19} />
              <div>{label}</div>
              <b>{value.toLocaleString("en-IN")}</b>
              <span>{detail}</span>
            </div>
          ))}
        </div>
        {notice && (
          <p className="pa-notice" role="status">
            {notice}
          </p>
        )}
        <div className="pa-directory">
          <nav aria-label="Organizations">
            <h2>Organizations</h2>
            <div className="pa-input">
              <Search size={16} />
              <input
                type="search"
                placeholder="Find organization"
                aria-label="Find organization"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
            <div className="pa-list">
              {visible.map((item) => (
                <button
                  key={item.id}
                  className="pa-org"
                  aria-current={item.id === org.id ? "true" : undefined}
                  onClick={() => go(pageLink(item.id))}
                >
                  <span className="pa-monogram">{initials(item.name)}</span>
                  <span>
                    {item.name}
                    <span className="pa-caption">
                      {item.suspended ? "Suspended" : count(item.rooms, "room")}{" "}
                      · {count(item.members, "user")}
                    </span>
                  </span>
                  <ChevronRight size={15} />
                </button>
              ))}
              {!visible.length && <p>No organizations found.</p>}
            </div>
          </nav>
          <section>
            <div className="pa-row pa-head">
              <div>
                <div className="pa-inline">
                  <h2>{org.name}</h2>
                  <span className={"pa-status " + (org.suspended ? "off" : "")}>
                    {org.suspended ? "Suspended" : "Active"}
                  </span>
                </div>
                <p>
                  {org.properties}{" "}
                  {org.properties === 1 ? "property" : "properties"} ·{" "}
                  {count(org.rooms, "room")} · {org.occupied} of{" "}
                  {count(org.beds, "bed")} occupied
                  {org.cycle && " · " + org.cycle + " billing"}
                </p>
              </div>
              {platform && (
                <button className="pa-secondary" onClick={() => open(null)}>
                  {org.suspended ? (
                    <PlayCircle size={16} />
                  ) : (
                    <PauseCircle size={16} />
                  )}
                  {org.suspended ? "Restore" : "Suspend"}
                </button>
              )}
            </div>
            {platform && org.pendingOwner && (
              <div className="pa-row pa-invite">
                <span>Owner invitation pending · {org.pendingOwner}</span>
                {!org.suspended && (
                  <OwnerInvite
                    key={org.id}
                    organization={org}
                    onDone={() => router.refresh()}
                  />
                )}
              </div>
            )}
            <div className="pa-row pa-tools">
              <div className="pa-list-title">
                <h3 aria-hidden={loading}>Accounts ({org.members})</h3>
                {loading && (
                  <span className="pa-loading" role="status">
                    <Spinner /> Loading accounts
                  </span>
                )}
              </div>
              <form
                key={selected + search}
                onSubmit={(event) => {
                  event.preventDefault();
                  go(
                    pageLink(
                      org.id,
                      String(
                        new FormData(event.currentTarget).get("q") ?? "",
                      ).trim(),
                    ),
                  );
                }}
              >
                <div className="pa-input">
                  <Search size={16} />
                  <input
                    name="q"
                    type="search"
                    aria-label="Search email or role"
                    maxLength={254}
                    defaultValue={search}
                    placeholder="Search email or role"
                  />
                  <button aria-label="Search accounts">
                    <ArrowRight size={16} />
                  </button>
                </div>
                {search && <Link href={pageLink(org.id)}>Clear</Link>}
              </form>
            </div>
            <div aria-busy={loading} inert={loading}>
              <AccountList data={data} org={org} open={open} search={search} />
            </div>
            {total > pageSize && (
              <div className="pa-row pa-pages">
                <button
                  disabled={loading || page === 1}
                  onClick={() => go(pageLink(org.id, search, page - 1))}
                >
                  Previous
                </button>
                <span>
                  Page {page} of {Math.ceil(total / pageSize)}
                </span>
                <button
                  disabled={loading || page * pageSize >= total}
                  onClick={() => go(pageLink(org.id, search, page + 1))}
                >
                  Next
                </button>
              </div>
            )}
          </section>
        </div>

        {target !== undefined && (
          <AccessDialog
            organization={org}
            member={target}
            onClose={(message) => {
              setTarget(undefined);
              setNotice(message ?? "");
            }}
          />
        )}
      </main>
    </div>
  );
}
