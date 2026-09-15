import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "vite";

test("rate limits mutations per actor and resets in the next window", async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } });
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE request_limits(scope TEXT NOT NULL,actor_key TEXT NOT NULL,window_start INTEGER NOT NULL,request_count INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL,PRIMARY KEY(scope,actor_key))");
    const adapter = { prepare(sql) { return { bind(...args) { return { async first() { return db.prepare(sql).get(...args) || null; } }; } }; } };
    const { enforceRequestLimit, limitedResponse } = await vite.ssrLoadModule("/lib/request-limit.ts");
    const start = Date.parse("2026-09-15T10:00:05Z");
    assert.equal((await enforceRequestLimit(adapter, "POST:/api/orders", "ip:test", 2, 60, start)).allowed, true);
    assert.equal((await enforceRequestLimit(adapter, "POST:/api/orders", "ip:test", 2, 60, start + 1000)).allowed, true);
    const blocked = await enforceRequestLimit(adapter, "POST:/api/orders", "ip:test", 2, 60, start + 2000);
    assert.equal(blocked.allowed, false);
    assert.equal(limitedResponse(blocked.retryAfter).status, 429);
    assert.equal((await enforceRequestLimit(adapter, "POST:/api/orders", "ip:test", 2, 60, start + 60000)).allowed, true);
    assert.equal((await enforceRequestLimit(adapter, "POST:/api/orders", "ip:other", 2, 60, start + 2000)).allowed, true);
  } finally {
    await vite.close();
    db.close();
  }
});
