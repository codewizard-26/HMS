"use client";
import { useActionState, useState } from "react";
import { invite } from "../actions";
export function Invite({ stays }: { stays: { id: string; label: string }[] }) {
  const [role, setRole] = useState("warden");
  const [state, action, pending] = useActionState<
    { code?: string; error?: string },
    FormData
  >(invite, {});
  return (
    <form action={action}>
      <h3>Invite a member</h3>
      <label>
        Email address
        <input name="email" type="email" required autoComplete="off" />
      </label>
      <label>
        Role
        <select
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="warden">Warden</option>
          <option value="accountant">Accountant</option>
          <option value="resident">Resident</option>
        </select>
      </label>
      {role === "resident" ? (
        <>
          <label>
            Active stay
            <select name="stayId" required defaultValue="">
              <option disabled value="">
                Select a resident
              </option>
              {stays.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <p>
            Access ends at checkout. Verify the email and bed before sharing.
          </p>
        </>
      ) : (
        <p>
          Wardens manage stays, tickets and daily operations. Accountants manage
          dues and receipts. Access covers all properties.
        </p>
      )}
      <button disabled={pending}>
        {pending ? "Creating…" : "Create invite"}
      </button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.code && (
        <div role="status">
          <b>One-time code</b>
          <p>
            Share privately with the invitee. They can join from the sign-in
            page within 24 hours.
          </p>
          <code>{state.code}</code>
        </div>
      )}
    </form>
  );
}
