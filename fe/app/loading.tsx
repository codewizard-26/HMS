export default function Loading() {
  return (
    <div
      role="status"
      style={{ padding: "12vh 6vw", maxWidth: 1200, margin: "auto" }}
    >
      <p>Loading workspace…</p>
      <progress
        aria-label="Loading workspace"
        style={{ accentColor: "#14624f", width: "100%" }}
      />
    </div>
  );
}
