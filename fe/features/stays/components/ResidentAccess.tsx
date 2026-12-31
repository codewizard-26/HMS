import { useActionState, useState } from "react";
import { onboard, cancelInvite, changeAccess, type Result } from "../actions";
import type { Stay } from "../data";

export function ResidentAccess({
  stay,
  initial,
}: {
  stay: Stay;
  initial?: Result;
}) {
  const [result, submit, pending] = useActionState(onboard, {});
  const [copied, setCopied] = useState("");
  const invite = stay.inviteId === result.inviteId ? result : initial;
  const code =
    stay.inviteId && invite?.inviteId === stay.inviteId ? invite.code : null;
  return (
    <div className="resident-login">
      {stay.accountId ? (
        <form action={changeAccess}>
          <span>
            {stay.email} · {stay.enabled ? "Active" : "Disabled"}
          </span>
          <input type="hidden" name="id" value={stay.accountId} />
          <input type="hidden" name="enabled" value={String(!stay.enabled)} />
          <button>{stay.enabled ? "Disable access" : "Enable access"}</button>
        </form>
      ) : (
        <>
          {stay.inviteId && (
            <form action={cancelInvite}>
              <span>Invited · {stay.email}</span>
              <input type="hidden" name="id" value={stay.inviteId} />
              <button>Cancel invite</button>
            </form>
          )}
          {code && (
            <div role="status">
              <p>
                Share privately with {stay.resident}. Choose “Join with an
                invite code” and use {stay.email} to set a password within 24
                hours.
              </p>
              <input
                aria-label="One-time invite code"
                readOnly
                value={code}
                onFocus={(e) => e.currentTarget.select()}
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(code);
                    setCopied(code);
                  } catch {
                    setCopied("manual");
                  }
                }}
              >
                {copied === code
                  ? "Copied"
                  : copied === "manual"
                    ? "Select and copy manually"
                    : "Copy code"}
              </button>
            </div>
          )}
          <details key={stay.inviteId ?? "new"}>
            <summary>
              {stay.inviteId ? "Replace invite" : "Invite resident"}
            </summary>
            <form action={submit}>
              <input type="hidden" name="stayId" value={stay.id} />
              <label>
                Resident email
                <input
                  type="email"
                  name="email"
                  defaultValue={stay.email ?? ""}
                  required
                  maxLength={254}
                  autoComplete="off"
                />
              </label>
              <button disabled={pending}>
                {pending
                  ? "Creating…"
                  : stay.inviteId
                    ? "Replace code"
                    : "Create invite"}
              </button>
            </form>
          </details>
          {result.error && <p role="alert">{result.error}</p>}
        </>
      )}
    </div>
  );
}
