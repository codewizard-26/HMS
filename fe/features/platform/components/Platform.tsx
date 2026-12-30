import { read } from "../../../lib/read";
import type { Role } from "../../auth/session";

type Member = { email: string; role: Role; enabled: boolean };
const titles: Record<Role, string> = {
  super_admin: "Super admin",
  owner: "Organization owner",
  warden: "Warden",
  accountant: "Accountant",
  resident: "Resident",
};

export async function Platform() {
  const members = await read<Member[]>("platform");
  return (
    <section>
      <h3>Organization accounts</h3>
      <p>Read-only access to this organization.</p>
      {members.map((member) => (
        <article key={member.email}>
          <div>
            <b>{titles[member.role]}</b>
            <p>{member.email}</p>
          </div>
          <span className={member.enabled ? "tag Paid" : "tag"}>
            {member.enabled ? "Active" : "Disabled"}
          </span>
        </article>
      ))}
    </section>
  );
}
