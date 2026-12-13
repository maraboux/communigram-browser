import type {
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewLine,
  CommunigramProjectViewMarker,
  CommunigramProjectViewRelationship,
} from "../domain/communigramProjectView";
import type { CommunigramMatrixProjection } from "./projectMatrixProjection";
import { matrixMetrics } from "./svgMatrixRenderer";

export type BackToBackSide = "primary" | "secondary";

export interface BackToBackRowReference {
  rowId: string;
  side: BackToBackSide;
}

export interface BackToBackCrossLink {
  from: BackToBackRowReference;
  id: string;
  relationshipId?: string;
  to: BackToBackRowReference;
}

export interface BackToBackCrossLinkEndpoint {
  columnId: string;
  rowId: string;
  side: BackToBackSide;
}

export interface BackToBackCrossLinkRoute {
  from: BackToBackCrossLinkEndpoint;
  id: string;
  to: BackToBackCrossLinkEndpoint;
}

export interface MatrixPoint {
  x: number;
  y: number;
}

export interface BackToBackStageLayout {
  height: number;
  laneWidth: number;
  primaryHeight: number;
  primaryWidth: number;
  primaryX: number;
  secondaryHeight: number;
  secondaryWidth: number;
  secondaryX: number;
  width: number;
}

const partnerPrefix = "paired-";
const partnerResourceLabels = [
  "Plant program",
  "Manufacturing",
  "Process engineering",
  "Tooling",
  "Assembly",
  "Industrial quality",
  "Supply chain",
  "Launch readiness",
  "Production control",
  "Facilities",
  "Maintenance",
  "Ramp-up",
];
const partnerRoleLabels = [
  "Production roles",
  "Line engineering",
  "Validation",
  "Supplier readiness",
  "Operations",
  "Manufacturing quality",
  "Industrialization",
  "Launch board",
];

export function createBackToBackPartnerProjectView(source: CommunigramProjectView): CommunigramProjectView {
  const columnLabelById = new Map<string, string>();
  let resourceIndex = 0;
  let roleIndex = 0;
  const columns = source.columns.map((column): CommunigramProjectViewColumn => {
    const label =
      column.type === "resource"
        ? partnerResourceLabels[resourceIndex++ % partnerResourceLabels.length]
        : partnerRoleLabels[roleIndex++ % partnerRoleLabels.length];
    columnLabelById.set(column.id, label);
    return {
      ...column,
      id: prefixedId(column.id),
      label,
      parentId: column.parentId ? prefixedId(column.parentId) : "",
    };
  });

  const lines = source.lines.map((line): CommunigramProjectViewLine => ({
    ...line,
    id: prefixedId(line.id),
    parentId: line.parentId ? prefixedId(line.parentId) : prefixedId(source.project.id),
    name: partnerLineName(line),
  }));

  const markers = source.markers.map((marker): CommunigramProjectViewMarker => ({
    ...marker,
    rowId: prefixedId(marker.rowId),
    columnId: prefixedId(marker.columnId),
  }));

  const relationships = source.relationships.map((relationship): CommunigramProjectViewRelationship => ({
    ...relationship,
    id: prefixedId(relationship.id),
    predecessorId: prefixedId(relationship.predecessorId),
    successorId: prefixedId(relationship.successorId),
  }));

  return {
    ...source,
    project: {
      ...source.project,
      id: prefixedId(source.project.id),
      shortName: `PROD-${source.project.shortName || "PROJECT"}`,
      name: `Production system for ${source.project.name || source.project.shortName || "project"}`,
    },
    lines,
    columns,
    markers,
    relationships,
    relationshipCount: relationships.length,
  };
}

