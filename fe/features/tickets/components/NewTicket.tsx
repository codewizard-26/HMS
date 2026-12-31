"use client";
import { useState } from "react";
import type { Room } from "../../inventory/data";
import type { Stay } from "../../stays/data";
import { createTicket } from "../actions";
export function NewTicket({
  rooms,
  stays,
}: {
  rooms: Room[];
  stays: Pick<Stay, "id" | "resident" | "roomId" | "bed">[];
}) {
  const [room, setRoom] = useState(rooms[0]?.id);
  if (!rooms.length)
    return (
      <section>
        <h3>Log an issue</h3>
        <a href="/">Check available rooms</a>
      </section>
    );
  return (
    <form action={createTicket}>
      <h3>Log an issue</h3>
      <label>
        Type
        <select name="kind">
          <option>Complaint</option>
          <option>Maintenance</option>
        </select>
      </label>
      <label>
        Room
        <select
          name="roomId"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
        >
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.property} / {r.number}
            </option>
          ))}
        </select>
      </label>
      <label>
        Resident (optional)
        <select key={room} name="stayId">
          <option value="">Room only</option>
          {stays
            .filter((s) => s.roomId === room)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.resident} · Bed {s.bed}
              </option>
            ))}
        </select>
      </label>
      <label>
        Issue
        <input
          name="title"
          maxLength={120}
          required
          placeholder="Leaking tap"
        />
      </label>
      <label>
        Details
        <textarea name="details" maxLength={1500} rows={3} />
      </label>
      <label>
        Priority
        <select name="priority">
          <option>Normal</option>
          <option>High</option>
          <option>Urgent</option>
        </select>
      </label>
      <button>Create ticket</button>
    </form>
  );
}
