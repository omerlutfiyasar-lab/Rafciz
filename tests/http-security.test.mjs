import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("blocks foreign browser writes and prevents caching private API responses", async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true } });
  try {
    const { rejectCrossOriginMutation, secureResponse } = await vite.ssrLoadModule("/lib/http-security.ts");
    const url = "https://furnecto.example/api/designs";
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      assert.equal(rejectCrossOriginMutation(new Request(url, { method, headers: { origin: "https://evil.example" } }))?.status, 403);
      assert.equal(rejectCrossOriginMutation(new Request(url, { method, headers: { origin: "null" } }))?.status, 403);
      assert.equal(rejectCrossOriginMutation(new Request(url, { method, headers: { "sec-fetch-site": "same-site" } }))?.status, 403);
      assert.equal(rejectCrossOriginMutation(new Request(url, { method, headers: { origin: "https://furnecto.example", "sec-fetch-site": "same-origin" } })), null);
    }
    assert.equal(rejectCrossOriginMutation(new Request(url)), null);
    const response = secureResponse(new Request(url), Response.json({ ok: true }, { status: 201 }));
    assert.equal(response.status, 201);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(await response.json(), { ok: true });
  } finally { await vite.close(); }
});
