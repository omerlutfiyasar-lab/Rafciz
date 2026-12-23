import type { NextConfig } from "next";
import { securityHeaders } from "./lib/http-security";

const nextConfig: NextConfig = process.env.FURNECTO_RUNTIME === "hostinger"
  ? {
      turbopack: {
        resolveAlias: {
          "cloudflare:workers": "./lib/hostinger/bindings.ts",
        },
      },
      async headers() {
        return [
          { source: "/:path*", headers: securityHeaders },
          { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
        ];
      },
      async rewrites() {
        return [
          { source: "/signin-with-chatgpt", destination: "/hostinger-auth/sign-in" },
          { source: "/signout-with-chatgpt", destination: "/hostinger-auth/sign-out" },
        ];
      },
      outputFileTracingIncludes: { "/*": ["./drizzle/*.sql"] },
    }
  : {};

export default nextConfig;
