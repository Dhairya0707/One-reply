import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

const migration = readFileSync(new URL("../migrations/0005_webhook_recovery.sql", import.meta.url), "utf8");

describe("additive webhook recovery migration", () => {
  it("upgrades an existing inbox row and supports one active claim", () => {
    const db = new DatabaseSync(":memory:");
    db.exec(`CREATE TABLE webhook_events (
      id TEXT PRIMARY KEY, source TEXT NOT NULL, event_id TEXT NOT NULL,
      event_type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'received',
      attempts INTEGER NOT NULL DEFAULT 1, last_error TEXT, received_at INTEGER NOT NULL DEFAULT (unixepoch()),
      processed_at INTEGER, environment TEXT, business_id TEXT, resource_id TEXT, payload_json TEXT,
      next_attempt_at INTEGER NOT NULL DEFAULT (unixepoch()), UNIQUE(source,event_id)
    );
    INSERT INTO webhook_events(id,source,event_id,event_type,status,payload_json)
      VALUES('evt-row','dodo','evt-row','subscription.active','failed','{}');`);
    db.exec(migration);

    const event = db.prepare("SELECT status,lease_until,lease_token FROM webhook_events WHERE event_id=?").get("evt-row");
    assert.equal(event.status, "failed");
    assert.equal(event.lease_until, 0);
    assert.equal(event.lease_token, null);

    const claim = db.prepare(`UPDATE webhook_events SET status='processing',lease_until=unixepoch()+120,lease_token=?
      WHERE source='dodo' AND event_id=? AND status NOT IN ('processed','ignored')
      AND next_attempt_at<=unixepoch() AND lease_until<unixepoch()`);
    assert.equal(Number(claim.run("worker-a", "evt-row").changes), 1);
    assert.equal(Number(claim.run("worker-b", "evt-row").changes), 0);
    assert.equal(db.prepare("SELECT lease_token FROM webhook_events WHERE event_id=?").get("evt-row").lease_token, "worker-a");
    db.close();
  });
});
