import { NextResponse } from "next/server";
import { record, tally, collection, visitorKey } from "@/lib/store";

// The feature store's address for the browser:
//   GET  /api/store/<name>   the collection's tally
//   POST /api/store/<name>   adds one entry: {} for a count, {"choice": "..."}
//                            or {"value": n}
// While the loop records a sprint, every entry is marked as the record's own.

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ collection: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { collection: name } = await params;
  if (!collection(name)) return NextResponse.json({ error: "no such collection" }, { status: 404 });
  return NextResponse.json(await tally(name));
}

export async function POST(request: Request, { params }: Params) {
  const { collection: name } = await params;
  const text = await request.text();
  if (text.length > 256) return NextResponse.json({ error: "too long" }, { status: 413 });
  let body: unknown = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    return NextResponse.json({ error: "not JSON" }, { status: 400 });
  }
  const address = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const source = process.env.STORE_SOURCE === "record" ? "record" : "visitor";
  const result = await record(name, body, { visitor: visitorKey(address), source });
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });
  return NextResponse.json(result.tally);
}
