import { Stays } from "../../stays/components/Stays";
import { Shell } from "./Shell";
import { inventory } from "../../inventory/data";
import { InventoryForms } from "../../inventory/components/InventoryForms";
import { RoomList } from "../../inventory/components/RoomList";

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
    <Shell path="/" name={name}>
      <dl>
        {Object.entries({
          Properties: properties.length,
          Rooms: rooms.length,
          Beds: beds,
          Free: beds - rooms.reduce((n, r) => n + r.occupied, 0),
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
            ? "This entry already exists or the room is full."
            : "Unable to save. Check the details and try again."}
        </p>
      )}
      <div className="columns">
        <div>
          <RoomList rooms={rooms} />
          {rooms.length > 0 && <Stays rooms={rooms} />}
        </div>
        <InventoryForms properties={properties} />
      </div>
    </Shell>
  );
}
