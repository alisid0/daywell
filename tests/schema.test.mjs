// db/schema.ts must describe the same tables as the migrations in drizzle/. The app's queries are written by hand,
// so nothing else would notice the two drifting apart (as they did for migrations 0005 and 0006).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import * as schema from "../db/schema.ts";

test("db/schema.ts matches the tables, columns and indexes the migrations create", t => {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  for (const file of readdirSync(new URL("../drizzle/", import.meta.url)).filter(name => name.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8").replaceAll("--> statement-breakpoint", ""));
  }
  const named = (type, table) => sqlite.prepare("SELECT name FROM sqlite_master WHERE type=? AND name NOT LIKE 'sqlite_%' AND (? IS NULL OR tbl_name=?) ORDER BY name").all(type, table, table).map(row => row.name);
  const tables = Object.values(schema).map(getTableConfig);
  assert.deepEqual(tables.map(table => table.name).sort(), named("table", null));
  for (const table of tables) {
    const migrated = sqlite.prepare(`SELECT name,type,"notnull",pk FROM pragma_table_info('${table.name}') ORDER BY name`).all()
      .map(column => ({ name: column.name, type: column.type.toLowerCase(), notNull: Boolean(column.notnull) || column.pk > 0, primary: column.pk > 0 }));
    const keyed = new Set(table.primaryKeys.flatMap(key => key.columns.map(column => column.name)));
    const described = table.columns.map(column => ({ name: column.name, type: column.getSQLType().toLowerCase(), notNull: column.notNull || column.primary || keyed.has(column.name), primary: column.primary || keyed.has(column.name) }))
      .sort((a, b) => a.name.localeCompare(b.name));
    assert.deepEqual(described, migrated, table.name);
    assert.deepEqual(table.indexes.map(item => item.config.name).sort(), named("index", table.name), `${table.name} indexes`);
  }
});