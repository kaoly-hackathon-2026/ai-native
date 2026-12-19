import { NextResponse, type NextRequest } from "next/server";
import { SPACE_NAME } from "./lib/events";

/** Gives each visitor a demo space. "?demo=stage" joins the shared one. */
export function proxy(request: NextRequest) {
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
