import "server-only";
import { AiUnavailable } from "@/lib/ai";

/** Any failure of the provider (network, timeout, refusal) becomes the one error the routes know how to explain. */
export async function reach<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (cause) {
    if (cause instanceof AiUnavailable) throw cause;
    throw new AiUnavailable("The provider did not answer", { cause });
  }
}
