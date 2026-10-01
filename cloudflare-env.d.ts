// Keep Worker declarations scoped so they do not override browser fetch types.
declare module "cloudflare:workers" {
 export const env: {
  DB: import("./worker-configuration").D1Database;
  MEDIA: import("./lib/worker-bindings").MediaBucket;
 };
}
