import { logout } from "../../auth/actions";
import { inventory } from "../../inventory/data";
import { InventoryForms } from "../../inventory/components/InventoryForms";
import { RoomList } from "../../inventory/components/RoomList";
import { Building2 } from "lucide-react";
import "../workspace.css";
export async function Workspace({
  name,
  error,
}: {
  name: string;
  error?: string;
}) {
  const { properties, rooms } = await inventory();
  const beds = rooms.reduce((n, r) => n + r.capacity, 0);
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
      <h1>{name}</h1>
      <dl>
        {Object.entries({
          Properties: properties.length,
          Rooms: rooms.length,
          Beds: beds,
        }).map(([label, count]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
      {error && (
        <p role="alert">
          {error === "conflict"
            ? "That entry already exists."
            : "Unable to save. Check the details and try again."}
        </p>
      )}
      <div className="columns">
        <RoomList rooms={rooms} />
        <InventoryForms properties={properties} />
      </div>
    </main>
  );
}
