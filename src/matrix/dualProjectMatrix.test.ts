import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import { projectCommunigramMatrix } from "./projectMatrixProjection";
import {
  createBackToBackPartnerProjectView,
  backToBackCrossArrowPath,
  backToBackCrossLinkFromRowReferences,
  backToBackCrossLinkFromRows,
  backToBackStageLayout,
  crossProjectLinkEndpoints,
  defaultBackToBackCrossLinks,
  dualMatrixMarkerPoint,
  visibleBackToBackCrossLinks,
} from "./dualProjectMatrix";
import { matrixMetrics } from "./svgMatrixRenderer";

describe("dualProjectMatrix", () => {
  it("creates a second project with isolated ids and different resource labels", () => {
    const partner = createBackToBackPartnerProjectView(sampleProjectView);

    expect(partner.project.id).toBe("paired-project-alpha");
    expect(partner.project.shortName).toBe("PROD-ALPHA");
    expect(partner.lines.every((line) => line.id.startsWith("paired-"))).toBe(true);
    expect(partner.columns.every((column) => column.id.startsWith("paired-"))).toBe(true);
    expect(partner.columns.map((column) => column.label)).not.toEqual(sampleProjectView.columns.map((column) => column.label));
    expect(partner.markers[0]).toMatchObject({
      rowId: "paired-project-alpha",
      columnId: "paired-resource-team",
    });
  });

  it("builds demo cross links between rows that have visible owner markers", () => {
    const partner = createBackToBackPartnerProjectView(sampleProjectView);
    const primaryMatrix = projectCommunigramMatrix(sampleProjectView);
    const partnerMatrix = projectCommunigramMatrix(partner);
    const links = defaultBackToBackCrossLinks(primaryMatrix, partnerMatrix);
    const endpoints = crossProjectLinkEndpoints(primaryMatrix, partnerMatrix, links);

    expect(links).toHaveLength(3);
    expect(endpoints).toHaveLength(3);
    expect(endpoints[0]).toMatchObject({
      id: "cross-primary-task-research-to-secondary-paired-task-research",
      from: {
        side: "primary",
        rowId: "task-research",
        columnId: "resource-alice",
      },
      to: {
        side: "secondary",
        rowId: "paired-task-research",
        columnId: "paired-resource-alice",
      },
    });
  });

  it("mirrors secondary marker x coordinates while leaving row y coordinates aligned", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const leftPoint = dualMatrixMarkerPoint(matrix, "primary", "task-research", "resource-alice");
    const rightPoint = dualMatrixMarkerPoint(matrix, "secondary", "task-research", "resource-alice");
    const matrixWidth =
      matrixMetrics.rowHeaderWidth + matrix.columns.length * matrixMetrics.columnWidth + matrixMetrics.outerPadding;

    expect(leftPoint).toEqual({
      x: matrixMetrics.rowHeaderWidth + matrixMetrics.columnWidth + matrixMetrics.columnWidth / 2,
      y: matrixMetrics.columnHeaderHeight + 2 * matrixMetrics.rowHeight + matrixMetrics.rowHeight / 2,
    });
    expect(rightPoint).toEqual({
      x: matrixWidth - leftPoint!.x,
      y: leftPoint!.y,
    });
  });

  it("allocates a coordination lane and draws cross links as soft curves", () => {
    const partner = createBackToBackPartnerProjectView(sampleProjectView);
    const primaryMatrix = projectCommunigramMatrix(sampleProjectView);
    const partnerMatrix = projectCommunigramMatrix(partner);
    const layout = backToBackStageLayout(primaryMatrix, partnerMatrix);
    const path = backToBackCrossArrowPath(
      { x: layout.primaryWidth - 18, y: 260 },
      { x: layout.primaryWidth + layout.laneWidth + 18, y: 340 },
    );

    expect(layout).toMatchObject({
      laneWidth: 56,
      primaryX: 0,
      secondaryX: layout.primaryWidth + 56,
      width: layout.primaryWidth + layout.secondaryWidth + 56,
    });
    expect(path).toBe(`M ${layout.primaryWidth - 18} 260 C ${layout.primaryWidth + 38} 260 ${layout.primaryWidth + layout.laneWidth - 38} 340 ${layout.primaryWidth + layout.laneWidth + 18} 340`);
  });

  it("creates a client-side cross-project link only when rows belong to opposite projects", () => {
    const partner = createBackToBackPartnerProjectView(sampleProjectView);
    const primaryMatrix = projectCommunigramMatrix(sampleProjectView);
    const partnerMatrix = projectCommunigramMatrix(partner);

    expect(backToBackCrossLinkFromRows(primaryMatrix, partnerMatrix, "task-research", "paired-task-prototype")).toEqual({
      from: { rowId: "task-research", side: "primary" },
      id: "cross-primary-task-research-to-secondary-paired-task-prototype",
      to: { rowId: "paired-task-prototype", side: "secondary" },
    });
    expect(backToBackCrossLinkFromRows(primaryMatrix, partnerMatrix, "paired-task-prototype", "task-api")).toEqual({
      from: { rowId: "paired-task-prototype", side: "secondary" },
      id: "cross-secondary-paired-task-prototype-to-primary-task-api",
      to: { rowId: "task-api", side: "primary" },
    });
    expect(backToBackCrossLinkFromRows(primaryMatrix, partnerMatrix, "task-research", "task-prototype")).toBeUndefined();
    expect(backToBackCrossLinkFromRows(primaryMatrix, partnerMatrix, "paired-task-research", "paired-task-prototype")).toBeUndefined();
  });

  it("creates explicit cross links even when both sides use the same row id", () => {
    const primaryMatrix = projectCommunigramMatrix(sampleProjectView);
    const secondaryMatrix = projectCommunigramMatrix(sampleProjectView);

    expect(
      backToBackCrossLinkFromRowReferences(
        primaryMatrix,
        secondaryMatrix,
        { rowId: "task-research", side: "primary" },
        { rowId: "task-research", side: "secondary" },
      ),
    ).toEqual({
      from: { rowId: "task-research", side: "primary" },
      id: "cross-primary-task-research-to-secondary-task-research",
      to: { rowId: "task-research", side: "secondary" },
    });
  });

  it("hides deleted cross-project links and de-duplicates user links", () => {
    const builtIn = [
      {
        from: { rowId: "task-research", side: "primary" as const },
        id: "cross-primary-task-research-to-secondary-paired-task-research",
        to: { rowId: "paired-task-research", side: "secondary" as const },
      },
      {
        from: { rowId: "task-prototype", side: "primary" as const },
        id: "cross-primary-task-prototype-to-secondary-paired-task-prototype",
        to: { rowId: "paired-task-prototype", side: "secondary" as const },
      },
    ];
    const userDrawn = [
      builtIn[1],
      {
        from: { rowId: "paired-task-api", side: "secondary" as const },
        id: "cross-secondary-paired-task-api-to-primary-task-api",
        to: { rowId: "task-api", side: "primary" as const },
      },
    ];

    expect(
      visibleBackToBackCrossLinks(builtIn, userDrawn, new Set(["cross-primary-task-research-to-secondary-paired-task-research"]))
        .map((link) => link.id),
    ).toEqual([
      "cross-primary-task-prototype-to-secondary-paired-task-prototype",
      "cross-secondary-paired-task-api-to-primary-task-api",
    ]);
  });

});
