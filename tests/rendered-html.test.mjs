import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("declares Furnecto page metadata", async () => {
  // The built Worker imports Cloudflare-only modules and cannot be loaded by
  // Node's module loader. Runtime Worker coverage belongs in a Wrangler test;
  // keep this portable test focused on the metadata source it is meant to guard.
  const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");

  assert.match(layout, /title:\s*["']Furnecto/);
  assert.match(layout, /description:\s*["']Ölçünü gir/);
  assert.match(layout, /lang=["']tr["']/);
});
