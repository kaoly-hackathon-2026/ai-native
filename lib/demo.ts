import "server-only";
import { cookies } from "next/headers";
import { SPACE_NAME } from "./events";

/** The visitor's demo space, set by proxy.ts. */
export async function demoSpace(): Promise<string> {
  const value = (await cookies()).get("demo")?.value ?? "";
  if (!SPACE_NAME.test(value)) throw new Error("Missing demo space");
  return value;
}
