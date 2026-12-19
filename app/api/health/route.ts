import { mistral } from "@/lib/ai";
import { openRedis } from "@/lib/redis";

async function works(check: () => Promise<unknown>): Promise<boolean> {
  try {
    await check();
    return true;
  } catch {
    return false;
  }
}

/** Tells whether the live services answer. Free of charge: it only lists models. */
export async function GET() {
  const [state, ai] = await Promise.all([
    works(async () => {
      const redis = openRedis();
      if (!redis) throw new Error("Not configured");
      await redis.ping();
    }),
    works(() => mistral().models.list()),
  ]);
  // Kept a minute by the host, so that asking often costs our services nothing.
  return Response.json({ state, ai }, { headers: { "Cache-Control": "public, s-maxage=60" } });
}
