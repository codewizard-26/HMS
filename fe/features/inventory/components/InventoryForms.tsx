import { addProperty, addRoom } from "../actions";
import type { Property } from "../data";
export function InventoryForms({ properties }: { properties: Property[] }) {
  return (
    <aside>
      <form action={addProperty}>
        <h3>Add property</h3>
        <label>
          Property name
          <input
            name="name"
            placeholder="Maple House"
            maxLength={80}
            required
          />
        </label>
        <button>Add property</button>
      </form>
      {properties.length > 0 && (
        <form action={addRoom}>
          <h3>Add room</h3>
          <label>
            Property
            <select name="propertyId">
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Room number
            <input name="number" maxLength={20} required />
          </label>
          <label>
            Bed capacity
            <input name="capacity" type="number" min={1} max={100} required />
          </label>
          <button>Add room</button>
        </form>
      )}
    </aside>
  );
}
