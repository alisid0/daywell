import { sqliteTable, text, integer, primaryKey, uniqueIndex, index } from "drizzle-orm/sqlite-core";
export const settings = sqliteTable("settings", { userId: text("user_id").primaryKey(), data: text("data").notNull() });
export const entries = sqliteTable("entries", { userId: text("user_id").notNull(), id: text("id").notNull(), kind: text("kind").notNull(), data: text("data").notNull() }, table => [primaryKey({columns:[table.userId,table.id]})]);
// Per-user allowances for voice starts and photo/voice captures, counted in fixed time windows.
export const usageLimits = sqliteTable("usage_limits", { userId: text("user_id").notNull(), feature: text("feature").notNull(), window: integer("window").notNull(), count: integer("count").notNull() }, table => [primaryKey({columns:[table.userId,table.feature]})]);
export const foodSpaces = sqliteTable("food_spaces", {
  userId: text("user_id").primaryKey(), revision: integer("revision").notNull(),
  data: text("data").notNull(), lastWriteId: text("last_write_id").notNull(),
});
export const foodOperations = sqliteTable("food_operations", {
  userId: text("user_id").notNull(), operationId: text("operation_id").notNull(),
  requestHash: text("request_hash").notNull(), revision: integer("revision").notNull(),
  effect: text("effect").notNull(), createdAt: text("created_at").notNull(), undoneBy: text("undone_by"),
}, table => [primaryKey({ columns: [table.userId, table.operationId] }), uniqueIndex("food_operations_user_revision").on(table.userId, table.revision)]);
// Reports of AI-written replies and estimates, kept for 90 days (migration 0005; docs/ai-reports.md).
// The migration also limits source and reason to their allowed values with CHECK constraints.
export const aiReports = sqliteTable("ai_reports", {
  id: text("id").primaryKey().notNull(), userId: text("user_id").notNull(), createdAt: text("created_at").notNull(),
  source: text("source").notNull(), reason: text("reason").notNull(), reply: text("reply").notNull(), note: text("note").notNull().default(""),
}, table => [index("ai_reports_user_created").on(table.userId, table.createdAt), index("ai_reports_created").on(table.createdAt)]);
// Email sign-in for the public app (migration 0006; docs/sign-in.md). Migration 0004 is reserved for account closures.
export const accounts = sqliteTable("accounts", {
  userId: text("user_id").primaryKey().notNull(), email: text("email").notNull().unique(),
  createdAt: text("created_at").notNull(), signedInAt: text("signed_in_at").notNull(),
});
export const signInCodes = sqliteTable("sign_in_codes", {
  emailKey: text("email_key").primaryKey().notNull(), codeHash: text("code_hash").notNull(),
  expiresAt: integer("expires_at").notNull(), attempts: integer("attempts").notNull().default(0),
}, table => [index("sign_in_codes_expires").on(table.expiresAt)]);
export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey().notNull(),
  userId: text("user_id").notNull().references(() => accounts.userId, { onDelete: "cascade" }),
  createdAt: integer("created_at").notNull(), seenAt: integer("seen_at").notNull(), expiresAt: integer("expires_at").notNull(),
}, table => [index("sessions_user").on(table.userId), index("sessions_expires").on(table.expiresAt)]);
