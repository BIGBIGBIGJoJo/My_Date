import { NextResponse } from "next/server";
import { refreshQuerySchema } from "../../../lib/schemas";
import { getWeekData } from "../../../lib/week-service";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const parsed = refreshQuerySchema.safeParse({
    start: url.searchParams.get("start") ?? undefined
  });

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid query" }, { status: 400 });
  }

  const data = await getWeekData({
    start: parsed.data.start,
    forceRefresh: true
  });

  return NextResponse.json(data);
}
