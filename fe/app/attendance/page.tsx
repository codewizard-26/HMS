import { read } from "../../lib/read";
import { Shell } from "../../features/workspace/components/Shell";
import {
  Register,
  type Attendance,
} from "../../features/attendance/components/Register";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await read<Attendance>("attendance");
  return (
    <Shell path="/attendance" name={user.name} role={user.role}>
      <Register error={(await searchParams).error} data={user} />
    </Shell>
  );
}
