"use client";
import { Spinner } from "../../loading/Spinner";
import { useActionState } from "react";
import { submitCode, type CodeState } from "../recovery";
export function AccountForm({ purpose }: { purpose: "verify" | "reset" }) {
  const [state, action, pending] = useActionState<CodeState, FormData>(
    submitCode,
    {},
  );
  const verify = purpose === "verify";
  const submitLabel = !state.email
    ? "Send code"
    : verify
      ? "Verify email"
      : "Update password";
  return (
    <section>
      <h2>{verify ? "Verify your email" : "Reset your password"}</h2>
      <p>
        {state.email
          ? "If eligible, you’ll receive a code valid for 20 minutes. Check your inbox and spam folder."
          : verify
            ? "Verify your address before signing in."
            : "Enter the email address you use for Haven."}
      </p>
      {state.error && <p role="alert">{state.error}</p>}
      {/* Autofill extensions can annotate these controls before hydration. */}
      <form action={action}>
        <input type="hidden" name="purpose" value={purpose} />
        <label>
          Email address
          <input
            suppressHydrationWarning
            name="email"
            type="email"
            autoComplete="email"
            required
            readOnly={!!state.email}
            defaultValue={state.email}
            key={state.email ?? "new"}
          />
        </label>
        {state.email && (
          <>
            <label>
              One-time code
              <input
                suppressHydrationWarning
                name="code"
                autoComplete="one-time-code"
                required
                spellCheck={false}
              />
            </label>
            {!verify && (
              <label>
                New password
                <input
                  suppressHydrationWarning
                  type="password"
                  autoComplete="new-password"
                  name="password"
                  required
                  minLength={12}
                  maxLength={128}
                />
                Use at least 12 characters.
              </label>
            )}
          </>
        )}
        <button
          suppressHydrationWarning
          disabled={pending}
          aria-live="polite"
          name="intent"
          value={state.email ? "confirm" : "request"}
        >
          {pending ? (
            <>
              <Spinner />
              {state.email ? "Checking code…" : "Sending code…"}
            </>
          ) : (
            submitLabel
          )}
        </button>
        {state.email && (
          <a href={"/account?purpose=" + purpose}>
            Start over or resend after one minute
          </a>
        )}
        <a href="/">Back to sign in</a>
      </form>
    </section>
  );
}
