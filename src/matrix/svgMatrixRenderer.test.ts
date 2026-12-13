import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import { ganttInitialScrollLeft, ganttMetrics, ganttRowY } from "../planning/ganttRenderer";
import { projectCommunigramMatrix } from "./projectMatrixProjection";
import {
  activityCellDescriptors,
  activityMotionProfile,
  cellCoordinateLabel,
  columnGroupTabDescriptors,
  columnCoordinateLabel,
  compactColumnLabel,
  columnLeafTabFrameDescriptor,
  leafRowHeaderBandDescriptor,
  matrixCellFill,
  matrixMetrics,
  milestoneMatrixBandDescriptor,
  myColumnHighlightDescriptor,
  relationshipDragPreviewStyle,
  selectedColumnFrameDescriptor,
  selectedRowFrameDescriptor,
  rowIdFromPointTargets,
  rowReferenceFromPointTargets,
  rowDisclosureButtonDescriptor,
  rowHierarchyRailDescriptors,
  shouldDrawSelectedColumnOverlay,
  shouldShowRelationshipSourceBox,
} from "./svgMatrixRenderer";

describe("svgMatrixRenderer column tabs", () => {
  it("keeps a collapsed expandable column visible as an expand tab", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView, {
      collapsedColumnIds: new Set(["role-engineering"]),
    });

    const tabs = columnGroupTabDescriptors(matrix.columns);
    const engineeringTab = tabs.find((tab) => tab.columnId === "role-engineering");

    expect(engineeringTab).toMatchObject({
      ariaLabel: "Expand column group Engineering",
      collapsed: true,
      columnId: "role-engineering",
    });
    expect(engineeringTab?.hitHeight).toBe(matrixMetrics.columnHeaderHeight - engineeringTab!.y);
  });

  it("continues project, WBS, leaf task, and gate row shading into the matrix cells", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const projectRow = matrix.rows.find((row) => row.id === "project-alpha")!;
    const wbsRow = matrix.rows.find((row) => row.id === "wbs-design")!;
    const taskRow = matrix.rows.find((row) => row.id === "task-research")!;
    const milestoneRow = matrix.rows.find((row) => row.id === "milestone-beta")!;
    const column = matrix.columns.find((candidate) => candidate.id === "resource-alice")!;

    expect(matrixCellFill(projectRow, column, false, false, false)).toBe("#ecf3f9");
    expect(matrixCellFill(wbsRow, column, false, false, false)).toBe("#e7f6fb");
    expect(matrixCellFill(taskRow, column, false, false, false)).toBe("#edf8fc");
    expect(matrixCellFill(milestoneRow, column, false, false, false)).toBe("#fff6dd");
  });

  it("uses the same row grid for the Gantt panel", () => {
    expect(ganttMetrics.headerHeight).toBe(matrixMetrics.columnHeaderHeight);
    expect(ganttMetrics.rowHeight).toBe(matrixMetrics.rowHeight);
    expect(ganttRowY(3)).toBe(matrixMetrics.columnHeaderHeight + 3 * matrixMetrics.rowHeight);
    expect(ganttInitialScrollLeft(480)).toBeGreaterThan(0);
  });

  it("extends project and WBS hierarchy rails across the matrix", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const rails = rowHierarchyRailDescriptors(matrix.rows, matrix.columns.length);
    const projectRail = rails.find((rail) => rail.rowId === "project-alpha")!;
    const wbsRail = rails.find((rail) => rail.rowId === "wbs-design")!;
    const expectedRightX = matrixMetrics.rowHeaderWidth + matrix.columns.length * matrixMetrics.columnWidth - 6;
    const expectedProjectRightX = matrixMetrics.rowHeaderWidth + matrix.columns.length * matrixMetrics.columnWidth + 20;

    expect(projectRail.matrixRightX).toBe(expectedProjectRightX);
    expect(projectRail.path).toContain(`${expectedProjectRightX} ${projectRail.y}`);
    expect(projectRail.path).toContain(`Q ${expectedProjectRightX} ${projectRail.y}`);
    expect(projectRail.path).toContain(`Q ${expectedProjectRightX} ${projectRail.bottomY}`);
    expect(projectRail.y).toBe(matrixMetrics.columnHeaderHeight);
    expect(projectRail.bottomY).toBe(matrixMetrics.columnHeaderHeight + matrix.rows.length * matrixMetrics.rowHeight - 2);

    const expectedWbsRightX = matrixMetrics.rowHeaderWidth + matrix.columns.length * matrixMetrics.columnWidth + 8;
    expect(wbsRail.matrixRightX).toBe(expectedWbsRightX);
    expect(wbsRail.x).toBe(28);
    expect(wbsRail.path).toContain(`Q ${expectedWbsRightX} ${wbsRail.y}`);
    expect(wbsRail.path).toContain(`Q ${expectedWbsRightX} ${wbsRail.bottomY}`);
    expect(wbsRail.bottomY).toBe(matrixMetrics.columnHeaderHeight + 4 * matrixMetrics.rowHeight - 2);
  });

  it("keeps ordinary leaf row color away from the left hierarchy rails", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const taskRow = matrix.rows.find((row) => row.id === "task-research")!;
    const band = leafRowHeaderBandDescriptor(taskRow)!;

    expect(band.x).toBe(96);
    expect(band.width).toBe(matrixMetrics.rowHeaderWidth - 96);
    expect(band.fill).toContain("243, 251, 254");
  });

  it("draws leaf column tabs over a parent-color backdrop without an old bottom stroke", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const aliceIndex = matrix.columns.findIndex((column) => column.id === "resource-alice");
    const alice = matrix.columns[aliceIndex];
    const frame = columnLeafTabFrameDescriptor(alice, aliceIndex)!;

    expect(frame.backdropFill).not.toBe(frame.tabFill);
    expect(frame.fillPath).toContain("Z");
    expect(frame.outlinePath).not.toContain("Z");
  });

  it("uses a neutral grayscale hierarchy for the secondary Communigram columns", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const aliceIndex = matrix.columns.findIndex((column) => column.id === "resource-alice");
    const frontendIndex = matrix.columns.findIndex((column) => column.id === "role-frontend");
    const aliceFrame = columnLeafTabFrameDescriptor(matrix.columns[aliceIndex], aliceIndex, "secondary")!;
    const frontendFrame = columnLeafTabFrameDescriptor(matrix.columns[frontendIndex], frontendIndex, "secondary")!;
    const taskRow = matrix.rows.find((row) => row.id === "task-research")!;

    expect(aliceFrame.tabFill).toBe("#f5f8fa");
    expect(frontendFrame.tabFill).toBe("#f5f8fa");
    expect(matrixCellFill(taskRow, matrix.columns[aliceIndex], false, false, false, "secondary")).toBe("#eef8fb");
  });

  it("uses the same compact horizontal label rules for both Communigrams", () => {
    expect(compactColumnLabel("SP001 - QUALITY")).toBe("QUALI");
    expect(compactColumnLabel("SS001 - TOP MANAGEMENT")).toBe("TOP M");
    expect(compactColumnLabel("SP008 - R&D")).toBe("R&D");
  });

  it("maps the signed-in resource to one continuous column highlight", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const height = matrixMetrics.columnHeaderHeight + matrix.rows.length * matrixMetrics.rowHeight + matrixMetrics.outerPadding;
    const descriptor = myColumnHighlightDescriptor(matrix.columns, height, "resource-alice");

    expect(descriptor).toMatchObject({
      columnId: "resource-alice",
      label: "Your resource column",
      width: matrixMetrics.columnWidth - 2,
      y: 88,
    });
    expect(descriptor?.height).toBe(height - matrixMetrics.outerPadding - 88);
  });

  it("continues milestone gate styling into the matrix without a restart gap", () => {
    const band = milestoneMatrixBandDescriptor(matrixMetrics.columnHeaderHeight + 5 * matrixMetrics.rowHeight, 6);

    expect(band.x).toBe(matrixMetrics.rowHeaderWidth - 18);
    expect(band.lineX1).toBe(matrixMetrics.rowHeaderWidth - 18);
    expect(band.lineX2).toBe(band.rightX - 8);
    expect(band.fillPath).toContain(`Q ${band.rightX} ${band.y}`);
    expect(band.outlinePath).toContain(`Q ${band.rightX} ${band.bottomY}`);
  });

  it("moves disclosure buttons clear of the hierarchy rails with stable offsets", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const projectRow = matrix.rows.find((row) => row.id === "project-alpha")!;
    const wbsRow = matrix.rows.find((row) => row.id === "wbs-design")!;

    const projectRail = rowHierarchyRailDescriptors(matrix.rows, matrix.columns.length).find((rail) => rail.rowId === "project-alpha")!;
    const wbsRail = rowHierarchyRailDescriptors(matrix.rows, matrix.columns.length).find((rail) => rail.rowId === "wbs-design")!;
    const projectButton = rowDisclosureButtonDescriptor(projectRow);
    const wbsButton = rowDisclosureButtonDescriptor(wbsRow);

    expect(projectButton.x).toBe(28);
    expect(wbsButton.x).toBe(48);
    expect(projectButton.x - projectRail.x).toBe(20);
    expect(wbsButton.x - wbsRail.x).toBe(20);
  });

  it("labels matrix coordinates in spreadsheet-style notation", () => {
    expect(columnCoordinateLabel(0)).toBe("A");
    expect(columnCoordinateLabel(25)).toBe("Z");
    expect(columnCoordinateLabel(26)).toBe("AA");
    expect(cellCoordinateLabel(6, 5)).toBe("F7");
  });

  it("keeps the activity-hum demo cells bounded to the visible matrix", () => {
    const descriptors = activityCellDescriptors(7, 6);

    expect(descriptors.map((descriptor) => descriptor.coordinate)).toEqual(["B2", "D4", "F7"]);
    expect(descriptors.map((descriptor) => descriptor.style)).toEqual(["bluePulse", "amberGlow", "greenSweep"]);
  });

  it("keeps the expressive activity-hum motion profiles available for comparison", () => {
    const profiles = activityCellDescriptors(15, 13).map((descriptor) => activityMotionProfile(descriptor.style).motion);

    expect(new Set(profiles).size).toBe(5);
    expect(profiles).toEqual(["breath", "ripple", "scan", "cornerSparks", "gateBand"]);
  });

  it("uses a subtle line-only relationship drag preview", () => {
    expect(relationshipDragPreviewStyle()).toEqual({
      opacity: 0.46,
      showHead: false,
      stroke: "#64748b",
      strokeDasharray: undefined,
      strokeWidth: 1.6,
    });
  });

  it("finds the underlying row when an editable cross-project arrow is on top of the cell", () => {
    const crossArrowHitTarget = {
      closest: () => null,
      getAttribute: (name: string) => (name === "data-cross-relationship-id" ? "cross-a-to-b" : null),
    };
    const rowHitTarget = {
      closest: (selector: string) => (selector === "[data-row-id]" ? rowHitTarget : null),
      getAttribute: (name: string) => (name === "data-row-id" ? "paired-task:20" : null),
    };

    expect(rowIdFromPointTargets([crossArrowHitTarget, rowHitTarget])).toBe("paired-task:20");
  });

  it("preserves the matrix side from the row hit target during relationship drag", () => {
    const rowHitTarget = {
      closest: (selector: string) => (selector === "[data-row-id]" ? rowHitTarget : null),
      getAttribute: (name: string) =>
        name === "data-row-id" ? "task:20" : name === "data-matrix-side" ? "secondary" : null,
    };

    expect(rowReferenceFromPointTargets([rowHitTarget])).toEqual({
      rowId: "task:20",
      side: "secondary",
    });
  });

  it("does not draw the old two-click source-row box during drag-only arrow creation", () => {
    expect(shouldShowRelationshipSourceBox({ pendingRelationshipSourceId: "task:10" }, "task:10")).toBe(false);
    expect(
      shouldShowRelationshipSourceBox(
        { pendingRelationshipSourceId: "task:10", showPendingRelationshipSourceHighlight: true },
        "task:10",
      ),
    ).toBe(true);
  });

  it("draws the selected-column frame whenever a column is selected", () => {
    expect(shouldDrawSelectedColumnOverlay({ selectedColumnId: "resource:rose" })).toBe(true);
    expect(
      shouldDrawSelectedColumnOverlay({
        selectedColumnId: "resource:rose",
        showSelectedColumnOverlay: false,
      }),
    ).toBe(false);
  });

  it("frames the full selected row and column with the same inset rectangle", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const rowIndex = matrix.rows.findIndex((row) => row.id === "task-research");
    const columnIndex = matrix.columns.findIndex((column) => column.id === "resource-alice");
    const rowFrame = selectedRowFrameDescriptor(matrix.rows, matrix.columns.length, "task-research");
    const columnFrame = selectedColumnFrameDescriptor(matrix.columns, matrix.rows.length, "resource-alice");

    expect(rowFrame).toEqual({
      x: 1,
      y: matrixMetrics.columnHeaderHeight + rowIndex * matrixMetrics.rowHeight + 1,
      width: matrixMetrics.rowHeaderWidth + matrix.columns.length * matrixMetrics.columnWidth - 2,
      height: matrixMetrics.rowHeight - 2,
    });
    expect(columnFrame).toEqual({
      x: matrixMetrics.rowHeaderWidth + columnIndex * matrixMetrics.columnWidth + 1,
      y: 89,
      width: matrixMetrics.columnWidth - 2,
      height: matrixMetrics.columnHeaderHeight - 88 + matrix.rows.length * matrixMetrics.rowHeight - 2,
    });
  });

  it("tints selected-column cells the same way selected rows are tinted", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const taskRow = matrix.rows.find((row) => row.id === "task-research")!;
    const column = matrix.columns.find((candidate) => candidate.id === "resource-alice")!;

    expect(matrixCellFill(taskRow, column, false, true, false)).toBe("#f3f7ff");
    expect(matrixCellFill(taskRow, column, true, true, false)).toBe("#fff7df");
  });
});
