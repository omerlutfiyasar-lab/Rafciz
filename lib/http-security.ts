const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

/** Reject browser mutations initiated by a different origin, including sibling sites. */
export function rejectCrossOriginMutation(request: Request, expectedOrigin = new URL(request.url).origin): Response | null {
  if (safeMethods.has(request.method)) return null;
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if ((origin !== null && origin !== expectedOrigin) ||
      site === "cross-site" || site === "same-site") {
    return Response.json({ error: "Bu işlem yalnızca uygulamanın kendi sayfasından yapılabilir." }, { status: 403 });
  }
  return null;
}

export const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "microphone=(), geolocation=()" },
];

export function secureResponse(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  for (const { key, value } of securityHeaders) headers.set(key, value);
  if (new URL(request.url).pathname.startsWith("/api/")) {
    headers.set("Cache-Control", "private, no-store");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
