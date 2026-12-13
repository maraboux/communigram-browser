import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import { projectCommunigramMatrix } from "./projectMatrixProjection";

describe("projectCommunigramMatrix", () => {
  it("orders expanded rows and columns by hierarchy, sequence number, and source order", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);

    expect(matrix.rows.map((row) => row.id)).toEqual([
      "project-alpha",
      "wbs-design",
      "task-research",
      "task-prototype",
      "wbs-build",
      "task-api",
      "milestone-beta",
    ]);
    expect(matrix.rows.map((row) => row.depth)).toEqual([0, 1, 2, 2, 1, 2, 2]);
    expect(matrix.columns.map((column) => column.id)).toEqual([
      "resource-team",
      "resource-alice",
      "resource-bob",
      "role-engineering",
      "role-frontend",
      "role-quality",
    ]);
    expect(matrix.columns.map((column) => column.depth)).toEqual([0, 1, 1, 0, 1, 1]);
  });

  it("keeps owner markers discoverable for relationship routing", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);

    expect(matrix.ownerMarkerForRow("task-prototype")).toEqual({
      rowId: "task-prototype",
      columnId: "role-frontend",
      kind: "RESPONSIBLE",
    });
    expect(matrix.visibleRowFor("task-prototype")).toBe("task-prototype");
    expect(matrix.visibleColumnFor("role-frontend")).toBe("role-frontend");
  });

  it("maps descendants onto a collapsed WBS row and promotes that WBS owner to responsible", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView, {
      collapsedRowIds: new Set(["wbs-design"]),
    });

    expect(matrix.rows.map((row) => row.id)).toEqual([
      "project-alpha",
      "wbs-design",
      "wbs-build",
      "task-api",
      "milestone-beta",
    ]);
    expect(matrix.visibleRowFor("task-research")).toBe("wbs-design");
    expect(matrix.visibleRowFor("task-prototype")).toBe("wbs-design");
    expect(matrix.markerFor("wbs-design", "resource-alice")).toEqual({
      rowId: "wbs-design",
      columnId: "resource-alice",
      kind: "RESPONSIBLE",
    });
    expect(matrix.markerFor("wbs-design", "resource-bob")?.kind).toBe("PARTICIPANT");
  });

  it("preserves informed circles during row collapse unless a dot wins in the same cell", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView, {
      collapsedRowIds: new Set(["wbs-design"]),
    });

    expect(matrix.markerFor("wbs-design", "role-quality")?.kind).toBe("INFORMED");
    expect(matrix.markerFor("wbs-design", "resource-bob")?.kind).toBe("PARTICIPANT");
  });

  it("collapses descendant columns and promotes underlying owner markers to a large dot", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView, {
      collapsedColumnIds: new Set(["role-engineering"]),
    });

    expect(matrix.columns.map((column) => column.id)).toEqual([
      "resource-team",
      "resource-alice",
      "resource-bob",
      "role-engineering",
    ]);
    expect(matrix.visibleColumnFor("role-frontend")).toBe("role-engineering");
    expect(matrix.visibleColumnFor("role-quality")).toBe("role-engineering");
    expect(matrix.markerFor("task-prototype", "role-engineering")?.kind).toBe("RESPONSIBLE");
    expect(matrix.markerFor("task-api", "role-engineering")?.kind).toBe("RESPONSIBLE");
    expect(matrix.markerFor("task-research", "role-engineering")?.kind).toBe("INFORMED");
  });

  it("exposes rerouted relationship owner endpoints after row and column collapse", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView, {
      collapsedRowIds: new Set(["wbs-design"]),
      collapsedColumnIds: new Set(["role-engineering"]),
    });

    const prototypeToApi = matrix.relationshipEndpoints(
      sampleProjectView.relationships.find((relationship) => relationship.id === "rel-prototype-api")!,
    );

    expect(prototypeToApi).toEqual({
      predecessorRowId: "wbs-design",
      predecessorColumnId: "resource-alice",
      successorRowId: "task-api",
      successorColumnId: "role-engineering",
    });
  });
});
