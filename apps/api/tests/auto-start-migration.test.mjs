import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

const migration = readFileSync(new URL("../migrations/0006_auto_start_preference.sql", import.meta.url), "utf8");

describe("auto-start preference migration", () => {
  it("preserves existing settings and defaults automatic drafting off", () => {
    const db = new DatabaseSync(":memory:");
    db.exec(`CREATE TABLE user_preferences (
      user_id TEXT PRIMARY KEY,
      tone TEXT NOT NULL DEFAULT 'Friendly',
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    );
    INSERT INTO user_preferences(user_id,tone) VALUES('existing-user','Sharp');`);
    db.exec(migration);

    const existing = db.prepare("SELECT tone,auto_start FROM user_preferences WHERE user_id=?").get("existing-user");
    assert.equal(existing.tone, "Sharp");
    assert.equal(existing.auto_start, 0);

    db.prepare("UPDATE user_preferences SET auto_start=? WHERE user_id=?").run(1, "existing-user");
    assert.equal(db.prepare("SELECT auto_start FROM user_preferences WHERE user_id=?").get("existing-user").auto_start, 1);
    db.close();
  });
});
