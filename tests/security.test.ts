import { describe, expect, it } from "vitest";
import { BodyTooLarge, readJson } from "@/lib/body";
import { fromAnotherSite } from "@/proxy";

const request = (method: string, origin?: string) => new Request("https://coldflow.test/api/events", { method, headers: { host: "coldflow.test", ...(origin ? { origin } : {}) } });

describe("writes from another site", () => {
  it("are refused", () => {
    expect(fromAnotherSite(request("POST", "https://elsewhere.test"))).toBe(true);
    expect(fromAnotherSite(request("DELETE", "null"))).toBe(true);
  });
  it("leave our own pages, plain tools and links alone", () => {
    expect(fromAnotherSite(request("POST", "https://coldflow.test"))).toBe(false);
    expect(fromAnotherSite(request("POST"))).toBe(false);
    expect(fromAnotherSite(request("GET", "https://elsewhere.test"))).toBe(false);
  });
});

describe("a request's body", () => {
  const send = (body: string) => new Request("https://coldflow.test", { method: "POST", body });
  it("is read when it is JSON, and null otherwise", async () => {
    expect(await readJson(send('{"a":1}'))).toEqual({ a: 1 });
    expect(await readJson(send("{"))).toBeNull();
  });
  it("is refused when it is too long", async () => {
    await expect(readJson(send('"123456"'), 5)).rejects.toBeInstanceOf(BodyTooLarge);
  });
});