export function defaultBackToBackCrossLinks(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
): BackToBackCrossLink[] {
  const primaryOwnerRows = ownerTaskRows(primaryMatrix);
  const secondaryOwnerRows = ownerTaskRows(secondaryMatrix);
  const count = Math.min(3, primaryOwnerRows.length, secondaryOwnerRows.length);
  if (count === 0) {
    return [];
  }

  const pairs: Array<[BackToBackRowReference, BackToBackRowReference]> = [
    [
      { side: "primary", rowId: primaryOwnerRows[0].id },
      { side: "secondary", rowId: secondaryOwnerRows[0].id },
    ],
  ];

  if (count >= 2) {
    pairs.push([
      { side: "secondary", rowId: secondaryOwnerRows[Math.floor((secondaryOwnerRows.length - 1) / 2)].id },
      { side: "primary", rowId: primaryOwnerRows[Math.floor((primaryOwnerRows.length - 1) / 2)].id },
    ]);
  }
  if (count >= 3) {
    pairs.push([
      { side: "primary", rowId: primaryOwnerRows[primaryOwnerRows.length - 1].id },
      { side: "secondary", rowId: secondaryOwnerRows[secondaryOwnerRows.length - 1].id },
    ]);
  }

  return pairs.map(([from, to]) => ({
    from,
    id: `cross-${from.side}-${from.rowId}-to-${to.side}-${to.rowId}`,
    to,
  }));
}

export function crossProjectLinkEndpoints(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  links: readonly BackToBackCrossLink[],
): BackToBackCrossLinkRoute[] {
  return links.flatMap((link) => {
    const from = endpointForReference(primaryMatrix, secondaryMatrix, link.from);
    const to = endpointForReference(primaryMatrix, secondaryMatrix, link.to);
    return from && to ? [{ id: link.id, from, to }] : [];
  });
}

export function visibleBackToBackCrossLinks(
  builtInLinks: readonly BackToBackCrossLink[],
  userLinks: readonly BackToBackCrossLink[],
  deletedLinkIds: ReadonlySet<string>,
): BackToBackCrossLink[] {
  const byId = new Map<string, BackToBackCrossLink>();
  for (const link of builtInLinks) {
    if (!deletedLinkIds.has(link.id)) {
      byId.set(link.id, link);
    }
  }
  for (const link of userLinks) {
    if (!deletedLinkIds.has(link.id)) {
      byId.set(link.id, link);
    }
  }
  return [...byId.values()];
}

export function backToBackCrossLinkFromRows(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  sourceRowId: string,
  targetRowId: string,
): BackToBackCrossLink | undefined {
  const from = rowReferenceFor(primaryMatrix, secondaryMatrix, sourceRowId);
  const to = rowReferenceFor(primaryMatrix, secondaryMatrix, targetRowId);
  return backToBackCrossLinkFromRowReferences(primaryMatrix, secondaryMatrix, from, to);
}

export function backToBackCrossLinkFromRowReferences(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  from: BackToBackRowReference | undefined,
  to: BackToBackRowReference | undefined,
): BackToBackCrossLink | undefined {
  if (!from || !to || from.side === to.side) {
    return undefined;
  }
  if (!matrixHasRow(from.side === "primary" ? primaryMatrix : secondaryMatrix, from.rowId)) {
    return undefined;
  }
  if (!matrixHasRow(to.side === "primary" ? primaryMatrix : secondaryMatrix, to.rowId)) {
    return undefined;
  }
  return {
    from,
    id: `cross-${from.side}-${from.rowId}-to-${to.side}-${to.rowId}`,
    to,
  };
}

