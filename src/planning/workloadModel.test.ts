import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import { projectCommunigramMatrix } from "../matrix/projectMatrixProjection";
import { buildGanttModel } from "./ganttModel";
import { buildResourceWorkloadModel } from "./workloadModel";

describe("buildResourceWorkloadModel", () => {
  it("aggregates overlapping assignment rates and flags overload", () => {
    const view = {
      ...sampleProjectView,
      lines: sampleProjectView.lines.map((line) =>
        line.id === "task-research" || line.id === "task-prototype"
          ? {
              ...line,
              startDate: "2026-06-01T00:00:00.000Z",
              finishDate: "2026-06-04T00:00:00.000Z",
            }
          : line,
      ),
      markers: sampleProjectView.markers.map((marker) => {
        if (marker.rowId === "task-research" && marker.columnId === "resource-alice") {
          return { ...marker, plannedUnits: 14.4, plannedUnitsPerTime: 0.6, actualUnits: 4 };
        }
        if (marker.rowId === "task-prototype" && marker.columnId === "resource-alice") {
          return { ...marker, plannedUnits: 21.6, plannedUnitsPerTime: 0.9, actualUnits: 0 };
        }
        return marker;
      }),
    };
    const gantt = buildGanttModel(view, projectCommunigramMatrix(view));
    const workload = buildResourceWorkloadModel(view, gantt, "resource-alice");

    expect(workload.capacity).toBe(100);
    expect(workload.peakLoad).toBe(150);
    expect(workload.overloadedDays).toBe(3);
    expect(workload.plannedUnits).toBeCloseTo(36);
    expect(workload.actualUnits).toBe(4);
  });

  it("uses descendant leaves as the capacity of a resource group", () => {
    const view = {
      ...sampleProjectView,
      markers: sampleProjectView.markers.map((marker) => {
        if (marker.rowId === "task-research" && marker.columnId === "resource-alice") {
          return { ...marker, plannedUnitsPerTime: 0.75 };
        }
        if (marker.rowId === "task-research" && marker.columnId === "resource-bob") {
          return { ...marker, plannedUnitsPerTime: 0.5 };
        }
        return marker;
      }),
    };
    const gantt = buildGanttModel(view, projectCommunigramMatrix(view));
    const workload = buildResourceWorkloadModel(view, gantt, "resource-team");

    expect(workload.includedColumnIds).toEqual(
      new Set(["resource-team", "resource-alice", "resource-bob"]),
    );
    expect(workload.capacity).toBe(200);
    expect(workload.peakLoad).toBe(125);
    expect(workload.overloadedDays).toBe(0);
  });

  it("derives allocation from planned hours when no rate is provided", () => {
    const view = {
      ...sampleProjectView,
      markers: sampleProjectView.markers.map((marker) =>
        marker.rowId === "task-research" && marker.columnId === "resource-alice"
          ? { ...marker, plannedUnits: 12, plannedUnitsPerTime: 0 }
          : marker,
      ),
    };
    const gantt = buildGanttModel(view, projectCommunigramMatrix(view));
    const workload = buildResourceWorkloadModel(view, gantt, "resource-alice");

    expect(workload.peakLoad).toBe(50);
  });
});
