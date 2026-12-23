import { handlers } from "@/lib/hostinger/auth";

export function GET(request: Parameters<typeof handlers.GET>[0]) {
  return process.env.FURNECTO_RUNTIME === "hostinger"
    ? handlers.GET(request)
    : new Response(null, { status: 404 });
}

export function POST(request: Parameters<typeof handlers.POST>[0]) {
  return process.env.FURNECTO_RUNTIME === "hostinger"
    ? handlers.POST(request)
    : new Response(null, { status: 404 });
}
