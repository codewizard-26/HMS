import { and, eq } from "drizzle-orm";
import { accounts, organizations } from "../db/schema.js";
import { db } from "../lib/db.js";

export async function overview(org: string) {
  return db()
    .select({
      email: accounts.email,
      role: accounts.role,
      enabled: accounts.enabled,
    })
    .from(accounts)
    .innerJoin(organizations, eq(accounts.organizationId, organizations.id))
    .where(and(eq(organizations.id, org), eq(organizations.isDemo, true)))
    .orderBy(accounts.role);
}
