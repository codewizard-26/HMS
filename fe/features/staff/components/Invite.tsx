"use client";
import { useActionState } from "react";
import { invite } from "../actions";
export function Invite() {
  const [state, action, pending] = useActionState<
    { code?: string; error?: string },
    FormData
  >(invite, {});
  return (
    <form action={action}>
      <h3>Invite staff</h3>
      <label>
        Email address
        <input name="email" type="email" required autoComplete="off" />
      </label>
      <label>
        Role
        <select name="role">
          <option value="warden">Warden</option>
          <option value="accountant">Accountant</option>
        </select>
      </label>
      <p>
        Wardens manage stays, tickets and daily operations. Accountants manage
        dues and receipts. Access covers all properties.
      </p>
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
