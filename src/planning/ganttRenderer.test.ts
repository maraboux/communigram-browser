import { describe, expect, it } from "vitest";

import type { GanttModel, GanttRow } from "./ganttModel";
import { ganttBarVisualStyle, ganttDayWidth, ganttDependencyVisualStyle, ganttInitialScrollLeft } from "./ganttRenderer";

const baseRow: GanttRow = {
  id: "task-a",
  parentId: "project-a",
  shortName: "A",
  name: "Task A",
  type: "task",
  depth: 1,
  collapsed: false,
  milestone: false,
  critical: false,
  start: 0,
  finish: 4,
  duration: 4,
};

describe("gantt renderer visual style", () => {
  it("renders critical task work as the bar itself, not as a separate stripe", () => {
    const style = ganttBarVisualStyle({ ...baseRow, critical: true });

    expect(style.fill).toBe("#dc2626");
    expect(style.stroke).toBe("#991b1b");
    expect(style.criticalStripe).toBe(false);
  });

  it("renders the secondary project as a faded comparison bar", () => {
    const style = ganttBarVisualStyle({ ...baseRow, critical: true }, {}, "secondary");

    expect(style.fill).toBe("#9ca3af");
    expect(style.stroke).toBe("#475569");
    expect(style.opacity).toBeLessThan(0.7);
    expect(style.criticalStripe).toBe(false);
  });

  it("dims unrelated dependencies while highlighting the selected row trace", () => {
    const model: GanttModel = {
      rows: [
        { ...baseRow, id: "task-a", critical: true },
        { ...baseRow, id: "task-b", critical: true },
        { ...baseRow, id: "task-c" },
        { ...baseRow, id: "task-d" },
      ],
      dependencies: [
        { id: "a-b", predecessorId: "task-a", successorId: "task-b" },
        { id: "c-d", predecessorId: "task-c", successorId: "task-d" },
      ],
      totalDuration: 8,
    };

    const driving = ganttDependencyVisualStyle(model.dependencies[0], model, "task-b");
    const unrelated = ganttDependencyVisualStyle(model.dependencies[1], model, "task-b");

    expect(driving.intent).toBe("predecessor");
    expect(driving.stroke).toBe("#dc2626");
    expect(driving.opacity).toBeGreaterThan(0.85);
    expect(unrelated.intent).toBe("unrelated");
    expect(unrelated.opacity).toBeLessThan(0.25);
  });

  it("zooms the timeline while keeping the scale within useful bounds", () => {
    expect(ganttDayWidth(40, 1.5)).toBeGreaterThan(ganttDayWidth(40, 1));
    expect(ganttDayWidth(40, 100)).toBe(54);
    expect(ganttInitialScrollLeft(40, 2)).toBeGreaterThan(ganttInitialScrollLeft(40, 1));
  });

  it("fits the visible schedule into the available planning width", () => {
    const width = ganttDayWidth(40, 1, 500, -5);
    expect(width).toBeCloseTo((500 - 12 - 18 - 44) / 45);
  });
});
