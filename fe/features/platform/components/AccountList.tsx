import type { Dashboard, Member, Organization } from "../types";
const roles = {
  owner: "Organization owner",
  super_admin: "Super admin",
  warden: "Warden",
  resident: "Resident",
  accountant: "Accountant",
};
function accessStatus(member: Member, email: string, suspended: boolean) {
  if (member.email === email) return "Active";
  if (!member.enabled) return "Disabled";
  if (member.departed) return "Checked out";
  return suspended ? "Suspended" : "Active";
}
export function AccountList({
  data,
  org,
  open,
  search,
}: {
  data: Dashboard;
  org: Organization;
  open: (member: Member) => void;
  search: string;
}) {
  const { platform, members } = data;
  return (
    <div className="pa-table">
      <div className="pa-labels">
        <span>Email</span>
        <span>Role</span>
        <span>Access</span>
        <span />
      </div>
      {members.map((m) => {
        const status = accessStatus(m, data.email, org.suspended);
        return (
          <div key={m.id} className="pa-member">
            <span className="pa-address">{m.email}</span>
            <span className="pa-role">{roles[m.role]}</span>
            <span className={"pa-status " + (status === "Active" ? "" : "off")}>
              {status}
            </span>
            {m.role === "super_admin" ? (
              <span className="pa-you">
                {m.email === data.email ? "You" : "Protected"}
              </span>
            ) : platform ? (
              <button
                aria-label={"Manage " + m.email}
                className="pa-secondary"
                onClick={() => open(m)}
              >
                Manage
              </button>
            ) : null}
          </div>
        );
      })}
      {!members.length && (
        <p className="pa-empty">
          {search ? "No accounts match this search." : "No accounts yet."}
        </p>
      )}
    </div>
  );
}
