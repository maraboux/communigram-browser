import { describe, expect, it } from "vitest";

import type { MatrixSelection } from "./interactionState";
import { contextActionsForSelection, peekActionsForSelection, peekHasMoreActions } from "./contextActions";

describe("contextActionsForSelection", () => {
  it("uses the marker editor for selected cells and markers", () => {
    const cell: MatrixSelection = { type: "cell", rowId: "task-1", columnId: "resource-1" };
    const marker: MatrixSelection = { type: "marker", rowId: "task-1", columnId: "resource-1" };

    expect(contextActionsForSelection(cell, { isProjectRow: false })).toEqual(["change-marker"]);
    expect(contextActionsForSelection(marker, { isProjectRow: false })).toEqual(["change-marker"]);
  });

  it("lets regular rows open a floating editor or be deleted", () => {
    const row: MatrixSelection = { type: "row", rowId: "task-1" };

    expect(contextActionsForSelection(row, { isProjectRow: false })).toEqual(["edit-row", "delete-row"]);
  });

  it("offers validation directly for task rows", () => {
    const row: MatrixSelection = { type: "row", rowId: "task-1" };

    expect(contextActionsForSelection(row, { isProjectRow: false, canValidate: true })).toEqual([
      "edit-row",
      "validate-row",
      "delete-row",
    ]);
  });

  it("offers planning directly when a task has scheduling privileges", () => {
    const row: MatrixSelection = { type: "row", rowId: "task-1" };

    expect(contextActionsForSelection(row, { isProjectRow: false, canPlan: true })).toEqual([
      "edit-row",
      "plan-row",
      "delete-row",
    ]);
  });

  it("adds only the available hierarchy operations in their workflow order", () => {
    const row: MatrixSelection = { type: "row", rowId: "task-1" };

    expect(
      contextActionsForSelection(row, {
        isProjectRow: false,
        canMoveUp: true,
        canIndent: true,
        canCopy: true,
        canConvertTaskToWbs: true,
      }),
    ).toEqual(["edit-row", "move-row-up", "indent-row", "copy-row", "convert-task-to-wbs", "delete-row"]);
  });

  it("does not offer destructive row actions for the project root", () => {
    const row: MatrixSelection = { type: "row", rowId: "project-1" };

    expect(contextActionsForSelection(row, { isProjectRow: true })).toEqual(["edit-row"]);
    expect(contextActionsForSelection(row, { isProjectRow: true, canPaste: true })).toEqual(["edit-row", "paste-row"]);
  });

  it("offers submitted-time review directly from the project root", () => {
    const row: MatrixSelection = { type: "row", rowId: "project-1" };

    expect(contextActionsForSelection(row, { isProjectRow: true, canReviewTime: true })).toEqual([
      "edit-row",
      "review-time",
    ]);
  });

  it("deletes selected relationships from the context menu", () => {
    const relationship: MatrixSelection = { type: "relationship", relationshipId: "rel-1" };

    expect(contextActionsForSelection(relationship, { isProjectRow: false })).toEqual(["delete-relationship"]);
  });

  it("offers inputs, time, and schedule when those surfaces are available", () => {
    const row: MatrixSelection = { type: "row", rowId: "task-1" };

    expect(
      contextActionsForSelection(row, {
        isProjectRow: false,
        canEditInputs: true,
        canLogTime: true,
        canSchedule: true,
      }),
    ).toEqual(["edit-row", "edit-inputs", "edit-time", "schedule-project", "delete-row"]);
  });

  it("opens workload from resource columns", () => {
    const column: MatrixSelection = { type: "column", columnId: "resource-1" };

    expect(contextActionsForSelection(column, { isProjectRow: false, canViewWorkload: true })).toEqual([
      "view-workload",
    ]);
  });

  it("omits actions denied by the effective project profile", () => {
    expect(
      contextActionsForSelection(
        { type: "row", rowId: "task-1" },
        { isProjectRow: false, canEdit: false, canDelete: false, canMoveUp: false },
      ),
    ).toEqual([]);
    expect(
      contextActionsForSelection(
        { type: "marker", rowId: "task-1", columnId: "resource-1" },
        { isProjectRow: false, canChangeMarker: false },
      ),
    ).toEqual([]);
  });
});

describe("peekActionsForSelection", () => {
  it("shows edit and plan on a selected row, and More when extra actions exist", () => {
    const row: MatrixSelection = { type: "row", rowId: "task-1" };
    const options = { isProjectRow: false, canPlan: true, canValidate: true };

    expect(peekActionsForSelection(row, options)).toEqual(["edit-row", "plan-row"]);
    expect(peekHasMoreActions(row, options)).toBe(true);
    expect(peekHasMoreActions(row, { isProjectRow: true })).toBe(false);
  });

  it("puts Link from here on a task peek and keeps Plan under More", () => {
    const row: MatrixSelection = { type: "row", rowId: "task-1" };
    const options = { isProjectRow: false, canPlan: true, canLink: true };

    expect(peekActionsForSelection(row, options)).toEqual(["edit-row", "link-from-here"]);
    expect(peekHasMoreActions(row, options)).toBe(true);
    expect(contextActionsForSelection(row, options)).toEqual(["edit-row", "plan-row", "link-from-here", "delete-row"]);
  });

  it("offers Add task on a WBS peek and keeps extra create actions under More", () => {
    const row: MatrixSelection = { type: "row", rowId: "wbs-1" };
    const options = { isProjectRow: false, canCreateWbs: true, canCreateTask: true, canCreateMilestone: true };

    expect(contextActionsForSelection(row, options)).toEqual(["edit-row", "add-wbs", "add-task", "add-milestone", "delete-row"]);
    expect(peekActionsForSelection(row, options)).toEqual(["edit-row", "add-task"]);
    expect(peekHasMoreActions(row, options)).toBe(true);
  });

  it("offers the primary action for markers, arrows, and resource columns", () => {
    expect(
      peekActionsForSelection(
        { type: "marker", rowId: "task-1", columnId: "resource-1" },
        { isProjectRow: false },
      ),
    ).toEqual(["change-marker"]);
    expect(
      peekActionsForSelection(
        { type: "relationship", relationshipId: "rel-1" },
        { isProjectRow: false },
      ),
    ).toEqual(["delete-relationship"]);
    expect(
      peekActionsForSelection(
        { type: "column", columnId: "resource-1" },
        { isProjectRow: false, canViewWorkload: true },
      ),
    ).toEqual(["view-workload"]);
  });
});
