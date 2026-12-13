import { describe, expect, it } from "vitest";

import { normalizedProjectStatus, projectStatusConfirmation } from "./projectLifecycle";

describe("project lifecycle", () => {
  it("normalizes server values and translated labels", () => {
    expect(normalizedProjectStatus("WHAT_IF")).toBe("WHAT_IF");
    expect(normalizedProjectStatus("What-if")).toBe("WHAT_IF");
    expect(normalizedProjectStatus("planned")).toBe("PLANNED");
  });

  it("falls back to the active legacy default", () => {
    expect(normalizedProjectStatus("ProjectStatus")).toBe("ACTIVE");
    expect(normalizedProjectStatus(undefined)).toBe("ACTIVE");
  });

  it("describes the cascading scope before saving", () => {
    expect(projectStatusConfirmation("ARCHIVED", "project")).toContain("entire project");
    expect(projectStatusConfirmation("INACTIVE", "wbs")).toContain("WBS and its descendants");
  });
});
