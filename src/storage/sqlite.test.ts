import { createSqliteStorage } from "./sqlite.js";
import { nodeSql } from "./sqlite.testing.js";
import { storageContract } from "./storage.contract.js";

storageContract("SQLite", async () => {
  const sql = nodeSql();
  return { storage: createSqliteStorage(sql), reopen: () => createSqliteStorage(sql) };
});
