import "server-only";
import { env } from "@/lib/env";

export type Traffic = { state: "off" } | { state: "error" } | { state: "ok"; visitors: number; pageviews: number };

export async function getTraffic(): Promise<Traffic> {
  const { domain, apiKey } = env.plausible;
  if (!domain || !apiKey) return { state: "off" };
  try {
    const response = await fetch("https://plausible.io/api/v2/query", {
      method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ site_id: domain, metrics: ["visitors", "pageviews"], date_range: "30d" }), signal: AbortSignal.timeout(4000), cache: "no-store",
    });
    if (!response.ok) return { state: "error" };
    const [visitors, pageviews] = (await response.json()).results?.[0]?.metrics ?? [0, 0];
    return { state: "ok", visitors, pageviews };
  } catch {
    return { state: "error" };
  }
}
