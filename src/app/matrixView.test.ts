import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import {
  matrixView,
  onlyColumnFamilyIds,
  readMatrixViewPreferences,
  scopedRowIds,
  writeMatrixViewPreferences,
} from "./matrixView";

describe("matrix working views", () => {
  it("keeps matching focus rows and the WBS ancestors needed to understand them", () => {
    expect([...scopedRowIds(sampleProjectView, "gates")]).toEqual(["milestone-beta", "wbs-build"]);
    expect([...scopedRowIds(sampleProjectView, "attention")]).toEqual(
      expect.arrayContaining(["task-prototype", "wbs-design", "task-api", "wbs-build"]),
    );
  });

  it("finds work assigned to the current user's column family", () => {
    const view = { ...sampleProjectView, currentUserColumnId: "resource-team" };
    expect([...scopedRowIds(view, "my-work")]).toEqual(
      expect.arrayContaining(["task-research", "task-prototype", "task-api", "milestone-beta"]),
    );
  });

  it("removes hidden column branches, their markers, and filtered relationships", () => {
    const result = matrixView(sampleProjectView, {
      rowScope: "gates",
      hiddenColumnIds: new Set(["role-engineering"]),
    });
    expect(result.lines.map((line) => line.id)).toEqual(["wbs-build", "milestone-beta"]);
    expect(result.columns.map((column) => column.id)).not.toContain("role-quality");
    expect(result.markers.every((marker) => marker.columnId !== "role-quality")).toBe(true);
    expect(result.relationships).toEqual([]);
  });

  it("resolves the current user's visible owner branch", () => {
    expect([...onlyColumnFamilyIds(sampleProjectView, "resource-alice")]).toEqual(
      expect.arrayContaining(["resource-team", "resource-alice"]),
    );
    expect([...onlyColumnFamilyIds(sampleProjectView, "role-engineering")]).toEqual(
      expect.arrayContaining(["role-engineering", "role-frontend", "role-quality"]),
    );
  });

  it("round-trips project-specific view preferences and rejects malformed values", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    writeMatrixViewPreferences(storage, "alpha", {
      rowScope: "critical",
      hiddenColumnIds: ["role-engineering"],
      collapsedRowIds: ["wbs-design"],
      collapsedColumnIds: [],
    });
    expect(readMatrixViewPreferences(storage, "alpha")).toEqual({
      rowScope: "critical",
      hiddenColumnIds: ["role-engineering"],
      collapsedRowIds: ["wbs-design"],
      collapsedColumnIds: [],
    });
    values.set("communigram.matrix-view.broken", JSON.stringify({ rowScope: "surprise", hiddenColumnIds: 4 }));
    expect(readMatrixViewPreferences(storage, "broken")).toEqual({
      rowScope: "all",
      hiddenColumnIds: [],
      collapsedRowIds: [],
      collapsedColumnIds: [],
    });
  });
});
