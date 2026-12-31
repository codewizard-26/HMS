"use client";
import { useActionState } from "react";
import { ResidentAccess } from "./ResidentAccess";
import type { Stay } from "../data";
import { onboard, checkOut } from "../actions";
import type { Room } from "../../inventory/data";
const date = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  });
export function Stays({
  rooms,
  stays,
  owner,
}: {
  owner: boolean;
  rooms: Room[];
  stays: Stay[];
}) {
  const [result, submit, pending] = useActionState(onboard, {});
  const available = rooms.filter((r) => r.occupied < r.capacity);
  const active = stays.filter((s) => !s.departed);
  const history = stays.filter((s) => s.departed);
  return (
    <section>
      <h3>Residents</h3>
      {available.length > 0 ? (
        <form action={submit}>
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
          {owner && (
            <label>
              Resident email (optional)
              <input
                name="email"
                type="email"
                maxLength={254}
                autoComplete="off"
              />
              <small>Enter an email to create a one-time login invite.</small>
            </label>
          )}
          <button disabled={pending}>
            {pending ? "Checking in…" : "Check in"}
          </button>
        </form>
      ) : (
        <p>No beds available.</p>
      )}
      {result.error && <p role="alert">{result.error}</p>}
      {active.map((s) => (
        <article key={s.id} className="resident-row">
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
          {owner && (
            <ResidentAccess
              stay={s}
              initial={result.id === s.id ? result : undefined}
            />
          )}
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
