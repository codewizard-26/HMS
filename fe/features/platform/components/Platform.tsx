import { read } from "../../../lib/read";
type Organization = {
  name: string;
  rooms: number;
  properties: number;
  residents: number;
  cycle: string;
  accounts: { role: string; enabled: boolean }[];
};
export async function Platform() {
  const organizations = await read<Organization[]>("platform");
  return (
    <>
      <dl>
        {Object.entries({
          Organizations: organizations.length,
          Properties: organizations.reduce((n, o) => n + o.properties, 0),
          Rooms: organizations.reduce((n, o) => n + o.rooms, 0),
          Residents: organizations.reduce((n, o) => n + o.residents, 0),
        }).map(([label, count]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
      {organizations.map((o) => (
        <div key={o.name} className="columns">
          <section>
            <h3>{o.name}</h3>
            <p>Account access</p>
            {o.accounts.map((a, i) => (
              <article key={i}>
                <b style={{ textTransform: "capitalize" }}>
                  {a.role.replace("_", " ")}
                </b>
                <span className="tag">{a.enabled ? "Active" : "Disabled"}</span>
              </article>
            ))}
          </section>
          <section>
            <h3>Subscription</h3>
            <p>
              {o.cycle} · {o.rooms} rooms
            </p>
            <p>Payment collection disabled</p>
          </section>
        </div>
      ))}
      <p>This preview is limited to the demo organization.</p>
    </>
  );
}
