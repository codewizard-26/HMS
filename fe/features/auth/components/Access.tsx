import { Suspense } from "react";
import { emailRecoveryEnabled } from "../../../lib/api";
import { AccessButton } from "./AccessButton";
import { Building2 } from "lucide-react";
import { access } from "../actions";
async function RecoveryLink() {
  return (await emailRecoveryEnabled()) ? (
    <a href="/account">Forgot password?</a>
  ) : null;
}

export function Access({
  done,
  join,
  signup,
  error,
}: {
  done?: string;
  join: boolean;
  signup: boolean;
  error?: string;
}) {
  return (
    <main className="entry">
      <section className="cover">
        <strong>
          <Building2 /> Haven
        </strong>
        <div>
          <small>HOSTEL MANAGEMENT</small>
          <h1>
            Every room.
            <br />
            One place.
          </h1>
        </div>
        <div className="building" aria-hidden>
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </section>
      <section className="access">
        {/* Autofill extensions can annotate these controls before hydration. */}
        <form action={access}>
          <h2>
            {join
              ? "Join your team"
              : signup
                ? "Create your workspace"
                : "Welcome back"}
          </h2>
          <p>
            {join
              ? "Use the email address and invite code provided by your organization."
              : signup
                ? "Set up your organization and owner account."
                : "Sign in to manage your hostel."}
          </p>
          {done && (
            <p role="status">
              {done === "verify"
                ? "Email verified. Sign in to continue."
                : "Password updated. Sign in with your new password."}
            </p>
          )}
          {error && (
            <p role="alert">
              {error === "verification"
                ? "Email verification is currently unavailable. Contact your administrator."
                : error === "unavailable"
                  ? "The sign-in service is unavailable. Please try again shortly."
                  : error === "limit"
                    ? "Too many attempts. Try again in a minute."
                    : error === "login"
                      ? "Incorrect email or password."
                      : error === "account"
                        ? "Unable to create account. Try signing in."
                        : join
                          ? "Check your email, password and invitation code."
                          : "Check the details and try again."}
            </p>
          )}
          <input
            type="hidden"
            name="mode"
            value={join ? "join" : signup ? "signup" : "login"}
          />
          {join && (
            <label>
              Invite code
              <input
                suppressHydrationWarning
                name="code"
                autoComplete="off"
                required
              />
            </label>
          )}
          {signup && (
            <label>
              Organization
              <input
                suppressHydrationWarning
                name="name"
                required
                maxLength={80}
              />
            </label>
          )}
          <label>
            Email address
            <input
              suppressHydrationWarning
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              suppressHydrationWarning
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              autoComplete={
                join || signup ? "new-password" : "current-password"
              }
              required
            />
            {(join || signup) && "Use at least 12 characters."}
          </label>
          <AccessButton
            label={
              join ? "Join workspace" : signup ? "Create workspace" : "Sign in"
            }
            busy={
              join ? "Joining…" : signup ? "Creating workspace…" : "Signing in…"
            }
          />
          <a href={join || signup ? "/" : "/?signup=1"}>
            {join || signup
              ? "Already registered? Sign in"
              : "Create a workspace"}
          </a>
          {!signup && !join && (
            <Suspense fallback={null}>
              <RecoveryLink />
            </Suspense>
          )}
          {!signup && !join && <a href="/?join=1">Join with an invite code</a>}
        </form>
      </section>
    </main>
  );
}
