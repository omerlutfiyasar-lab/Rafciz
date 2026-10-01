import type {D1Database,R2Bucket} from "../worker-configuration";
/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { rejectCrossOriginMutation, secureResponse } from "../lib/http-security";
import { enforceRequestLimit, limitedResponse, requestActor } from "../lib/request-limit";

interface Env {
  ASSETS: {fetch(request:Request):Promise<Response>};
  DB: D1Database;
  MEDIA: R2Bucket;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const rejection = rejectCrossOriginMutation(request);
    if (rejection) return secureResponse(request, rejection);

    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
      const policies: Record<string, [number, number]> = {
        "/api/membership": [5, 3600],
        "/api/verification": [30, 60],
        "/api/orders": [10, 3600],
        "/api/social": [90, 60],
        "/api/jobs": [45, 60],
        "/api/customer-projects": [30, 60],
        "/api/designs": [30, 60],
      };
      const [limit, seconds] = policies[url.pathname] || [120, 60];
      const userId = request.headers.get("oai-authenticated-user-id") || undefined;
      const actor = await requestActor(request, userId);
      const rate = await enforceRequestLimit(env.DB, `${request.method}:${url.pathname}`, actor, limit, seconds);
      if (!rate.allowed) return secureResponse(request, limitedResponse(rate.retryAfter));
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    return secureResponse(request, await handler.fetch(request, env, ctx));
  },
};

export default worker;
