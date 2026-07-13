import { NextResponse } from "next/server";
import { getWeekData } from "../../../../lib/week-service";

export async function POST(request: Request) {
  const configuredToken = process.env.DAILY_REFRESH_TOKEN;
  const providedToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!configuredToken || providedToken !== configuredToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await getWeekData({ forceRefresh: true });
  return NextResponse.json(data);
}
