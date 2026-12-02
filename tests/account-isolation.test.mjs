// Two accounts must never see or change each other's records (store launch plan, "Before submission", check 3).
// The first tests run the production SQL for two people against SQLite built from the real migrations. The last
// one reads the source, so a new query on a personal table can't ship without naming whose rows it wants.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { saveEntries } from "../db/entry-store.ts";
import { getFoodSpace, saveFoodCommand } from "../db/food-store.ts";
import { readSavedTimer, startSavedTimer } from "../lib/timer-store.ts";
import { saveAiReport } from "../lib/ai-report.ts";

const root = new URL("../", import.meta.url);

function database(t) {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec("PRAGMA foreign_keys=ON");
  for (const file of readdirSync(new URL("drizzle/", root)).filter(name => name.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(new URL(`drizzle/${file}`, root), "utf8").replaceAll("--> statement-breakpoint", ""));
  }
  const prepared = (sql, values = []) => ({
    sql, values,
    bind: (...params) => prepared(sql, params),
    first: async () => sqlite.prepare(sql).get(...values) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...values), success: true }),
    run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }),
  });
  const db = {
    prepare: prepared,
    batch: async statements => {
      sqlite.exec("BEGIN");
      try {
        const result = statements.map(({ sql, values }) => ({ success: true, results: [], meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }));
        sqlite.exec("COMMIT");
        return result;
      } catch (error) { sqlite.exec("ROLLBACK"); throw error; }
    },
  };
  const rows = (table, user) => sqlite.prepare(`SELECT * FROM ${table} WHERE user_id=?`).all(user).map(row => ({ ...row }));
  return { db, rows };
}

const walk = { id: "shared-id", kind: "move", data: { title: "Walk", date: "2026-12-01", minutes: 20 } };
const milk = { id: "milk", kind: "grocery", data: { title: "Milk", quantity: "", done: false } };

test("one account's saved entries can't be read, replaced or removed by another", async t => {
  const { db, rows } = database(t);
  await saveEntries(db, "alice", [walk, milk]);
  assert.deepEqual(rows("entries", "bob"), []);

  // Bob reuses Alice's entry id. He gets his own row; hers keeps its contents.
  await saveEntries(db, "bob", [{ ...walk, data: { ...walk.data, title: "Run", minutes: 5 } }]);
  assert.equal(JSON.parse(rows("entries", "alice").find(row => row.id === "shared-id").data).title, "Walk");
  assert.equal(JSON.parse(rows("entries", "bob")[0].data).title, "Run");

  // Bob removes ids that exist only for Alice, and his own copy of the shared one.
  await saveEntries(db, "bob", [], ["shared-id", "milk"]);
  assert.deepEqual(rows("entries", "bob"), []);
  assert.deepEqual(rows("entries", "alice").map(row => row.id).sort(), ["milk", "shared-id"]);
});

test("food baskets, shopping and undo stay with the account that made them", async t => {
  const { db, rows } = database(t);
  await saveEntries(db, "alice", [milk]);
  await saveFoodCommand(db, "alice", { operationId: "alice-rice", expectedRevision: (await getFoodSpace(db, "alice")).revision,
    action: { type: "stock.set", item: { id: "rice", ingredient: "Rice", quantity: 500, unit: "g" } } });
  const alice = await getFoodSpace(db, "alice");
  assert.equal(alice.state.stock.length, 1);
  assert.equal(alice.state.shopping.some(item => item.title === "Milk"), true);

  const bob = await getFoodSpace(db, "bob");
  assert.equal(bob.revision, 0);
  assert.deepEqual(bob.state.stock, []);
  assert.deepEqual(bob.state.shopping, []);
  assert.deepEqual(bob.recentActions, []);

  // Bob can't undo Alice's change, even with its exact reference.
  await assert.rejects(saveFoodCommand(db, "bob", { operationId: "bob-undo", expectedRevision: 0, action: { type: "undo", operationId: "alice-rice" } }), /unavailable or has already been undone/);
  // The same reference used by Bob is his own first save, not a replay of hers.
  const own = await saveFoodCommand(db, "bob", { operationId: "alice-rice", expectedRevision: 0,
    action: { type: "stock.set", item: { id: "rice", ingredient: "Lentil", quantity: 1, unit: "kg" } } });
  assert.equal(own.replayed, false);
  assert.equal((await getFoodSpace(db, "alice")).state.stock[0].ingredient, "rice");
  assert.equal((await getFoodSpace(db, "bob")).state.stock[0].ingredient, "lentil");
  assert.equal(rows("food_operations", "alice").length, 1);
  assert.equal(rows("food_operations", "bob").length, 1);
});

test("timers and AI reports are counted and kept per account", async t => {
  const { db, rows } = database(t);
  const input = { confirmationId: "750e8400-e29b-41d4-a716-446655440000", version: null, title: "Reading", minutes: 30, companion: "tock" };
  const saved = await startSavedTimer(db, "alice", input, 1000);
  assert.equal(saved.conflict, false);
  assert.equal((await readSavedTimer(db, "bob")).timer, null);
  // Bob starting his own timer neither conflicts with Alice's nor replaces it.
  const other = await startSavedTimer(db, "bob", { ...input, confirmationId: "850e8400-e29b-41d4-a716-446655440000", title: "Stretch" }, 2000);
  assert.equal(other.conflict, false);
  assert.equal((await readSavedTimer(db, "alice")).timer.title, "Reading");

  const report = { source: "conversation", reason: "wrong", reply: "An AI reply", note: "" };
  for (let n = 0; n < 20; n++) assert.equal(await saveAiReport(db, "alice", report, 5000 + n), true);
  assert.equal(await saveAiReport(db, "alice", report, 6000), false);
  // Alice reaching her daily maximum doesn't use up Bob's.
  assert.equal(await saveAiReport(db, "bob", report, 6000), true);
  assert.equal(rows("ai_reports", "alice").length, 20);
  assert.equal(rows("ai_reports", "bob").length, 1);
});

test("every query on a personal table names the account it belongs to", () => {
  const personal = ["entries", "settings", "food_spaces", "food_operations"];
  const touches = new RegExp(`\\b(?:FROM|INTO|UPDATE)\\s+(?:${personal.join("|")})\\b`, "g");
  const files = ["app", "db", "lib", "build"].flatMap(folder => readdirSync(new URL(`${folder}/`, root), { recursive: true })
    .filter(name => /\.(?:ts|tsx|mjs)$/.test(name)).map(name => `${folder}/${String(name).replaceAll("\\", "/")}`));
  let found = 0;
  for (const file of files) {
    for (const [index, line] of readFileSync(new URL(file, root), "utf8").split("\n").entries()) {
      const statements = line.match(touches)?.length ?? 0;
      if (!statements) continue;
      found += statements;
      const scoped = line.match(/\buser_id\b/g)?.length ?? 0;
      assert.ok(scoped >= statements, `${file}:${index + 1} reads or writes a personal table without user_id for each statement`);
    }
  }
  // If the queries move or change shape, this check must be updated rather than quietly matching nothing.
  assert.ok(found >= 25, `expected to find the app's personal-table queries, found ${found}`);
});
