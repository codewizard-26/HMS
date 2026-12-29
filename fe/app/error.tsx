"use client";
export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <main className="account">
      <section role="alert">
        <h2>Unable to load this page</h2>
        <p>
          Check your connection and try again. If you just submitted a change,
          check its status before submitting again.
        </p>
        <button onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
