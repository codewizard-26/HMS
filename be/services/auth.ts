import { and, eq, gt, sql } from "drizzle-orm";
import { accounts, organizations, sessions } from "../db/schema.js";
import { activeAccount, platformGrant } from "../db/scope.js";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db, atomic } from "../lib/db.js";

const derive = promisify(scrypt);
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await derive(password, salt, 64)) as Buffer;
  return salt + ":" + key.toString("hex");
}

export async function register(
  name: string,
  email: string,
  password: string,
  passwordOnly: boolean,
) {
  const passwordHash = await hashPassword(password);
  return atomic(async () => {
    const [org] = await db()
      .insert(organizations)
      .values({ name })
      .returning({ id: organizations.id });
    const [owner] = await db()
      .insert(accounts)
      .values({
        organizationId: org.id,
        email,
        passwordHash,
        passwordOnly,
        role: "owner",
      })
      .returning({ id: accounts.id });
    return owner.id;
  });
}
export async function authenticate(email: string, password: string) {
  const [user] = await db()
    .select({
      id: accounts.id,
      role: accounts.role,
      passwordHash: accounts.passwordHash,
      verifiedAt: accounts.verifiedAt,
      passwordOnly: accounts.passwordOnly,
    })
    .from(accounts)
    .innerJoin(organizations, eq(organizations.id, accounts.organizationId))
    .where(and(eq(accounts.email, email), activeAccount()));
  const [salt, hash] = user?.passwordHash.split(":") ?? ["missing", ""];
  const key = (await derive(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash ?? "", "hex");
  return user &&
    expected.length === key.length &&
    timingSafeEqual(key, expected)
    ? {
        id: user.id,
        role: user.role,
        verified: Boolean(user.verifiedAt),
        passwordOnly: user.passwordOnly,
      }
    : null;
}
export async function startSession(id: string) {
  const token = randomBytes(32).toString("hex");
  await db()
    .insert(sessions)
    .values({
      tokenHash: digest(token),
      accountId: id,
      expiresAt: sql`now()+interval '7 days'`,
    });
  return token;
}
export function sessionQuery(token: string, verifiedOnly = false) {
  return db()
    .select({
      org: sql<string>`${organizations.id}`.as("org"),
      platform: platformGrant().as("platform"),
      name: organizations.name,
      email: accounts.email,
      role: accounts.role,
      stayId: accounts.stayId,
    })
    .from(sessions)
    .innerJoin(accounts, eq(accounts.id, sessions.accountId))
    .innerJoin(organizations, eq(organizations.id, accounts.organizationId))
    .where(
      and(
        activeAccount(),
        eq(sessions.tokenHash, digest(token)),
        gt(sessions.expiresAt, sql`now()`),
        verifiedOnly
          ? sql`${accounts.verifiedAt} IS NOT NULL`
          : sql`(${accounts.verifiedAt} IS NOT NULL OR ${accounts.passwordOnly})`,
      ),
    );
}
export async function currentUser(token: string, verifiedOnly = false) {
  if (!token) return null;
  const [user] = await sessionQuery(token, verifiedOnly);
  return user ?? null;
}
export async function endSession(token: string) {
  if (token)
    await db()
      .delete(sessions)
      .where(eq(sessions.tokenHash, digest(token)));
}
