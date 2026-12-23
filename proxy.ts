import { NextResponse, type NextRequest } from "next/server";
import { rejectCrossOriginMutation, secureResponse } from "@/lib/http-security";
import { enforceRequestLimit, limitedResponse, mutationLimit } from "@/lib/request-limit";
import { auth } from "@/lib/hostinger/auth";
import { env } from "@/lib/hostinger/bindings";

export async function proxy(request: NextRequest) {
  if (process.env.FURNECTO_RUNTIME !== "hostinger" ||
      !["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    return NextResponse.next();
  }

  const configuredUrl = process.env.AUTH_URL;
  if (!configuredUrl) {
    return secureResponse(request, Response.json({ error: "Site adresi yapılandırılmadı." }, { status: 503 }));
  }

  const rejection = rejectCrossOriginMutation(request, new URL(configuredUrl).origin);
  if (rejection) return secureResponse(request, rejection);

  const pathname = request.nextUrl.pathname;
  if (!pathname.startsWith("/api/") || pathname.startsWith("/api/auth/")) {
    return NextResponse.next();
  }

  const userId = (await auth())?.user?.id;
  const [limit, seconds] = mutationLimit(pathname);
  const actor = userId ? `user:${userId}` : "anonymous";
  const rate = await enforceRequestLimit(env.DB, `${request.method}:${pathname}`, actor, limit, seconds);
  return rate.allowed
    ? NextResponse.next()
    : secureResponse(request, limitedResponse(rate.retryAfter));
}

export const config = {
  matcher: ["/api/:path*", "/signin-with-chatgpt", "/signout-with-chatgpt", "/hostinger-auth/:path*"],
};
