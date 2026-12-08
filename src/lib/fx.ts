/**
 * USD→IDR from keyless rate APIs that share the open.er-api.com response shape
 * (`{ result, rates: { IDR } }`). Tried in order; the first usable rate wins.
 */
export const USD_IDR_SOURCES = [
  "https://open.er-api.com/v6/latest/USD",
  "https://allratestoday.com/api/open/latest/USD",
];

export async function fetchUsdIdr(
  fetchImpl: typeof fetch = fetch,
  sources: string[] = USD_IDR_SOURCES,
): Promise<number | null> {
  for (const url of sources) {
    try {
      const res = await fetchImpl(url);
      if (!res.ok) continue;
      const j = (await res.json()) as { rates?: Record<string, unknown> } | null;
      const rate = Number(j?.rates?.["IDR"]);
      if (rate > 0) return rate;
    } catch (e) {
      console.error(`FX fetch failed (${url})`, e);
    }
  }
  return null;
}
