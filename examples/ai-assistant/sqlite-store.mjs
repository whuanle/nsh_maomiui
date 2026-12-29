// Node host adapter. Keep the database in the application's private directory.
import { DatabaseSync } from "node:sqlite";

export function sqliteStore(path) {
  const db = new DatabaseSync(path);
  db.exec("CREATE TABLE IF NOT EXISTS agent_state (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  const get = db.prepare("SELECT value FROM agent_state WHERE key=?");
  const put = db.prepare(
    "INSERT INTO agent_state (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
  );
  const remove = db.prepare("DELETE FROM agent_state WHERE key=?");
  const keys = db.prepare("SELECT key FROM agent_state WHERE key>=? AND key<? ORDER BY key");
  return {
    async read(key) {
      return get.get(key)?.value ?? null;
    },
    async write(key, value) {
      put.run(key, value);
    },
    async remove(key) {
      remove.run(key);
    },
    async keys(prefix) {
      return keys.all(prefix, prefix + "\uffff").map((r) => r.key);
    },
    close() {
      db.close();
    },
  };
}