export function dualMatrixMarkerPoint(
  matrix: CommunigramMatrixProjection,
  side: BackToBackSide,
  rowId: string,
  columnId: string,
): MatrixPoint | undefined {
  const visibleRowId = matrix.visibleRowFor(rowId);
  const visibleColumnId = matrix.visibleColumnFor(columnId);
  const rowIndex = matrix.rows.findIndex((row) => row.id === visibleRowId);
  const columnIndex = matrix.columns.findIndex((column) => column.id === visibleColumnId);
  if (rowIndex < 0 || columnIndex < 0) {
    return undefined;
  }

  const x = matrixMetrics.rowHeaderWidth + columnIndex * matrixMetrics.columnWidth + matrixMetrics.columnWidth / 2;
  const y = matrixMetrics.columnHeaderHeight + rowIndex * matrixMetrics.rowHeight + matrixMetrics.rowHeight / 2;
  if (side === "primary") {
    return { x, y };
  }

  const matrixWidth =
    matrixMetrics.rowHeaderWidth + Math.max(1, matrix.columns.length) * matrixMetrics.columnWidth + matrixMetrics.outerPadding;
  return { x: matrixWidth - x, y };
}

export function backToBackMatrixSize(matrix: CommunigramMatrixProjection): { height: number; width: number } {
  return {
    height: matrixMetrics.columnHeaderHeight + Math.max(1, matrix.rows.length) * matrixMetrics.rowHeight + matrixMetrics.outerPadding,
    width: matrixMetrics.rowHeaderWidth + Math.max(1, matrix.columns.length) * matrixMetrics.columnWidth + matrixMetrics.outerPadding,
  };
}

export function backToBackStageLayout(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  laneWidth = 56,
): BackToBackStageLayout {
  const primarySize = backToBackMatrixSize(primaryMatrix);
  const secondarySize = backToBackMatrixSize(secondaryMatrix);
  return {
    height: Math.max(primarySize.height, secondarySize.height),
    laneWidth,
    primaryHeight: primarySize.height,
    primaryWidth: primarySize.width,
    primaryX: 0,
    secondaryHeight: secondarySize.height,
    secondaryWidth: secondarySize.width,
    secondaryX: primarySize.width + laneWidth,
    width: primarySize.width + laneWidth + secondarySize.width,
  };
}

export function backToBackCrossArrowPath(start: MatrixPoint, end: MatrixPoint): string {
  const direction = end.x >= start.x ? 1 : -1;
  const controlInset = Math.min(96, Math.max(56, Math.round(Math.abs(end.x - start.x) * 0.3125)));
  const startControlX = start.x + direction * controlInset;
  const endControlX = end.x - direction * controlInset;
  return `M ${start.x} ${start.y} C ${startControlX} ${start.y} ${endControlX} ${end.y} ${end.x} ${end.y}`;
}

function endpointForReference(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  reference: BackToBackRowReference,
): BackToBackCrossLinkEndpoint | undefined {
  const matrix = reference.side === "primary" ? primaryMatrix : secondaryMatrix;
  const visibleRowId = matrix.visibleRowFor(reference.rowId);
  const owner = matrix.ownerMarkerForRow(visibleRowId);
  return owner
    ? {
        columnId: owner.columnId,
        rowId: visibleRowId,
        side: reference.side,
      }
    : undefined;
}

function rowReferenceFor(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  rowId: string,
): BackToBackRowReference | undefined {
  if (primaryMatrix.rows.some((row) => row.id === rowId)) {
    return { rowId, side: "primary" };
  }
  if (secondaryMatrix.rows.some((row) => row.id === rowId)) {
    return { rowId, side: "secondary" };
  }
  return undefined;
}

function matrixHasRow(matrix: CommunigramMatrixProjection, rowId: string): boolean {
  return matrix.rows.some((row) => row.id === rowId);
}

function ownerTaskRows(matrix: CommunigramMatrixProjection): CommunigramMatrixProjection["rows"][number][] {
  return matrix.rows.filter((row) => row.type === "task" && matrix.ownerMarkerForRow(row.id));
}

function partnerLineName(line: CommunigramProjectViewLine): string {
  if (line.milestone) {
    return line.name.includes("production") ? line.name : `${line.name} / production gate`;
  }
  return line.name ? `${line.name} / production system` : "Production system activity";
}

function prefixedId(id: string): string {
  return id.startsWith(partnerPrefix) ? id : `${partnerPrefix}${id}`;
}
