import { describe, expect, it } from "vitest";
import { POST as refreshPost } from "../app/api/refresh/route";
import { GET as weekGet } from "../app/api/week/route";

describe("API route validation", () => {
  it("rejects invalid week dates", async () => {
    const response = await weekGet(new Request("http://localhost/api/week?start=2026-6-22"));
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(body.error).toContain("YYYY-MM-DD");
  });

  it("rejects invalid recommendation modes", async () => {
    const response = await weekGet(new Request("http://localhost/api/week?mode=luxury"));

    expect(response.status).toBe(400);
  });

  it("rejects invalid refresh dates", async () => {
    const response = await refreshPost(new Request("http://localhost/api/refresh?start=next-week", { method: "POST" }));

    expect(response.status).toBe(400);
  });
});
