import { describe, expect, it } from "vitest";
import { fetchUsdIdr } from "@/lib/fx";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("fetchUsdIdr", () => {
  it("uses the first source when it answers", async () => {
    const calls: string[] = [];
    const rate = await fetchUsdIdr(
      (async (url: string) => {
        calls.push(url);
        return json({ result: "success", rates: { IDR: 16250 } });
      }) as typeof fetch,
      ["https://a.test", "https://b.test"],
    );
    expect(rate).toBe(16250);
    expect(calls).toEqual(["https://a.test"]);
  });

  it("falls back to the next source on an error, a bad status or a missing rate", async () => {
    const replies: Record<string, () => Response> = {
      "https://down.test": () => {
        throw new TypeError("fetch failed");
      },
      "https://429.test": () => json({ result: "error" }, 429),
      "https://norate.test": () => json({ result: "success", rates: { EUR: 0.92 } }),
      "https://ok.test": () => json({ result: "success", rates: { IDR: 16300 } }),
    };
    const rate = await fetchUsdIdr(
      (async (url: string) => replies[url]!()) as typeof fetch,
      Object.keys(replies),
    );
    expect(rate).toBe(16300);
  });

  it("returns null when every source fails", async () => {
    const rate = await fetchUsdIdr((async () => json({}, 503)) as typeof fetch, [
      "https://a.test",
      "https://b.test",
    ]);
    expect(rate).toBeNull();
  });
});
