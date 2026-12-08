import { NextResponse } from "next/server";
import { countVisit, visitedPage } from "@/lib/visits";

// POST /api/hit with the page's path as the body: counts one visit to that
// page for engagement. Nothing about the visitor is kept.

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const text = (await request.text()).slice(0, 100);
  const page = visitedPage(text, request.headers.get("user-agent"));
  if (!page) return new NextResponse(null, { status: 204 });
  try {
    await countVisit(page);
  } catch {
    // A visit that can't be counted never troubles the visitor.
  }
  return new NextResponse(null, { status: 204 });
}
