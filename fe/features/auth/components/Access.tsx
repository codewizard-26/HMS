import { Building2, ArrowRight } from "lucide-react";
import { access } from "../actions";
export function Access({ signup, error }: { signup: boolean; error?: string }) {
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
        <form action={access}>
          <h2>{signup ? "Create your workspace" : "Welcome back"}</h2>
          <p>
            {signup
              ? "Set up your organization and owner account."
              : "Sign in to manage your hostel."}
          </p>
          {error && (
            <p role="alert">
              {error === "limit"
                ? "Too many attempts. Try again in a minute."
                : error === "login"
                  ? "Incorrect email or password."
                  : error === "account"
                    ? "Unable to create account. Try signing in."
                    : "Check the details and try again."}
            </p>
          )}
          <input
            type="hidden"
            name="mode"
            value={signup ? "signup" : "login"}
          />
          {signup && (
            <label>
              Organization
              <input name="name" required maxLength={80} />
            </label>
          )}
          <label>
            Email address
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              autoComplete={signup ? "new-password" : "current-password"}
              required
            />
            {signup && "Use at least 12 characters."}
          </label>
          <button>
            {signup ? "Create workspace" : "Sign in"}
            <ArrowRight size={18} />
          </button>
          <a href={signup ? "/" : "/?signup=1"}>
            {signup ? "Already registered? Sign in" : "Create a workspace"}
          </a>
        </form>
      </section>
    </main>
  );
}
