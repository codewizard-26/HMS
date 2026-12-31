import { useRef, useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { provisionOwner } from "../actions";
import type { Organization } from "../types";

export function OwnerInvite({
  organization,
  onDone,
}: {
  organization?: Organization;
  onDone: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [invite, setInvite] = useState<{
    org: string;
    email: string;
    code: string;
  } | null>(null);
  const title = organization ? "Replace owner invite" : "New organization";
  function close() {
    if (pending) return;
    dialog.current?.close();
    if (invite) onDone(invite.org);
    setInvite(null);
    setError("");
  }
  return (
    <>
      <button
        className={organization ? "pa-secondary" : undefined}
        onClick={() => dialog.current?.showModal()}
      >
        {!organization && <Plus size={17} />}
        {title}
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {invite ? (
          <div className="pa-provision">
            <h2>Owner invitation ready</h2>
            <p>
              Share this code privately with <strong>{invite.email}</strong>. It
              expires in 24 hours and is shown only once.
            </p>
            <label>
              Invite code
              <input
                readOnly
                value={invite.code}
                onFocus={(e) => e.currentTarget.select()}
              />
            </label>
            <p>
              On the sign-in page, choose “Join with an invite code” to set the
              owner password.
            </p>
            <div className="pa-row">
              <button
                className="pa-secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(invite.code);
                    setError("Code copied.");
                  } catch {
                    setError("Select the code and copy it manually.");
                  }
                }}
              >
                Copy code
              </button>
              <button onClick={close}>Done</button>
            </div>
          </div>
        ) : (
          <form
            className="pa-provision"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const email = String(data.get("email")).trim();
              setError("");
              start(async () => {
                try {
                  const result = await provisionOwner(
                    organization
                      ? { org: organization.id, email }
                      : { name: String(data.get("name")).trim(), email },
                  );
                  if ("error" in result) setError(result.error);
                  else setInvite(result);
                } catch {
                  setError(
                    "Refresh the directory to check whether the invitation was created.",
                  );
                }
              });
            }}
          >
            <h2>{title}</h2>
            {organization ? (
              <p>This invalidates the previous code for {organization.name}.</p>
            ) : (
              <label>
                Organization name
                <input name="name" required maxLength={80} autoComplete="off" />
              </label>
            )}
            <label>
              Owner email
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                defaultValue={organization?.pendingOwner ?? ""}
                autoComplete="off"
              />
            </label>
            <p>You’ll receive a one-time code to share with the owner.</p>
            <div className="pa-row">
              <button
                type="button"
                className="pa-secondary"
                disabled={pending}
                onClick={close}
              >
                Cancel
              </button>
              <button disabled={pending}>
                {pending
                  ? "Saving…"
                  : organization
                    ? "Replace code"
                    : "Create organization"}
              </button>
            </div>
          </form>
        )}
        {error && <p role="status">{error}</p>}
      </dialog>
    </>
  );
}
