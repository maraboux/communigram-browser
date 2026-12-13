import { describe, expect, it } from "vitest";

import {
  parseRelationshipSelectionId,
  relationshipSelectionId,
  resolveBackToBackRelationshipDrag,
  resolveBackToBackProjectIds,
} from "./backToBackProjectState";

describe("backToBackProjectState", () => {
  const projects = [
    { id: "20", shortName: "ABC", name: "Car program" },
    { id: "21", shortName: "PROD", name: "Production system" },
    { id: "22", shortName: "SUP", name: "Supplier launch" },
  ];

  it("uses projectId2 as the secondary project when it is different from the primary", () => {
    expect(resolveBackToBackProjectIds(projects, "20", "22")).toEqual({
      primaryProjectId: "20",
      secondaryProjectId: "22",
    });
  });

  it("falls back to the first different project for the secondary side", () => {
    expect(resolveBackToBackProjectIds(projects, "20")).toEqual({
      primaryProjectId: "20",
      secondaryProjectId: "21",
    });
  });

  it("does not choose the same project for both sides", () => {
    expect(resolveBackToBackProjectIds(projects, "20", "20")).toEqual({
      primaryProjectId: "20",
      secondaryProjectId: "21",
    });
  });

  it("keeps relationship selection ids side-aware", () => {
    expect(relationshipSelectionId("primary", "rel:7")).toBe("rel:7");
    expect(relationshipSelectionId("secondary", "rel:7")).toBe("secondary:rel:7");
    expect(parseRelationshipSelectionId("rel:7")).toEqual({ relationshipId: "rel:7", side: "primary" });
    expect(parseRelationshipSelectionId("secondary:rel:7")).toEqual({ relationshipId: "rel:7", side: "secondary" });
  });

  it("routes same-side relationship drags to the matching project", () => {
    const primaryRows = new Set(["task:1", "task:2"]);
    const secondaryRows = new Set(["paired-task:1", "paired-task:2"]);

    expect(resolveBackToBackRelationshipDrag(primaryRows, secondaryRows, "task:1", "task:2")).toEqual({
      type: "primary",
    });
    expect(resolveBackToBackRelationshipDrag(primaryRows, secondaryRows, "paired-task:1", "paired-task:2")).toEqual({
      type: "secondary",
    });
  });

  it("uses explicit pane side metadata when both projects contain similar row ids", () => {
    const primaryRows = new Set(["task:1"]);
    const secondaryRows = new Set(["task:1"]);

    expect(
      resolveBackToBackRelationshipDrag(primaryRows, secondaryRows, "task:1", "task:1", {
        sourceSide: "primary",
        targetSide: "secondary",
      }),
    ).toEqual({
      sourceSide: "primary",
      targetSide: "secondary",
      type: "cross",
    });
    expect(resolveBackToBackRelationshipDrag(primaryRows, secondaryRows, "task:1", "task:1")).toEqual({
      type: "unknown",
    });
  });
});
