import { describe, expect, it } from "vitest";

import { formatTimelineDate, formatTimelineTick, isWeekendDay } from "./timelineScale";

describe("timelineScale", () => {
  const origin = new Date("2026-06-10T00:00:00.000Z");

  it("labels calendar days instead of D0 when an origin exists", () => {
    expect(formatTimelineTick(origin, 0, 18)).toBe("10 Jun");
    expect(formatTimelineDate(origin, 4)).toBe("14 Jun 2026");
  });

  it("falls back to day numbers without an origin", () => {
    expect(formatTimelineTick(undefined, 3, 18)).toBe("D3");
  });

  it("marks Saturday and Sunday as non-working", () => {
    expect(isWeekendDay(origin, 0)).toBe(false);
    expect(isWeekendDay(origin, 3)).toBe(true);
    expect(isWeekendDay(origin, 4)).toBe(true);
  });
});
