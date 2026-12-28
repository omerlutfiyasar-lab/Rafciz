import { resolve } from "node:path";
import type { NextConfig } from "next";
import { securityHeaders } from "./lib/http-security";

const nextConfig: NextConfig = process.env.FURNECTO_RUNTIME === "hostinger"
  ? {
      experimental: { cpus: 2 },
      webpack(config, { webpack }) {
        config.plugins.push(new webpack.NormalModuleReplacementPlugin(
          /^cloudflare:workers$/,
          resolve(process.cwd(), "lib/hostinger/bindings.ts"),
        ));
        return config;
      },
      async headers() {
        return [
          { source: "/:path*", headers: securityHeaders },
          { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
        ];
      },
      async redirects() {
        // Keep Google cookies, callback origin and mutation checks on one hostname.
        return process.env.AUTH_URL?.replace(/\/$/, "") === "https://furnecto.com"
          ? [{ source: "/:path*", has: [{ type: "host", value: "www.furnecto.com" }],
               destination: "https://furnecto.com/:path*", permanent: false }]
          : [];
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
