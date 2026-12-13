import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import { projectCommunigramMatrix } from "../matrix/projectMatrixProjection";
import { buildGanttModel } from "./ganttModel";

describe("buildGanttModel", () => {
  it("derives project and WBS spans from descendant tasks and milestones", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const gantt = buildGanttModel(sampleProjectView, matrix);

    const project = gantt.rows.find((row) => row.id === "project-alpha")!;
    const design = gantt.rows.find((row) => row.id === "wbs-design")!;
    const build = gantt.rows.find((row) => row.id === "wbs-build")!;
    const milestone = gantt.rows.find((row) => row.id === "milestone-beta")!;

    expect(design).toMatchObject({ start: 0, finish: 8, duration: 8 });
    expect(build).toMatchObject({ start: 8, finish: 12, duration: 4 });
    expect(project).toMatchObject({ start: 0, finish: 12, duration: 12 });
    expect(milestone).toMatchObject({ start: 12, finish: 12, milestone: true });
  });

  it("keeps successor tasks after predecessor arrows", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const gantt = buildGanttModel(sampleProjectView, matrix);

    const prototype = gantt.rows.find((row) => row.id === "task-prototype")!;
    const api = gantt.rows.find((row) => row.id === "task-api")!;

    expect(api.start).toBeGreaterThanOrEqual(prototype.finish);
    expect(gantt.dependencies).toContainEqual({
      id: "rel-prototype-api",
      predecessorId: "task-prototype",
      successorId: "task-api",
    });
  });

  it("uses server schedule dates when task lines provide them", () => {
    const scheduledView = {
      ...sampleProjectView,
      lines: sampleProjectView.lines.map((line) => {
        if (line.id === "task-research") {
          return {
            ...line,
            startDate: "2026-06-10T00:00:00.000Z",
            finishDate: "2026-06-13T00:00:00.000Z",
          };
        }
        if (line.id === "task-prototype") {
          return {
            ...line,
            startDate: "2026-06-14T00:00:00.000Z",
            finishDate: "2026-06-19T00:00:00.000Z",
          };
        }
        if (line.id === "task-api") {
          return {
            ...line,
            startDate: "2026-06-22T00:00:00.000Z",
            finishDate: "2026-06-26T00:00:00.000Z",
          };
        }
        if (line.id === "milestone-beta") {
          return {
            ...line,
            startDate: "2026-06-28T00:00:00.000Z",
            finishDate: "2026-06-28T00:00:00.000Z",
          };
        }
        return line;
      }),
    };
    const matrix = projectCommunigramMatrix(scheduledView);
    const gantt = buildGanttModel(scheduledView, matrix);

    const design = gantt.rows.find((row) => row.id === "wbs-design")!;
    const build = gantt.rows.find((row) => row.id === "wbs-build")!;
    const api = gantt.rows.find((row) => row.id === "task-api")!;
    const milestone = gantt.rows.find((row) => row.id === "milestone-beta")!;

    expect(design).toMatchObject({ start: 0, finish: 9, duration: 9 });
    expect(api).toMatchObject({ start: 12, finish: 16, duration: 4 });
    expect(build).toMatchObject({ start: 12, finish: 18, duration: 6 });
    expect(milestone).toMatchObject({ start: 18, finish: 18, milestone: true });
    expect(gantt.totalDuration).toBe(18);
    expect(gantt.origin).toBe("2026-06-10T00:00:00.000Z");
  });

  it("records percent complete and the project data date on the timeline", () => {
    const view = {
      ...sampleProjectView,
      project: { ...sampleProjectView.project, dataDate: "2026-06-12T00:00:00.000Z" },
      lines: sampleProjectView.lines.map((line) =>
        line.id === "task-research"
          ? {
              ...line,
              startDate: "2026-06-10T00:00:00.000Z",
              finishDate: "2026-06-13T00:00:00.000Z",
              remainingDuration: 1,
              atCompleteDuration: 4,
            }
          : line.id === "task-prototype"
            ? { ...line, startDate: "2026-06-14T00:00:00.000Z", finishDate: "2026-06-19T00:00:00.000Z" }
            : line,
      ),
    };
    const gantt = buildGanttModel(view, projectCommunigramMatrix(view));
    expect(gantt.dataDateDay).toBe(2);
    expect(gantt.rows.find((row) => row.id === "task-research")?.progress).toBeCloseTo(0.75);
  });

  it("maps the selected baseline onto the same timeline and aggregates parent spans", () => {
    const ranges = new Map([
      ["task-research", ["2026-06-10", "2026-06-13", "2026-06-08", "2026-06-11"]],
      ["task-prototype", ["2026-06-14", "2026-06-19", "2026-06-12", "2026-06-17"]],
      ["task-api", ["2026-06-22", "2026-06-26", "2026-06-19", "2026-06-23"]],
      ["milestone-beta", ["2026-06-28", "2026-06-28", "2026-06-25", "2026-06-25"]],
    ]);
    const view = {
      ...sampleProjectView,
      lines: sampleProjectView.lines.map((line) => {
        const range = ranges.get(line.id);
        return range
          ? {
              ...line,
              startDate: `${range[0]}T00:00:00.000Z`,
              finishDate: `${range[1]}T00:00:00.000Z`,
              baselineStartDate: `${range[2]}T00:00:00.000Z`,
              baselineFinishDate: `${range[3]}T00:00:00.000Z`,
            }
          : line;
      }),
    };

    const gantt = buildGanttModel(view, projectCommunigramMatrix(view));
    const research = gantt.rows.find((row) => row.id === "task-research")!;
    const design = gantt.rows.find((row) => row.id === "wbs-design")!;
    const project = gantt.rows.find((row) => row.id === view.project.id)!;

    expect(research).toMatchObject({ baselineStart: -2, baselineFinish: 1, baselineDuration: 3 });
    expect(design).toMatchObject({ baselineStart: -2, baselineFinish: 7, baselineDuration: 9 });
    expect(project).toMatchObject({ baselineStart: -2, baselineFinish: 15, baselineDuration: 17 });
    expect(gantt.totalDuration).toBe(18);
  });

  it("reroutes dependency endpoints to collapsed visible rows", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView, {
      collapsedRowIds: new Set(["wbs-design"]),
    });
    const gantt = buildGanttModel(sampleProjectView, matrix);

    expect(gantt.rows.map((row) => row.id)).not.toContain("task-prototype");
    expect(gantt.dependencies).toContainEqual({
      id: "rel-prototype-api",
      predecessorId: "wbs-design",
      successorId: "task-api",
    });
  });
});
