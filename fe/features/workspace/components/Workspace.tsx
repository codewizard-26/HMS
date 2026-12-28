import { logout } from "../../auth/actions";
export function Workspace({ name }: { name: string }) {
  return (
    <main>
      <h1>{name}</h1>
      <form action={logout}>
        <button>Sign out</button>
      </form>
    </main>
  );
}
