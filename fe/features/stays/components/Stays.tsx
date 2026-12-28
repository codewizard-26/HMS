import { request } from "../../../lib/api";
import { checkIn, checkOut } from "../actions";
import type { Room } from "../../inventory/data";
type Stay = {
  id: string;
  resident: string;
  bed: number;
  property: string;
  number: string;
  arrived: string;
  departed: string | null;
};
const date = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  });
export async function Stays({ rooms }: { rooms: Room[] }) {
  const response = await request("stays");
  if (!response.ok) throw Error("Could not load stays");
  const stays: Stay[] = await response.json();
  const available = rooms.filter((r) => r.occupied < r.capacity);
  const active = stays.filter((s) => !s.departed);
  const history = stays.filter((s) => s.departed);
  return (
    <section>
      <h3>Residents</h3>
      {available.length > 0 ? (
        <form action={checkIn}>
          <label>
            Resident name
            <input name="resident" required maxLength={100} />
          </label>
          <label>
            Available room
            <select name="roomId">
              {available.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.property} / {r.number} ({r.capacity - r.occupied} free)
                </option>
              ))}
            </select>
          </label>
          <button>Check in</button>
        </form>
      ) : (
        <p>No beds available.</p>
      )}
      {active.map((s) => (
        <article key={s.id}>
          <div>
            <b>{s.resident}</b>
            <p>
              {s.property} / {s.number} / Bed {s.bed}
            </p>
            <p>Since {date(s.arrived)}</p>
          </div>
          <details>
            <summary>Check out</summary>
            <form action={checkOut}>
              <input type="hidden" name="id" value={s.id} />
              <button>Confirm checkout</button>
            </form>
          </details>
        </article>
      ))}
      {history.length > 0 && (
        <details>
          <summary>Past stays ({history.length})</summary>
          {history.map((s) => (
            <article key={s.id}>
              <div>
                <b>{s.resident}</b>
                <p>
                  {s.property} / {s.number} / Bed {s.bed}
                </p>
                {date(s.arrived)} to {date(s.departed!)}
              </div>
            </article>
          ))}
        </details>
      )}
    </section>
  );
}
