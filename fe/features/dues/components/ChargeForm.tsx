import { randomUUID } from "node:crypto";
import type { Stay } from "../../stays/data";
import { charge } from "../actions";
import { today } from "../data";
export function ChargeForm({ active }: { active: Stay[] }) {
  if (!active.length)
    return (
      <section>
        <h3>Add a charge</h3>
        <a href="/">Check in a resident first</a>
      </section>
    );
  return (
    <form action={charge}>
      <h3>Add a charge</h3>
      <input type="hidden" name="requestId" value={randomUUID()} />
      <label>
        Resident
        <select required name="stayId" defaultValue="">
          <option disabled value="">
            Select a resident
          </option>
          {active.map((s) => (
            <option key={s.id} value={s.id}>
              {s.resident} · {s.property} / {s.number} / Bed {s.bed}
            </option>
          ))}
        </select>
      </label>
      <label>
        Description
        <input
          name="description"
          placeholder="January rent"
          required
          maxLength={100}
        />
      </label>
      <label>
        Charge amount (₹)
        <input
          required
          type="number"
          step="0.01"
          min="0.01"
          max="9999999.99"
          name="amount"
        />
      </label>
      <label>
        Due date
        <input name="dueOn" type="date" required defaultValue={today()} />
      </label>
      <button>Add charge</button>
    </form>
  );
}
