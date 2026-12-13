import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import { projectCommunigramMatrix } from "../matrix/projectMatrixProjection";
import { buildGanttModel } from "./ganttModel";
import { buildResourceViewModel } from "./resourceViewModel";

describe("buildResourceViewModel", () => {
  it("builds a swimlane per assigned resource and ignores informed markers", () => {
    const gantt = buildGanttModel(sampleProjectView, projectCommunigramMatrix(sampleProjectView));
    const model = buildResourceViewModel(sampleProjectView, gantt);

    expect(model.lanes.map((lane) => lane.columnId)).toEqual(["resource-alice", "resource-bob"]);
    const alice = model.lanes.find((lane) => lane.columnId === "resource-alice")!;
    expect(alice.assignments.map((item) => item.rowId).sort()).toEqual(["task-prototype", "task-research"]);
    expect(alice.assignments.some((item) => item.rowId === "milestone-beta")).toBe(false);
    expect(alice.assignments.find((item) => item.rowId === "task-research")?.owner).toBe(true);
  });

  it("stacks overlapping assignments on the same resource", () => {
    const view = {
      ...sampleProjectView,
      lines: sampleProjectView.lines.map((line) =>
        line.id === "task-research" || line.id === "task-prototype"
          ? { ...line, startDate: "2026-06-01T00:00:00.000Z", finishDate: "2026-06-04T00:00:00.000Z" }
          : line,
      ),
    };
    const gantt = buildGanttModel(view, projectCommunigramMatrix(view));
    const model = buildResourceViewModel(view, gantt);
    const alice = model.lanes.find((lane) => lane.columnId === "resource-alice")!;

    expect(alice.tracks).toBeGreaterThan(1);
    expect(new Set(alice.assignments.map((item) => item.track)).size).toBeGreaterThan(1);
  });
});
