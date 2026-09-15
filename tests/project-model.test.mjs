import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({ appType: "custom", configFile: false, root, resolve: { alias: { "@": root } }, server: { middlewareMode: true } });

test("versions new design records and reads legacy records", async (t) => {
  t.after(() => vite.close());
  const { PROJECT_SCHEMA_VERSION, serializeProject, deserializeProject } = await vite.ssrLoadModule("/lib/project-model.ts");
  const design = { w: 90, h: 240 };
  assert.deepEqual(serializeProject(design), { version: PROJECT_SCHEMA_VERSION, data: design });
  assert.deepEqual(deserializeProject({ version: 1, data: design }), { version: 1, data: design });
  assert.deepEqual(deserializeProject(design), { version: 0, data: design });
});
