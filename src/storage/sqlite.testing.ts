// Test helper: node:sqlite in the shape of a Durable Object's `ctx.storage.sql`.
import { DatabaseSync } from "node:sqlite";
import type { Sql } from "./sqlite.js";

export function nodeSql(db = new DatabaseSync(":memory:")): Sql {
  return {
    exec(query, ...bindings) {
      const stmt = db.prepare(query);
      const läser = /^\s*SELECT\b/i.test(query);
      const rader = läser ? (stmt.all(...bindings) as Record<string, unknown>[]) : (stmt.run(...bindings), []);
      return { toArray: () => rader };
    },
  };
}
