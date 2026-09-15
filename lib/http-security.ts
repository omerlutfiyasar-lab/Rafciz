const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

/** Reject browser mutations initiated by a different origin, including sibling sites. */
export function rejectCrossOriginMutation(request: Request): Response | null {
  if (safeMethods.has(request.method)) return null;
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if ((origin !== null && origin !== new URL(request.url).origin) ||
      site === "cross-site" || site === "same-site") {
    return Response.json({ error: "Bu işlem yalnızca uygulamanın kendi sayfasından yapılabilir." }, { status: 403 });
  }
  return null;
}

export function secureResponse(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Camera remains available for the room-photo workflow.
  headers.set("Permissions-Policy", "microphone=(), geolocation=()");
  if (new URL(request.url).pathname.startsWith("/api/")) {
    headers.set("Cache-Control", "private, no-store");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
