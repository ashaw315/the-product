import { sql } from "./db";

// Engagement: one row in hits for each page a visitor opens. Nothing about the
// visitor is kept, only the page and the time. Pages the loop opens while it
// records a sprint, and pages fetched by crawlers, are not visits.

const PAGE = /^\/[a-z0-9-]*(\/[a-z0-9-]+)*$/;
const CRAWLER = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i;

/** The page to count, or null when the request isn't a visit to a page. */
export function visitedPage(path: unknown, userAgent: string | null, source = process.env.STORE_SOURCE): string | null {
  if (source === "record") return null;
  if (!userAgent || CRAWLER.test(userAgent)) return null;
  if (typeof path !== "string" || path.length > 80 || !PAGE.test(path)) return null;
  if (path === "/api" || path.startsWith("/api/") || path.startsWith("/archive")) return null;
  return path;
}

export async function countVisit(path: string): Promise<void> {
  await sql`insert into hits (path) values (${path})`;
}
