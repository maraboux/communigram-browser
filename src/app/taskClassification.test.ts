import { describe, expect, it } from "vitest";

import { normalizedTaskType, taskTypeConfirmation } from "./taskClassification";

describe("task classification", () => {
  it("uses the explicit persisted type when available", () => {
    expect(normalizedTaskType({ milestone: false, taskType: "FINISH_MILESTONE" })).toBe("FINISH_MILESTONE");
  });

  it("supports older views through the milestone flag", () => {
    expect(normalizedTaskType({ milestone: true })).toBe("FINISH_MILESTONE");
    expect(normalizedTaskType({ milestone: false })).toBe("STANDARD");
  });

  it("warns about the structural consequences of conversion", () => {
    expect(taskTypeConfirmation("FINISH_MILESTONE")).toContain("duration becomes zero");
    expect(taskTypeConfirmation("STANDARD")).toContain("initial resource assignment");
  });
});
