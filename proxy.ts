import { NextResponse, type NextRequest } from "next/server";
import { SPACE_NAME } from "./lib/events";

const READS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Another site may link to ours, never write through a visitor's browser. Browsers always name the origin of a write. */
export function fromAnotherSite(request: Request): boolean {
  if (READS.has(request.method)) return false;
  const origin = request.headers.get("origin");
  if (origin === null) return false;
  return !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host");
}

/** Routes that reach the AI provider. The hackathon is over, so they are closed. */
const AI_ROUTES = ["/api/assistant", "/api/transcribe"];

/** Gives each visitor a demo space. "?demo=stage" joins the shared one. */
export function proxy(request: NextRequest) {
  if (fromAnotherSite(request)) return NextResponse.json({ error: "This request comes from another site." }, { status: 403 });

  const { pathname } = request.nextUrl;
  if (AI_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))) {
    return NextResponse.json({ error: "The demo is closed: the hackathon is over." }, { status: 410 });
  }

  const asked = request.nextUrl.searchParams.get("demo") ?? "";
  const current = request.cookies.get("demo")?.value ?? "";
  const space = [asked, current].find((name) => SPACE_NAME.test(name)) ?? crypto.randomUUID();
  if (space === current) return NextResponse.next();

  request.cookies.set("demo", space);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set("demo", space, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 86_400, path: "/" });
  return response;
}

export const config = { matcher: ["/((?!_next/|.*\\.).*)"] };
