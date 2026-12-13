import { describe, expect, it } from "vitest";

import { normalizedTaskExecutionStatus, taskExecutionUpdate } from "./taskExecution";

describe("task execution", () => {
  it("normalizes classic and display status values", () => {
    expect(normalizedTaskExecutionStatus("STARTED")).toBe("STARTED");
    expect(normalizedTaskExecutionStatus("in progress")).toBe("STARTED");
    expect(normalizedTaskExecutionStatus("Complete")).toBe("COMPLETED");
    expect(normalizedTaskExecutionStatus("Open")).toBe("NOT_STARTED");
  });

  it("writes only fields granted by the legacy profile", () => {
    expect(
      taskExecutionUpdate(
        {
          status: "STARTED",
          expectedFinishDate: "2026-08-12",
          remainingDuration: "3.5",
          atCompleteDuration: "7",
        },
        ["status", "expectedFinishDate", "remainingDuration"],
      ),
    ).toEqual({
      status: "STARTED",
      expectedFinishDate: "2026-08-12",
      remainingDuration: 3.5,
    });
  });

  it("rejects an invalid forecast duration before making a request", () => {
    expect(() =>
      taskExecutionUpdate(
        {
          status: "NOT_STARTED",
          expectedFinishDate: "",
          remainingDuration: "-1",
          atCompleteDuration: "7",
        },
        ["remainingDuration"],
      ),
    ).toThrow("Remaining duration must be zero or greater.");
  });
});
