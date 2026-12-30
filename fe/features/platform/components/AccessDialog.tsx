import { useEffect, useRef, useState, useTransition } from "react";
import { X, Trash2, LogOut, ShieldCheck } from "lucide-react";
import { manage } from "../actions";
import type { Member, Organization, Change } from "../types";

type Props = {
  organization: Organization;
  member: Member | null;
  onClose: (message?: string) => void;
};
export function AccessDialog({ organization, member, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const org = organization.id;
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  function submit(change: Change, message: string) {
    setError(null);
    start(async () => {
      try {
        const failed = await manage(change);
        if (failed) setError(failed);
        else onClose(message);
      } catch {
        setError(
          "Connection interrupted. Refresh to check the current status.",
        );
      }
    });
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="manage-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <div className="pa-row">
        <h2 id="manage-title">
          {deleting
            ? "Delete account?"
            : member
              ? "Manage account"
              : organization.suspended
                ? "Restore organization?"
                : "Suspend organization?"}
        </h2>
        <button
          className="pa-plain"
          aria-label="Close"
          disabled={pending}
          onClick={() => onClose()}
        >
          <X size={18} />
        </button>
      </div>
      <p className="pa-target">{member?.email ?? organization.name}</p>
      <fieldset disabled={pending}>
        {member ? (
          deleting ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (confirmation === member.email)
                  submit(
                    {
                      action: "delete",
                      org,
                      id: member.id,
                      email: confirmation,
                    },
                    "Account deleted.",
                  );
              }}
            >
              <p>
                This permanently deletes the login and signs out all devices.
                Stay and payment records will remain.
              </p>
              <label>
                Type the email above to confirm
                <input
                  autoComplete="off"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  required
                />
              </label>
              <button
                className="pa-danger"
                disabled={confirmation !== member.email}
              >
                Delete account permanently
              </button>
            </form>
          ) : (
            <>
              <p>
                Signing out ends all sessions and cancels recovery codes. The
                user can sign in again.
              </p>
              <button
                className="pa-secondary"
                onClick={() =>
                  submit(
                    { action: "revoke", org, id: member.id },
                    "Sessions revoked.",
                  )
                }
              >
                <LogOut size={16} />
                Sign out all devices
              </button>
              {member.role === "owner" ? (
                <p>
                  Owner logins are protected. You can suspend the whole
                  organization from its overview.
                </p>
              ) : (
                <>
                  <p>
                    {member.enabled
                      ? "Disabling access also signs the user out. You can restore access later."
                      : "Enabling access allows sign-in when the organization and any linked stay are active."}
                  </p>
                  <button
                    onClick={() =>
                      submit(
                        {
                          action: member.enabled ? "disable" : "enable",
                          id: member.id,
                          org,
                        },
                        member.enabled
                          ? "Account disabled."
                          : "Account enabled.",
                      )
                    }
                  >
                    <ShieldCheck size={16} />
                    {member.enabled ? "Disable access" : "Enable access"}
                  </button>
                  <button
                    className="pa-danger-outline"
                    onClick={() => {
                      setError(null);
                      setDeleting(true);
                    }}
                  >
                    <Trash2 size={16} />
                    Delete account
                  </button>
                </>
              )}
            </>
          )
        ) : (
          <>
            <p>
              {organization.suspended
                ? "Enabled users can sign in again. Previous sessions remain closed."
                : "Everyone in this organization except the platform admin will be signed out and blocked from signing in until access is restored. Records will remain intact."}
            </p>
            <button
              className={organization.suspended ? "" : "pa-danger"}
              onClick={() =>
                submit(
                  {
                    action: organization.suspended ? "restore" : "suspend",
                    org,
                  },
                  organization.suspended
                    ? "Organization restored."
                    : "Organization suspended.",
                )
              }
            >
              {organization.suspended
                ? "Restore organization"
                : "Suspend organization"}
            </button>
          </>
        )}
        <button className="pa-plain" onClick={() => onClose()}>
          Cancel
        </button>
      </fieldset>
      {pending && <p role="status">Saving changes…</p>}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
