import { mistral } from "@/lib/ai";
import { openRedis } from "@/lib/redis";

export const revalidate = 60;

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
  return Response.json({ state, ai });
}
