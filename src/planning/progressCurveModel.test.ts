import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import { projectCommunigramMatrix } from "../matrix/projectMatrixProjection";
import { buildGanttModel } from "./ganttModel";
import { buildProjectProgressCurveModel } from "./progressCurveModel";

describe("buildProjectProgressCurveModel", () => {
  it("reproduces the classic cumulative risk × necessity calculation", () => {
    const dates = {
      "task-research": {
        baselineFinishDate: "2026-06-02T00:00:00.000Z",
        plannedFinishDate: "2026-06-03T00:00:00.000Z",
        actualFinishDate: "2026-06-04T00:00:00.000Z",
        riskWeight: 3,
        necessityWeight: 1,
      },
      "task-prototype": {
        baselineFinishDate: "2026-06-05T00:00:00.000Z",
        plannedFinishDate: "2026-06-06T00:00:00.000Z",
        riskWeight: 15,
        necessityWeight: 3,
      },
      "task-api": {
        plannedFinishDate: "2026-06-10T00:00:00.000Z",
        actualFinishDate: "2026-06-09T00:00:00.000Z",
        riskWeight: 5,
        necessityWeight: 2,
      },
      "milestone-beta": {
        plannedFinishDate: "2026-06-10T00:00:00.000Z",
        riskWeight: 5,
        necessityWeight: 2,
      },
    } as const;
    const view = {
      ...sampleProjectView,
      lines: sampleProjectView.lines.map((line) =>
        line.type === "task"
          ? {
              ...line,
              plannedStartDate: "2026-06-01T00:00:00.000Z",
              ...dates[line.id as keyof typeof dates],
            }
          : line,
      ),
    };
    const gantt = buildGanttModel(view, projectCommunigramMatrix(view));
    const progress = buildProjectProgressCurveModel(view, gantt, new Date("2026-06-07T00:00:00.000Z"));

    const planned = progress.series.find((series) => series.kind === "planned")!;
    const baseline = progress.series.find((series) => series.kind === "baseline")!;
    const actual = progress.series.find((series) => series.kind === "actual")!;

    expect(progress.totalWeight).toBe(68);
    expect(progress.weightedTaskCount).toBe(4);
    expect(progress.completedTaskCount).toBe(2);
    expect(planned.points.at(-1)).toMatchObject({ cumulativeWeight: 68, percent: 100 });
    expect(planned.points.at(-1)?.taskIds).toEqual(["milestone-beta", "task-api"]);
    expect(baseline.points.at(-1)?.percent).toBeCloseTo((48 / 68) * 100);
    expect(actual.points.at(-1)?.percent).toBeCloseTo((13 / 68) * 100);
    expect(progress.plannedPercentToday).toBeCloseTo((48 / 68) * 100);
    expect(progress.variancePercent).toBeCloseTo((-35 / 68) * 100);
  });

  it("falls back to equal task weights and the calculated schedule when classic fields are absent", () => {
    const gantt = buildGanttModel(sampleProjectView, projectCommunigramMatrix(sampleProjectView));
    const progress = buildProjectProgressCurveModel(sampleProjectView, gantt);
    const planned = progress.series.find((series) => series.kind === "planned")!;

    expect(progress.startDate).toBeUndefined();
    expect(progress.totalWeight).toBe(4);
    expect(progress.weightedTaskCount).toBe(0);
    expect(planned.points.at(-1)?.percent).toBe(100);
    expect(progress.series.find((series) => series.kind === "baseline")?.points).toHaveLength(0);
    expect(progress.series.find((series) => series.kind === "actual")?.points).toHaveLength(0);
  });
});
