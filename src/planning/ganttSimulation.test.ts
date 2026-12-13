import { describe, expect, it } from "vitest";

import type { CommunigramProjectView } from "../domain/communigramProjectView";
import type { GanttModel, GanttRow } from "./ganttModel";
import {
  createGanttSimulation,
  ganttSimulationUpdates,
  moveGanttSimulationTask,
} from "./ganttSimulation";

const row = (partial: Partial<GanttRow> & Pick<GanttRow, "id" | "parentId" | "type" | "start" | "finish">): GanttRow => ({
  shortName: partial.id,
  name: partial.id,
  depth: partial.type === "project" ? 0 : partial.type === "wbs" ? 1 : 2,
  collapsed: false,
  milestone: false,
  critical: false,
  duration: partial.finish - partial.start,
  ...partial,
});

const reference: GanttModel = {
  rows: [
    row({ id: "project:1", parentId: "", type: "project", start: 0, finish: 9 }),
    row({ id: "wbs:1", parentId: "project:1", type: "wbs", start: 0, finish: 9 }),
    row({ id: "task:a", parentId: "wbs:1", type: "task", start: 0, finish: 3 }),
    row({ id: "task:b", parentId: "wbs:1", type: "task", start: 4, finish: 7 }),
    row({ id: "task:c", parentId: "wbs:1", type: "task", start: 7, finish: 9 }),
  ],
  dependencies: [
    { id: "a-b", predecessorId: "task:a", successorId: "task:b" },
    { id: "b-c", predecessorId: "task:b", successorId: "task:c" },
  ],
  totalDuration: 9,
};

describe("Gantt what-if simulation", () => {
  it("moves successors front-to-back while preserving the saved network lag", () => {
    const result = moveGanttSimulationTask(reference, createGanttSimulation(reference), "task:a", 2);
    const rows = new Map(result.model.rows.map((candidate) => [candidate.id, candidate]));

    expect(rows.get("task:a")).toMatchObject({ start: 2, finish: 5 });
    expect(rows.get("task:b")).toMatchObject({ start: 6, finish: 9 });
    expect(rows.get("task:c")).toMatchObject({ start: 9, finish: 11 });
    expect(rows.get("wbs:1")).toMatchObject({ start: 2, finish: 11 });
    expect(rows.get("project:1")).toMatchObject({ start: 2, finish: 11 });
    expect(result.movedTaskIds).toEqual(["task:a", "task:b", "task:c"]);
    expect(result.finishDelta).toBe(2);
  });

  it("does not let a manually moved successor violate its predecessor", () => {
    const result = moveGanttSimulationTask(reference, createGanttSimulation(reference), "task:b", 1);
    const task = result.model.rows.find((candidate) => candidate.id === "task:b");

    expect(task).toMatchObject({ start: 4, finish: 7 });
    expect(result.movedTaskIds).toEqual([]);
  });

  it("converts only changed task ranges into persisted planning dates", () => {
    const view = {
      project: { id: "project:1", shortName: "P", name: "Project" },
      lines: [
        { id: "task:a", type: "task", startDate: "2026-07-01T08:00:00Z" },
        { id: "task:b", type: "task", startDate: "2026-07-05T08:00:00Z" },
        { id: "task:c", type: "task", startDate: "2026-07-08T08:00:00Z" },
      ],
      columns: [],
      markers: [],
      relationships: [],
    } as unknown as CommunigramProjectView;
    const result = moveGanttSimulationTask(reference, createGanttSimulation(reference), "task:a", 2);

    expect(ganttSimulationUpdates(view, reference, result)).toEqual([
      { rowId: "task:a", plannedStartDate: "2026-07-03", plannedFinishDate: "2026-07-06" },
      { rowId: "task:b", plannedStartDate: "2026-07-07", plannedFinishDate: "2026-07-10" },
      { rowId: "task:c", plannedStartDate: "2026-07-10", plannedFinishDate: "2026-07-12" },
    ]);
  });
});
