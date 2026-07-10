import { NextResponse } from "next/server";
import { weekQuerySchema } from "../../../lib/schemas";
import { getWeekData } from "../../../lib/week-service";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = weekQuerySchema.safeParse({
    start: url.searchParams.get("start") ?? undefined,
    mode: url.searchParams.get("mode") ?? undefined
  });

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid query" }, { status: 400 });
  }

  const data = await getWeekData({
    start: parsed.data.start,
    mode: parsed.data.mode
  });

  return NextResponse.json(data);
}
