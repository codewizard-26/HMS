// Runtime mappings for the numbered SQL migrations. Database checks and
// triggers are owned by those migrations, including partial uniqueness rules.
import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  boolean,
  bigint,
  date,
  primaryKey,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";
const id = () => uuid("id").defaultRandom().primaryKey();
const time = (name: string) => timestamp(name, { withTimezone: true });
const created = () => time("created_at").notNull().defaultNow();
export const localDay = sql`(now() AT TIME ZONE 'Asia/Kolkata')::date`;
export const organizations = pgTable("organizations", {
  id: id(),
  name: text("name").notNull(),
  createdAt: created(),
  suspendedAt: time("suspended_at"),
  isDemo: boolean("is_demo").notNull().default(false),
});
const org = () =>
  uuid("organization_id")
    .notNull()
    .references(() => organizations.id);
export const properties = pgTable(
  "properties",
  { id: id(), organizationId: org(), name: text("name").notNull() },
  (t) => [unique().on(t.organizationId, t.name)],
);
export const rooms = pgTable(
  "rooms",
  {
    id: id(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id),
    number: text("number").notNull(),
    capacity: integer("capacity").notNull(),
  },
  (t) => [unique().on(t.propertyId, t.number)],
);
const room = () =>
  uuid("room_id")
    .notNull()
    .references(() => rooms.id);
export const stays = pgTable(
  "stays",
  {
    id: id(),
    roomId: room(),
    bed: integer("bed").notNull(),
    resident: text("resident").notNull(),
    arrived: time("arrived").notNull().defaultNow(),
    departed: time("departed"),
  },
  (t) => [
    uniqueIndex("one_active_stay_per_bed")
      .on(t.roomId, t.bed)
      .where(sql`${t.departed} is null`),
  ],
);
const stay = () => uuid("stay_id").references(() => stays.id);
export const accounts = pgTable("accounts", {
  id: id(),
  organizationId: org(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", {
    enum: ["owner", "resident", "warden", "accountant", "super_admin"],
  }).notNull(),
  enabled: boolean("enabled").notNull().default(true),
  stayId: stay().unique(),
  passwordOnly: boolean("password_only").notNull().default(false),
  verifiedAt: time("verified_at"),
});
const account = () =>
  uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" });
export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  accountId: account(),
  expiresAt: time("expires_at").notNull(),
});
export const accountCodes = pgTable(
  "account_codes",
  {
    accountId: account(),
    purpose: text("purpose").notNull(),
    codeHash: text("code_hash").notNull(),
    issuedAt: time("issued_at").notNull().defaultNow(),
    expiresAt: time("expires_at")
      .notNull()
      .default(sql`now()+interval '20 minutes'`),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.purpose] })],
);
export const invites = pgTable(
  "staff_invites",
  {
    id: id(),
    organizationId: org(),
    email: text("email").notNull(),
    role: text("role").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: time("expires_at")
      .notNull()
      .default(sql`now()+interval '24 hours'`),
    stayId: stay(),
  },
  (t) => [unique().on(t.organizationId, t.email)],
);
export const activity = pgTable("activity", {
  id: bigint("id", { mode: "bigint" }).primaryKey().generatedAlwaysAsIdentity(),
  organizationId: org(),
  actor: text("actor").notNull(),
  role: text("role").notNull(),
  action: text("action").notNull(),
  subject: uuid("subject"),
  occurredAt: time("occurred_at").notNull().defaultNow(),
});
export const subscriptions = pgTable("subscription_preferences", {
  organizationId: org().primaryKey(),
  cycle: text("cycle", { enum: ["Annual", "Monthly"] }).notNull(),
  contact: text("contact").notNull(),
  updatedAt: time("updated_at").notNull().defaultNow(),
});
const request = () => uuid("request_id").notNull().unique();
const amount = () => integer("amount").notNull();
const recorded = () => time("recorded_at").notNull().defaultNow();
export const dues = pgTable("dues", {
  id: id(),
  requestId: request(),
  stayId: stay().notNull(),
  description: text("description").notNull(),
  dueOn: date("due_on").notNull(),
  amount: amount(),
  paid: integer("paid").notNull().default(0),
  createdAt: created(),
});
export const receipts = pgTable("receipts", {
  id: id(),
  requestId: request(),
  dueId: uuid("due_id")
    .notNull()
    .references(() => dues.id),
  amount: amount(),
  method: text("method").notNull(),
  reference: text("reference").notNull().default(""),
  recordedAt: recorded(),
});
export const tickets = pgTable("tickets", {
  id: id(),
  roomId: room(),
  stayId: stay(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  details: text("details").notNull(),
  priority: text("priority").notNull(),
  createdAt: created(),
  version: integer("version").notNull().default(0),
});
export const updates = pgTable(
  "ticket_updates",
  {
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => tickets.id),
    version: integer("version").notNull(),
    status: text("status").notNull(),
    assignee: text("assignee").notNull(),
    note: text("note").notNull(),
    author: text("author").notNull(),
    recordedAt: recorded(),
  },
  (t) => [primaryKey({ columns: [t.ticketId, t.version] })],
);
export const visits = pgTable("visits", {
  id: id(),
  stayId: stay().notNull(),
  guest: text("guest").notNull(),
  purpose: text("purpose").notNull(),
  expected: date("expected").notNull(),
  state: text("state").notNull().default("Pending"),
  reviewedBy: text("reviewed_by"),
  enteredAt: time("entered_at"),
  exitedAt: time("exited_at"),
  createdAt: created(),
});
export const attendance = pgTable(
  "attendance",
  {
    stayId: stay().notNull(),
    day: date("day").notNull().default(localDay),
    status: text("status").notNull(),
    recordedBy: text("recorded_by").notNull(),
    recordedAt: recorded(),
  },
  (t) => [primaryKey({ columns: [t.stayId, t.day] })],
);
export const leaveRequests = pgTable("leave_requests", {
  id: id(),
  stayId: stay().notNull(),
  starts: date("starts").notNull(),
  ends: date("ends").notNull(),
  reason: text("reason").notNull(),
  decision: text("decision").notNull().default("Pending"),
  reviewedBy: text("reviewed_by"),
  createdAt: created(),
});
export const leaveDays = pgTable(
  "leave_days",
  {
    stayId: stay().notNull(),
    day: date("day").notNull(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => leaveRequests.id),
  },
  (t) => [primaryKey({ columns: [t.stayId, t.day] })],
);
export const meals = pgTable(
  "meals",
  {
    id: id(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id),
    day: date("day").notNull(),
    slot: text("slot").notNull(),
    menu: text("menu").notNull(),
  },
  (t) => [unique().on(t.propertyId, t.day, t.slot)],
);
export const choices = pgTable(
  "meal_choices",
  {
    mealId: uuid("meal_id")
      .notNull()
      .references(() => meals.id),
    stayId: stay().notNull(),
    choice: text("choice").notNull(),
    changedAt: time("changed_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.mealId, t.stayId] })],
);
