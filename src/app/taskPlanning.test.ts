import { describe, expect, it } from "vitest";

import {
  constraintRequiresDate,
  dateInputValue,
  normalizedDurationType,
  hasPlanningAccess,
  normalizedLevelingPriority,
  normalizedNecessityLevel,
  normalizedRiskLevel,
  normalizedConstraintType,
  omitUnchangedTaskSetup,
  taskPlanningUpdate,
} from "./taskPlanning";

describe("task planning presentation", () => {
  it("normalizes server timestamps for browser date inputs", () => {
    expect(dateInputValue("2026-06-05T17:00:00Z")).toBe("2026-06-05");
    expect(dateInputValue(undefined)).toBe("");
  });

  it("distinguishes flexible and dated constraints", () => {
    expect(constraintRequiresDate("CS_NULL")).toBe(false);
    expect(constraintRequiresDate("CS_ALAP")).toBe(false);
    expect(constraintRequiresDate("CS_SOA")).toBe(true);
    expect(normalizedConstraintType("unknown")).toBe("CS_NULL");
  });

  it("only writes planning fields granted by the project profile", () => {
    expect(
      taskPlanningUpdate(
        {
          duration: "24",
          durationType: "FD_FU",
          plannedStartDate: "2026-08-03",
          plannedFinishDate: "2026-08-06",
          constraintType: "CS_SOA",
          constraintDate: "2026-08-04",
          riskLevel: "HIGH",
          necessityLevel: "LOW",
          levelingPriority: "TOP",
          calendarId: "12",
          initiatorColumnId: "resource:44",
        },
        [
          "duration",
          "durationType",
          "constraintType",
          "constraintDate",
          "riskLevel",
          "levelingPriority",
          "calendarId",
          "initiatorColumnId",
        ],
      ),
    ).toEqual({
      duration: 24,
      durationType: "FD_FU",
      constraintType: "CS_SOA",
      constraintDate: "2026-08-04",
      riskLevel: "HIGH",
      levelingPriority: "TOP",
      calendarId: "12",
      initiatorColumnId: "resource:44",
    });
  });

  it("normalizes classic task planning levels", () => {
    expect(normalizedRiskLevel("HIGH")).toBe("HIGH");
    expect(normalizedRiskLevel("unknown")).toBe("NORMAL");
    expect(normalizedNecessityLevel("LOW")).toBe("LOW");
    expect(normalizedNecessityLevel(undefined)).toBe("NORMAL");
    expect(normalizedLevelingPriority("TOP")).toBe("TOP");
    expect(normalizedLevelingPriority("unknown")).toBe("NORMAL");
    expect(normalizedDurationType("FD_FUPT")).toBe("FD_FUPT");
    expect(normalizedDurationType("unknown")).toBe("FD_FDAUPT");
  });

  it("does not rewrite unchanged task setup fields", () => {
    expect(
      omitUnchangedTaskSetup(
        {
          calendarId: "12",
          initiatorColumnId: "resource:44",
          durationType: "FD_FDAUPT",
          riskLevel: "HIGH",
        },
        { initiatorColumnId: "resource:44", durationType: "FD_FDAUPT" },
        "12",
      ),
    ).toEqual({ riskLevel: "HIGH" });
  });

  it("detects whether a task has any planning capability", () => {
    expect(hasPlanningAccess(["name", "duration"])).toBe(true);
    expect(hasPlanningAccess(["name", "riskLevel"])).toBe(true);
    expect(hasPlanningAccess(["name", "calendarId"])).toBe(true);
    expect(hasPlanningAccess(["name", "durationType"])).toBe(true);
    expect(hasPlanningAccess(["name", "status"])).toBe(false);
  });
});
