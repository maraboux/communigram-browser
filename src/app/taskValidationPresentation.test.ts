import { describe, expect, it } from "vitest";

import type { TaskValidationActivity } from "../domain/taskValidation";
import { activityEntryLabel, validationProgress, validationStateLabel } from "./taskValidationPresentation";

describe("task validation presentation", () => {
  it("uses workflow language instead of legacy status codes", () => {
    expect(validationStateLabel("CHANGES_REQUESTED")).toBe("Changes requested");
    expect(activityEntryLabel({ id: "1", type: "DECISION", status: "APPROVED", message: "" })).toBe(
      "Receiver accepted",
    );
  });

  it("summarizes decisions against the receiver count", () => {
    const activity: TaskValidationActivity = {
      rowId: "task:1",
      state: "PENDING",
      requestCount: 1,
      receiverCount: 3,
      acceptedCount: 1,
      changesRequestedCount: 1,
      canRequestValidation: true,
      canRestartValidation: true,
      entries: [],
    };
    expect(validationProgress(activity)).toBe("2 of 3 decided");
  });
});
