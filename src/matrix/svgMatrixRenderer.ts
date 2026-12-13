import { personalRowCaption } from "../app/myWork";
import type { CommunigramProjectViewMarker } from "../domain/communigramProjectView";
import type { CommunigramMatrixProjection, ProjectedMatrixRow } from "./projectMatrixProjection";
import {
  workflowStatusKey,
  workflowStatusTooltip,
  type MatrixCellWorkflowStatus,
  type MatrixRelationshipWorkflowStatus,
  type MatrixWorkflowPresentation,
  type MatrixWorkflowState,
} from "./workflowStatus";

const SVG_NS = "http://www.w3.org/2000/svg";

export const matrixMetrics = {
  rowHeaderWidth: 420,
  columnHeaderHeight: 128,
  rowHeight: 40,
  columnWidth: 48,
  outerPadding: 32,
  smallCircleRadius: 5.5,
  smallDotRadius: 6.25,
  responsibleRadius: 8.5,
  wbsOwnerRadius: 9.5,
  diamondRadius: 9,
} as const;

const colors = {
  text: "#182230",
  muted: "#657487",
  marker: "#111827",
  connector: "#64748b",
  relationship: "#2563eb",
  selected: "#fff5d6",
  selectedRow: "#fffaf0",
  selectedColumn: "#f3f7ff",
  selectedCross: "#fff7df",
  project: "#e8edf3",
  wbs: "#eff7ff",
  task: "#f3fbfe",
  taskMatrixBand: "#e8f6fb",
  milestone: "#fff6dd",
  projectSurface: "#e4eef7",
  projectSurfaceStroke: "#9fbfd8",
  projectMatrixBand: "#d0e5f5",
  wbsSurface: "#e0f4fa",
  wbsSurfaceStroke: "#79b7ca",
  wbsMatrixBand: "#c9f0f8",
  gate: "#f2c75b",
  gateSoft: "#fff2c8",
  myColumnFill: "rgba(201, 154, 74, 0.11)",
  myColumnStroke: "#c49a4e",
  myColumnHeader: "#f6edd8",
  myColumnChip: "#ead39a",
  myColumnChipText: "#6a5118",
  stuckFill: "#f8e8e6",
  stuckBar: "#c45c58",
  stuckText: "#9a3d3a",
  plannedFill: "#f4f6f8",
  columnResource: "#f7fbff",
  columnResourceStrip: "#93c5fd",
  columnRole: "#f6fcf8",
  columnRoleStrip: "#86efac",
} as const;

const resourceHierarchy = {
  header: ["#5aa4d8", "#9bcceb", "#cce5f4", "#e8f4fb", "#f3f9fd", "#edf7fc"],
  lane: ["#64addd", "#a8d3ed", "#d8edf8", "#e8f5fb", "#eff9fd", "#f2fafd"],
} as const;

const roleHierarchy = {
  header: ["#9fca2f", "#bedb6f", "#d9ecaa", "#edf6d4", "#f6faeb", "#f4fae7"],
  lane: ["#b0d04c", "#cfe48f", "#e5f2c2", "#f2f8de", "#f7fbec", "#f6fbe9"],
} as const;

const secondaryHierarchy = {
  header: ["#7f8a99", "#aab4c0", "#cbd4dd", "#e0e7ee", "#edf2f6", "#f5f8fa"],
  lane: ["#a4adb8", "#c4ccd5", "#dce4eb", "#eaf0f5", "#f3f6f9", "#f8fafc"],
} as const;

const columnTreeLayout = {
  topGroupY: 8,
  groupStartY: 44,
  groupStep: 32,
  leafTopY: 88,
  leafLabelY: 113,
  leafHeight: 40,
} as const;

export interface SvgMatrixHandlers {
  toggleRow(rowId: string): void;
  toggleColumn(columnId: string): void;
  selectRow(rowId: string, position?: ClientPosition): void;
  selectColumn?(columnId: string, position?: ClientPosition): void;
  selectCell?(rowId: string, columnId: string, position?: ClientPosition): void;
  selectMarker?(rowId: string, columnId: string, position?: ClientPosition): void;
  selectRelationship?(relationshipId: string, position?: ClientPosition): void;
  createRelationship?(predecessorRowId: string, successorRowId: string, context?: RelationshipDragContext): void;
  openMarkerMenu?(rowId: string, columnId: string, position: { x: number; y: number }): void;
  openRowEditor?(rowId: string, position: ClientPosition): void;
  openContextMenu?(target: SvgMatrixContextTarget, position: ClientPosition): void;
}

export type SvgMatrixPaneSide = "primary" | "secondary";
export type MatrixVisualTone = "primary" | "secondary";

export interface RelationshipDragContext {
  sourceSide?: SvgMatrixPaneSide;
  targetSide?: SvgMatrixPaneSide;
}

export interface SvgMatrixRenderOptions {
  selectedRowId?: string;
  selectedColumnId?: string;
  selectedCell?: { rowId: string; columnId: string };
  selectedMarker?: { rowId: string; columnId: string };
  selectedRelationshipId?: string;
  pendingRelationshipSourceId?: string;
  matrixSide?: SvgMatrixPaneSide;
  visualTone?: MatrixVisualTone;
  relationshipDragEnabled?: boolean;
  showSelectedColumnOverlay?: boolean;
  showPendingRelationshipSourceHighlight?: boolean;
  activityExperiment?: boolean;
  activityVariant?: ActivityAnimationVariant;
  workflow?: MatrixWorkflowPresentation;
  workflowEntryAnimation?: boolean;
  myColumnId?: string;
}

export interface MyColumnHighlightDescriptor {
  columnId: string;
  label: string;
  width: number;
  x: number;
  y: number;
  height: number;
}

export interface ClientPosition {
  x: number;
  y: number;
}

export type SvgMatrixContextTarget =
  | { type: "row"; rowId: string }
  | { type: "column"; columnId: string }
  | { type: "relationship"; relationshipId: string };

export interface ColumnGroupTabDescriptor {
  ariaLabel: string;
  collapsed: boolean;
  columnId: string;
  groupPath: string;
  hitHeight: number;
  hitWidth: number;
  hitX: number;
  hitY: number;
  layout: ReturnType<typeof columnGroupLayout>;
  title: string;
  y: number;
}

export interface RowHierarchyRailDescriptor {
  bottomY: number;
  matrixRightX: number;
  path: string;
  rowId: string;
  stroke: string;
  strokeOpacity: number;
  strokeWidth: number;
  x: number;
  y: number;
}

export interface LeafRowHeaderBandDescriptor {
  fill: string;
  width: number;
  x: number;
}

export interface ColumnLeafTabFrameDescriptor {
  backdropFill: string;
  fillPath: string;
  height: number;
  outlinePath: string;
  tabFill: string;
  width: number;
  x: number;
  y: number;
}

export interface MilestoneMatrixBandDescriptor {
  bottomY: number;
  fill: string;
  fillPath: string;
  height: number;
  lineX1: number;
  lineX2: number;
  lineY: number;
  outlinePath: string;
  rightX: number;
  stroke: string;
  width: number;
  x: number;
  y: number;
}

export interface RelationshipDragPreviewStyle {
  opacity: number;
  showHead: boolean;
  stroke: string;
  strokeDasharray?: string;
  strokeWidth: number;
}

export type ActivityCellStyle = "bluePulse" | "amberGlow" | "greenSweep" | "violetBreathe" | "roseSignal";
export type ActivityAnimationVariant = "calm" | "expressive";
export type ActivityMotion = "breath" | "ripple" | "scan" | "cornerSparks" | "gateBand";

export interface ActivityCellDescriptor {
  columnIndex: number;
  coordinate: string;
  rowIndex: number;
  style: ActivityCellStyle;
}

export interface ActivityMotionProfile {
  accent: string;
  fill: string;
  motion: ActivityMotion;
}

interface Point {
  x: number;
  y: number;
}

const suppressedActivationClicks = new WeakSet<SVGElement>();
const workflowReplayTimers = new WeakMap<SVGElement, number>();

const demoActivityCells: readonly Omit<ActivityCellDescriptor, "coordinate">[] = [
  { rowIndex: 1, columnIndex: 1, style: "bluePulse" },
  { rowIndex: 3, columnIndex: 3, style: "amberGlow" },
  { rowIndex: 6, columnIndex: 5, style: "greenSweep" },
  { rowIndex: 10, columnIndex: 8, style: "violetBreathe" },
  { rowIndex: 12, columnIndex: 11, style: "roseSignal" },
] as const;

export function renderSvgMatrix(
  target: HTMLElement,
  matrix: CommunigramMatrixProjection,
  handlers: SvgMatrixHandlers,
  options: SvgMatrixRenderOptions = {},
): void {
  target.replaceChildren();

  const columnIndexes = new Map<string, number>();
  matrix.columns.forEach((column, index) => columnIndexes.set(column.id, index));

  const rowCenterYs = new Map<string, number>();
  const width =
    matrixMetrics.rowHeaderWidth +
    Math.max(1, matrix.columns.length) * matrixMetrics.columnWidth +
    matrixMetrics.outerPadding;
  const height =
    matrixMetrics.columnHeaderHeight +
    Math.max(1, matrix.rows.length) * matrixMetrics.rowHeight +
    matrixMetrics.outerPadding;

  const svg = el("svg", {
    class: "matrix-svg",
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": "Communigram matrix",
  });
  const activityByCell = options.activityExperiment
    ? activityDescriptorMap(activityCellDescriptors(matrix.rows.length, matrix.columns.length))
    : new Map<string, ActivityCellDescriptor>();
  const workflowByCell = new Map(
    (options.workflow?.cells ?? []).map((status) => [workflowStatusKey(status.rowId, status.columnId), status]),
  );
  const workflowByRelationship = new Map(
    (options.workflow?.relationships ?? []).map((status) => [status.relationshipId, status]),
  );

  if (options.activityExperiment || options.workflow) {
    drawActivityDefinitions(svg);
  }
  drawBackground(svg, width, height);
  drawColumnHeaders(svg, matrix, handlers, options);
  if (options.activityExperiment) {
    drawColumnCoordinateGuides(svg, matrix.columns.length);
  }
  drawRowHierarchySurfaces(svg, matrix.rows);

  for (let rowIndex = 0; rowIndex < matrix.rows.length; rowIndex += 1) {
    const row = matrix.rows[rowIndex];
    const y = matrixMetrics.columnHeaderHeight + rowIndex * matrixMetrics.rowHeight;
    const centerY = y + matrixMetrics.rowHeight / 2;
    rowCenterYs.set(row.id, centerY);
    drawRow(svg, row, rowIndex, y, matrix.columns, handlers, options, activityByCell, workflowByCell);
    if (options.activityExperiment) {
      drawRowCoordinateGuide(svg, rowIndex, y);
    }
    drawConnector(svg, matrix.markersForRow(row.id), centerY, columnIndexes);
  }

  drawRowHierarchyRails(svg, matrix.rows, matrix.columns.length);
  drawMyColumnHighlight(svg, matrix.columns, height, options);
  drawSelectionFrames(svg, matrix, options);
  drawRelationshipArrows(svg, matrix, columnIndexes, rowCenterYs, handlers, options, workflowByRelationship);

  for (const row of matrix.rows) {
    const centerY = rowCenterYs.get(row.id);
    if (centerY !== undefined) {
      drawMarkers(svg, matrix.markersForRow(row.id), centerY, columnIndexes, handlers, options, workflowByCell);
    }
  }

  target.append(svg);
}

function drawBackground(svg: SVGSVGElement, width: number, height: number): void {
  svg.append(el("rect", { x: 0, y: 0, width, height, fill: "#ffffff" }));
}

function drawActivityDefinitions(svg: SVGSVGElement): void {
  const style = document.createElementNS(SVG_NS, "style");
  style.textContent = `
    .matrix-coordinate-pill {
      paint-order: stroke;
      stroke: rgba(255, 255, 255, 0.82);
      stroke-width: 3px;
      stroke-linejoin: round;
    }
    .matrix-activity-base,
    .matrix-activity-ring,
    .matrix-activity-spark,
    .matrix-activity-fill,
    .matrix-activity-breath-ring,
    .matrix-activity-scan,
    .matrix-activity-ripple,
    .matrix-activity-corner-spark,
    .matrix-activity-gate-bar,
    .matrix-activity-gate-diamond {
      pointer-events: none;
      transform-box: fill-box;
      transform-origin: center;
    }
    .matrix-activity-base {
      opacity: 0.18;
      animation: cg-activity-base 3.4s ease-in-out infinite;
    }
    .matrix-activity-ring {
      fill: none;
      stroke-width: 1.6;
      opacity: 0.2;
      animation: cg-activity-ring 3.4s ease-in-out infinite;
    }
    .matrix-activity-spark {
      opacity: 0.52;
      animation: cg-activity-spark 3.4s ease-in-out infinite;
    }
    .matrix-activity-bluePulse .matrix-activity-base { fill: #38bdf8; animation-duration: 2.8s; }
    .matrix-activity-bluePulse .matrix-activity-ring { stroke: #0284c7; animation-duration: 2.8s; }
    .matrix-activity-bluePulse .matrix-activity-spark { fill: #0ea5e9; animation-duration: 2.8s; }
    .matrix-activity-amberGlow .matrix-activity-base { fill: #f59e0b; animation-duration: 3.2s; }
    .matrix-activity-amberGlow .matrix-activity-ring { stroke: #d97706; animation-duration: 3.2s; }
    .matrix-activity-amberGlow .matrix-activity-spark { fill: #fbbf24; animation-duration: 3.2s; }
    .matrix-activity-greenSweep .matrix-activity-base { fill: #22c55e; animation-duration: 3.8s; }
    .matrix-activity-greenSweep .matrix-activity-ring { stroke: #15803d; animation-duration: 3.8s; }
    .matrix-activity-greenSweep .matrix-activity-spark { fill: #86efac; animation-duration: 3.8s; }
    .matrix-activity-violetBreathe .matrix-activity-base { fill: #8b5cf6; animation-duration: 4.2s; }
    .matrix-activity-violetBreathe .matrix-activity-ring { stroke: #6d28d9; animation-duration: 4.2s; }
    .matrix-activity-violetBreathe .matrix-activity-spark { fill: #c4b5fd; animation-duration: 4.2s; }
    .matrix-activity-roseSignal .matrix-activity-base { fill: #fb7185; animation-duration: 3.1s; }
    .matrix-activity-roseSignal .matrix-activity-ring { stroke: #e11d48; animation-duration: 3.1s; }
    .matrix-activity-roseSignal .matrix-activity-spark { fill: #fecdd3; animation-duration: 3.1s; }
    @keyframes cg-activity-base {
      0%, 100% { opacity: 0.14; }
      50% { opacity: 0.42; }
    }
    @keyframes cg-activity-ring {
      0%, 100% { opacity: 0.18; transform: scale(0.96); }
      50% { opacity: 0.64; transform: scale(1.02); }
    }
    @keyframes cg-activity-spark {
      0%, 100% { opacity: 0.18; transform: translateX(-11px) scaleX(0.72); }
      45%, 55% { opacity: 0.6; transform: translateX(11px) scaleX(1); }
    }
    .matrix-activity-fill {
      opacity: 0.16;
    }
    .matrix-activity-breath .matrix-activity-fill {
      animation: cg-activity-breath-fill 3.1s ease-in-out infinite;
    }
    .matrix-activity-breath-ring {
      fill: none;
      stroke-width: 1.6;
      animation: cg-activity-breath-ring 3.1s ease-in-out infinite;
    }
    .matrix-activity-ripple .matrix-activity-fill {
      opacity: 0.1;
    }
    .matrix-activity-ripple {
      fill: none;
      stroke-width: 1.7;
      animation: cg-activity-ripple 2.7s ease-out infinite;
    }
    .matrix-activity-ripple.delayed {
      animation-delay: 0.9s;
    }
    .matrix-activity-scan .matrix-activity-fill {
      opacity: 0.12;
    }
    .matrix-activity-scan {
      opacity: 0.68;
      animation: cg-activity-scan 2.35s ease-in-out infinite;
    }
    .matrix-activity-corner-spark {
      animation: cg-activity-corner-spark 2.2s ease-in-out infinite;
    }
    .matrix-activity-corner-spark.alt {
      animation-delay: 1.1s;
    }
    .matrix-activity-gate .matrix-activity-fill {
      opacity: 0.22;
    }
    .matrix-activity-gate-bar {
      animation: cg-activity-gate-bar 2.6s ease-in-out infinite;
    }
    .matrix-activity-gate-diamond {
      animation: cg-activity-gate-diamond 2.6s ease-in-out infinite;
    }
    @keyframes cg-activity-breath-fill {
      0%, 100% { opacity: 0.13; transform: scale(0.98); }
      50% { opacity: 0.43; transform: scale(1.02); }
    }
    @keyframes cg-activity-breath-ring {
      0%, 100% { opacity: 0.2; transform: scale(0.92); }
      50% { opacity: 0.72; transform: scale(1.04); }
    }
    @keyframes cg-activity-ripple {
      0% { opacity: 0.58; transform: scale(0.28); }
      70% { opacity: 0.18; }
      100% { opacity: 0; transform: scale(1.16); }
    }
    @keyframes cg-activity-scan {
      0%, 100% { opacity: 0.18; transform: translateX(-17px) scaleX(0.62); }
      50% { opacity: 0.74; transform: translateX(17px) scaleX(1); }
    }
    @keyframes cg-activity-corner-spark {
      0%, 100% { opacity: 0.2; transform: scale(0.65); }
      45%, 55% { opacity: 0.82; transform: scale(1.22); }
    }
    @keyframes cg-activity-gate-bar {
      0%, 100% { opacity: 0.34; transform: translateX(-10px) scaleX(0.55); }
      50% { opacity: 0.9; transform: translateX(10px) scaleX(1.08); }
    }
    @keyframes cg-activity-gate-diamond {
      0%, 100% { opacity: 0.44; transform: rotate(45deg) scale(0.78); }
      50% { opacity: 0.9; transform: rotate(45deg) scale(1.04); }
    }
    .workflow-status-layer,
    .workflow-status-layer * {
      pointer-events: none;
      transform-box: fill-box;
      transform-origin: center;
    }
    .workflow-status-keyline {
      fill: none;
      stroke: rgba(255, 255, 255, 0.94);
      stroke-width: 5.4;
    }
    .workflow-status-ring {
      fill: none;
      stroke-width: 2.8;
      stroke-linecap: round;
    }
    .workflow-status-WORKING .workflow-status-ring { stroke: #1677d2; }
    .workflow-status-DELIVERED .workflow-status-ring { stroke: #078f9a; }
    .workflow-status-REVIEW_PENDING .workflow-status-ring { stroke: #b66a0a; }
    .workflow-status-PARTIAL .workflow-status-ring { stroke: #b66a0a; }
    .workflow-status-APPROVED .workflow-status-ring { stroke: #16845b; }
    .workflow-status-CHANGES_REQUESTED .workflow-status-ring { stroke: #c05a0c; }
    .workflow-status-AT_RISK .workflow-status-ring { stroke: #b77908; }
    .workflow-status-BLOCKED .workflow-status-ring { stroke: #b42318; }
    .workflow-status-WORKING .workflow-status-ring {
      animation: cg-workflow-breathe 3.2s ease-in-out infinite;
    }
    .workflow-status-fresh .workflow-status-ring {
      animation: cg-workflow-confirm 760ms ease-out 1;
    }
    .workflow-status-fresh .workflow-status-event-ring {
      animation: cg-workflow-event 900ms ease-out 1;
    }
    .workflow-status-symbol {
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 1.8;
    }
    .workflow-status-event-ring {
      fill: none;
      opacity: 0;
      stroke-width: 1.8;
    }
    .workflow-cell-attention {
      pointer-events: none;
      transform-box: fill-box;
      transform-origin: center;
    }
    .workflow-status-entry .workflow-status-ring,
    .workflow-status-replay .workflow-status-ring {
      animation: cg-workflow-confirm 760ms ease-out 1;
    }
    .workflow-status-entry .workflow-status-event-ring,
    .workflow-status-replay .workflow-status-event-ring {
      animation: cg-workflow-event 900ms ease-out 1;
    }
    .workflow-surface-entry,
    .workflow-surface-replay {
      animation: cg-workflow-surface 900ms ease-out 1;
    }
    .workflow-delivery-packet {
      filter: drop-shadow(0 1px 2px rgba(15, 118, 110, 0.32));
      pointer-events: none;
    }
    @keyframes cg-workflow-breathe {
      0%, 100% { opacity: 0.72; transform: scale(0.98); }
      50% { opacity: 1; transform: scale(1.06); }
    }
    @keyframes cg-workflow-confirm {
      0% { opacity: 0.35; transform: scale(0.7); }
      55% { opacity: 1; transform: scale(1.18); }
      100% { opacity: 1; transform: scale(1); }
    }
    @keyframes cg-workflow-event {
      0% { opacity: 0.7; transform: scale(0.68); }
      100% { opacity: 0; transform: scale(1.75); }
    }
    @keyframes cg-workflow-surface {
      0% { opacity: 0.32; }
      44% { opacity: 1; }
      100% { opacity: 0.78; }
    }
    @media (prefers-reduced-motion: reduce) {
      .matrix-activity-base,
      .matrix-activity-ring,
      .matrix-activity-spark,
      .matrix-activity-fill,
      .matrix-activity-breath-ring,
      .matrix-activity-scan,
      .matrix-activity-ripple,
      .matrix-activity-corner-spark,
      .matrix-activity-gate-bar,
      .matrix-activity-gate-diamond,
      .workflow-status-ring,
      .workflow-status-event-ring,
      .workflow-cell-attention {
        animation: none;
      }
      .matrix-activity-base { opacity: 0.3; }
      .matrix-activity-ring { opacity: 0.42; }
      .matrix-activity-spark { opacity: 0.26; }
      .matrix-activity-fill { opacity: 0.3; }
      .matrix-activity-breath-ring,
      .matrix-activity-ripple,
      .matrix-activity-corner-spark,
      .matrix-activity-gate-bar,
      .matrix-activity-gate-diamond { opacity: 0.46; }
      .workflow-status-event-ring,
      .workflow-delivery-packet { display: none; }
    }
  `;
  svg.append(style);
}

function drawColumnHeaders(
  svg: SVGSVGElement,
  matrix: CommunigramMatrixProjection,
  handlers: SvgMatrixHandlers,
  options: SvgMatrixRenderOptions,
): void {
  drawColumnGroupBranches(svg, matrix.columns, options);

  matrix.columns.forEach((column, index) => {
    drawColumnHeaderContent(svg, column, index, handlers, options);
  });

  drawColumnDisclosureControls(svg, matrix.columns, handlers, options);
}

function drawColumnHeaderContent(
  svg: SVGSVGElement,
  column: CommunigramMatrixProjection["columns"][number],
  index: number,
  handlers: SvgMatrixHandlers,
  options: SvgMatrixRenderOptions,
): void {
  const x = columnLeftX(index);
  const selected = options.selectedColumnId === column.id;
  const openGroupColumn = column.expandable && !column.collapsed;
  const collapsedGroupColumn = column.expandable && column.collapsed;
  const label = openGroupColumn ? "" : compactColumnLabel(column.label);
  const isMyColumn = options.myColumnId === column.id;

  if (!collapsedGroupColumn) {
    if (openGroupColumn) {
      const tabY = columnTreeLayout.leafTopY - 0.5;
      svg.append(
        el("rect", {
          x,
          y: tabY,
          width: matrixMetrics.columnWidth,
          height: matrixMetrics.columnHeaderHeight - tabY - 1,
          fill: selected ? colors.selected : isMyColumn ? colors.myColumnHeader : columnLeafFill(column, options.visualTone),
          stroke: "transparent",
          "pointer-events": "none",
        }),
      );
    } else {
      const frame = columnLeafTabFrameDescriptor(column, index, options.visualTone);
      if (frame) {
        svg.append(
          el("rect", {
            x,
            y: frame.y,
            width: matrixMetrics.columnWidth,
            height: frame.height,
            fill: frame.backdropFill,
            "pointer-events": "none",
          }),
        );
        svg.append(
          el("path", {
            d: frame.fillPath,
            fill: selected ? colors.selected : isMyColumn ? colors.myColumnHeader : frame.tabFill,
            stroke: "none",
            "pointer-events": "none",
          }),
        );
        svg.append(
          el("path", {
            d: frame.outlinePath,
            fill: "none",
            stroke: selected ? colors.relationship : isMyColumn ? colors.myColumnStroke : columnOutlineStroke(options.visualTone, 0.24),
            "stroke-width": selected ? 2.4 : isMyColumn ? 1.6 : 1,
            "pointer-events": "none",
          }),
        );
      }
    }
  }

  if (!openGroupColumn) {
    if (isMyColumn) {
      svg.append(
        el("rect", {
          x: x + 11,
          y: columnTreeLayout.leafTopY + 3,
          width: matrixMetrics.columnWidth - 22,
          height: 10,
          rx: 5,
          fill: colors.myColumnChip,
          stroke: colors.myColumnStroke,
          "stroke-width": 0.8,
          "pointer-events": "none",
        }),
      );
      svg.append(
        text("YOU", x + matrixMetrics.columnWidth / 2, columnTreeLayout.leafTopY + 10.5, {
          weight: 800,
          size: 6.5,
          color: colors.myColumnChipText,
          anchor: "middle",
        }),
      );
    }
    svg.append(
      text(label, x + matrixMetrics.columnWidth / 2, isMyColumn ? columnTreeLayout.leafLabelY + 5 : columnTreeLayout.leafLabelY, {
        weight: 850,
        size: label.length > 4 ? 9.2 : 10.5,
        color: columnLeafTextColor(column, options.visualTone),
        className: "matrix-column-label",
        anchor: "middle",
      }),
    );
  }

  const hitArea = el("rect", {
    x,
    y: columnTreeLayout.leafTopY,
    width: matrixMetrics.columnWidth,
    height: matrixMetrics.columnHeaderHeight - columnTreeLayout.leafTopY,
    fill: "transparent",
    role: "button",
    tabindex: 0,
    "pointer-events": "all",
    "aria-label": column.collapsed ? `Expand column ${column.label}` : `Select column ${column.label}`,
  });
  addTitle(hitArea, column.collapsed ? `Expand ${column.label}` : `${column.label}\n${column.type} hierarchy level ${column.depth}`);
  bindActivation(hitArea, (position) => {
    if (column.collapsed) {
      handlers.toggleColumn(column.id);
    } else {
      handlers.selectColumn?.(column.id, position);
    }
  });
  bindContextMenu(hitArea, (position) => handlers.openContextMenu?.({ type: "column", columnId: column.id }, position));
  svg.append(hitArea);
}

export function myColumnHighlightDescriptor(
  columns: CommunigramMatrixProjection["columns"],
  height: number,
  myColumnId?: string,
): MyColumnHighlightDescriptor | undefined {
  if (!myColumnId) {
    return undefined;
  }
  const columnIndex = columns.findIndex((column) => column.id === myColumnId);
  if (columnIndex < 0) {
    return undefined;
  }
  return {
    columnId: myColumnId,
    label: "Your resource column",
    x: columnLeftX(columnIndex) + 1,
    y: columnTreeLayout.leafTopY,
    width: matrixMetrics.columnWidth - 2,
    height: height - matrixMetrics.outerPadding - columnTreeLayout.leafTopY,
  };
}

function drawMyColumnHighlight(
  svg: SVGSVGElement,
  columns: CommunigramMatrixProjection["columns"],
  height: number,
  options: SvgMatrixRenderOptions,
): void {
  const descriptor = myColumnHighlightDescriptor(columns, height, options.myColumnId);
  if (!descriptor) {
    return;
  }
  const highlight = el("path", {
    d: roundedTopRectPath(descriptor.x, descriptor.y, descriptor.width, descriptor.height, 8),
    fill: colors.myColumnFill,
    stroke: colors.myColumnStroke,
    "stroke-width": 1.55,
    opacity: 0.95,
    "pointer-events": "none",
    class: "matrix-my-column-highlight",
  });
  addTitle(highlight, descriptor.label);
  svg.append(highlight);
}

function drawColumnGroupBranches(
  svg: SVGSVGElement,
  columns: CommunigramMatrixProjection["columns"],
  options: SvgMatrixRenderOptions,
): void {
  columnGroupTabDescriptors(columns, options.visualTone).forEach((tab) => {
    const column = columns.find((candidate) => candidate.id === tab.columnId);
    if (!column) {
      return;
    }
    const layout = tab.layout;
    const selected = options.selectedColumnId === column.id;
    svg.append(
      el("path", {
        d: tab.groupPath,
        fill: selected && tab.collapsed ? colors.selected : layout.tabFill,
        stroke: "none",
        "pointer-events": "none",
      }),
    );
    svg.append(
      el("path", {
        d: columnGroupOutlinePath(layout, tab.collapsed ? matrixMetrics.columnHeaderHeight - 1 : undefined),
        fill: "none",
          stroke: selected ? colors.relationship : columnOutlineStroke(options.visualTone, 0.34),
        "stroke-width": selected ? 2 : 1.2,
        "stroke-linejoin": "round",
        "stroke-linecap": "square",
        "pointer-events": "none",
      }),
    );
    if (layout.showLabel) {
      const buttonSize = 19;
      const buttonX = tab.collapsed ? layout.x + layout.width / 2 - buttonSize / 2 : layout.x + 8;
      const buttonY = layout.y + 10;
      svg.append(
        el("rect", {
          x: buttonX,
          y: buttonY,
          width: buttonSize,
          height: buttonSize,
          rx: 6,
          fill: "rgba(255, 255, 255, 0.88)",
          stroke: "#ffffff",
          "stroke-width": 1.8,
          "pointer-events": "none",
        }),
      );
      svg.append(
        text(tab.collapsed ? "+" : "-", buttonX + buttonSize / 2, buttonY + 13.5, {
          weight: 950,
          size: 12,
          color: "#175d92",
          anchor: "middle",
        }),
      );
      if (!tab.collapsed) {
        wrappedText(svg, layout.label, layout.x + 34, layout.y + (layout.depth === 0 ? 19 : 17), 15, 2, {
          weight: 850,
          size: layout.depth === 0 ? 15 : 13.4,
          color: layout.tabTextColor,
          className: "matrix-column-label",
          maxCharsPerLine: Math.max(3, Math.floor((layout.width - 42) / (layout.depth === 0 ? 8 : 7.2))),
        });
      }
    }
  });
}

function drawColumnDisclosureControls(
  svg: SVGSVGElement,
  columns: CommunigramMatrixProjection["columns"],
  handlers: SvgMatrixHandlers,
  options: SvgMatrixRenderOptions,
): void {
  columnGroupTabDescriptors(columns, options.visualTone).forEach((tab) => {
    const hitArea = el("rect", {
      x: tab.hitX,
      y: tab.hitY,
      width: tab.hitWidth,
      height: tab.hitHeight,
      fill: "transparent",
      role: "button",
      tabindex: 0,
      "pointer-events": "all",
      "aria-label": tab.ariaLabel,
    });
    addTitle(hitArea, tab.title);
    bindActivation(hitArea, () => handlers.toggleColumn(tab.columnId));
    svg.append(hitArea);
  });
}

export function columnGroupTabDescriptors(
  columns: CommunigramMatrixProjection["columns"],
  visualTone: MatrixVisualTone = "primary",
): ColumnGroupTabDescriptor[] {
  return columns.flatMap((column, index) => {
    if (!column.expandable) {
      return [];
    }

    const layout = columnGroupLayout(column, index, columns, visualTone);
    const hitBottomY = column.collapsed ? matrixMetrics.columnHeaderHeight : columnTreeLayout.leafTopY;
    const groupBottomY = column.collapsed ? matrixMetrics.columnHeaderHeight - 1 : columnTreeLayout.leafTopY;
    return [
      {
        ariaLabel: `${column.collapsed ? "Expand" : "Collapse"} column group ${column.label}`,
        collapsed: column.collapsed,
        columnId: column.id,
        groupPath: columnGroupPath(layout, groupBottomY),
        hitHeight: hitBottomY - layout.y,
        hitWidth: layout.width,
        hitX: layout.x,
        hitY: layout.y,
        layout,
        title: `${column.collapsed ? "Expand" : "Collapse"} ${column.label}`,
        y: layout.y,
      },
    ];
  });
}

function columnGroupLayout(
  column: CommunigramMatrixProjection["columns"][number],
  index: number,
  columns: CommunigramMatrixProjection["columns"],
  visualTone: MatrixVisualTone = "primary",
) {
  const endIndex = lastVisibleDescendantIndex(columns, index);
  const topLevel = column.depth === 0;
  const x = columnLeftX(index);
  const y = columnGroupY(column.depth);
  const width = Math.max(matrixMetrics.columnWidth, columnLeftX(endIndex + 1) - x);
  const height = Math.max(18, columnTreeLayout.leafTopY - y);
  const compactLabel = compactColumnLabel(column.label);
  const label = groupHeaderLabel(column.label, compactLabel, width, topLevel);
  return {
    depth: column.depth,
    height,
    label,
    radius: topLevel ? 10 : 9,
    showLabel: width >= 42,
    tabFill: columnHeaderFill(column, visualTone),
    tabTextColor: columnGroupTextColor(column, visualTone),
    width,
    x,
    y,
  };
}

function columnGroupPath(layout: ReturnType<typeof columnGroupLayout>, bottomY: number = columnTreeLayout.leafTopY): string {
  return roundedTopRectPath(layout.x, layout.y, layout.width, bottomY - layout.y + 0.75, layout.radius);
}

function columnGroupOutlinePath(layout: ReturnType<typeof columnGroupLayout>, bottomY: number = columnTreeLayout.leafTopY): string {
  return roundedTopOutlinePath(layout.x, layout.y, layout.width, bottomY - layout.y, layout.radius);
}

function groupHeaderLabel(fullLabel: string, compactLabel: string, width: number, topLevel: boolean): string {
  const availableCharacters = Math.max(1, Math.floor((width - 48) / (topLevel ? 8 : 7)));
  if (fullLabel.length <= availableCharacters) {
    return fullLabel;
  }
  return compactLabel;
}

function columnGroupY(depth: number): number {
  if (depth === 0) {
    return columnTreeLayout.topGroupY;
  }
  return columnTreeLayout.groupStartY + Math.min(depth - 1, 3) * columnTreeLayout.groupStep;
}

function lastVisibleDescendantIndex(columns: CommunigramMatrixProjection["columns"], index: number): number {
  const depth = columns[index].depth;
  let endIndex = index;
  for (let scanIndex = index + 1; scanIndex < columns.length; scanIndex += 1) {
    if (columns[scanIndex].depth <= depth) {
      break;
    }
    endIndex = scanIndex;
  }
  return endIndex;
}

function columnGroupTextColor(
  column: CommunigramMatrixProjection["columns"][number],
  visualTone: MatrixVisualTone = "primary",
): string {
  if (visualTone === "secondary") {
    return column.depth <= 1 ? "#17202b" : "#253141";
  }
  return column.depth <= 1 ? "#0f2638" : colors.text;
}

function columnLeafTextColor(
  column: CommunigramMatrixProjection["columns"][number],
  visualTone: MatrixVisualTone = "primary",
): string {
  return column.collapsed ? columnGroupTextColor(column, visualTone) : colors.text;
}

function drawRowHierarchySurfaces(svg: SVGSVGElement, rows: readonly ProjectedMatrixRow[]): void {
  rows.forEach((row, index) => {
    if (row.type !== "project" && row.type !== "wbs") {
      return;
    }

    const project = row.type === "project";
    const x = rowSurfaceX(row);
    const y = rowSurfaceTopY(row, index);
    const endIndex = rowSurfaceEndIndex(rows, index);
    const bottomY = rowSurfaceBottomY(rows, index);
    const height = Math.max(matrixMetrics.rowHeight - 4, bottomY - y);
    const width = matrixMetrics.rowHeaderWidth - x - 1;
    const radius = project ? 18 : 16;
    const fill = project ? colors.projectSurface : colors.wbsSurface;
    const stroke = project ? colors.projectSurfaceStroke : colors.wbsSurfaceStroke;
    const fillOpacity = project ? 0.72 : 0.78;
    const strokeOpacity = project ? 0.58 : 0.7;

    svg.append(
      el("path", {
        d: roundedLeftSurfacePath(x, y, width, height, radius),
        fill,
        opacity: fillOpacity,
        "pointer-events": "none",
      }),
    );
    svg.append(
      el("rect", {
        x: x + 5,
        y: y + 11,
        width: project ? 4 : 4.5,
        height: Math.max(1, height - 22),
        rx: 2.5,
        fill: stroke,
        opacity: project ? 0.58 : 0.72,
        "pointer-events": "none",
      }),
    );
  });
}

function drawRowHierarchyRails(svg: SVGSVGElement, rows: readonly ProjectedMatrixRow[], columnCount: number): void {
  rowHierarchyRailDescriptors(rows, columnCount).forEach((rail) => {
    svg.append(
      el("path", {
        d: rail.path,
        fill: "none",
        stroke: rail.stroke,
        "stroke-width": rail.strokeWidth,
        opacity: rail.strokeOpacity,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "pointer-events": "none",
      }),
    );
  });
}

export function rowHierarchyRailDescriptors(
  rows: readonly ProjectedMatrixRow[],
  columnCount: number,
): RowHierarchyRailDescriptor[] {
  const matrixRightX = matrixMetrics.rowHeaderWidth + Math.max(0, columnCount) * matrixMetrics.columnWidth - 6;
  return rows.flatMap((row, index) => {
    if (row.type !== "project" && row.type !== "wbs") {
      return [];
    }

    const project = row.type === "project";
    const x = rowSurfaceX(row);
    const y = rowSurfaceTopY(row, index);
    const endIndex = rowSurfaceEndIndex(rows, index);
    const bottomY = rowSurfaceBottomY(rows, index);
    const radius = project ? 18 : 16;
    const stroke = project ? colors.projectSurfaceStroke : colors.wbsSurfaceStroke;
    const rightX = rowRailRightX(row, columnCount, matrixRightX);
    return [
      {
        bottomY,
        matrixRightX: rightX,
        path: roundedSurfaceOutlinePath(x, y, Math.max(1, rightX - x), bottomY - y, radius),
        rowId: row.id,
        stroke,
        strokeOpacity: project ? 0.62 : 0.76,
        strokeWidth: project ? 1.55 : 1.7,
        x,
        y,
      },
    ];
  });
}

function rowRailRightX(row: ProjectedMatrixRow, columnCount: number, defaultRightX: number): number {
  if (row.type === "project") {
    return railRightXWithOverhang(columnCount, 20);
  }
  if (row.type === "wbs") {
    return railRightXWithOverhang(columnCount, 8);
  }
  return defaultRightX;
}

function railRightXWithOverhang(columnCount: number, overhang: number): number {
  const columnAreaRightX = matrixMetrics.rowHeaderWidth + Math.max(0, columnCount) * matrixMetrics.columnWidth;
  const defaultRightX = columnAreaRightX - 6;
  return Math.min(columnAreaRightX + overhang, defaultRightX + matrixMetrics.outerPadding - 6);
}

function rowSurfaceEndIndex(rows: readonly ProjectedMatrixRow[], index: number): number {
  const depth = rows[index].depth;
  for (let scanIndex = index + 1; scanIndex < rows.length; scanIndex += 1) {
    if (rows[scanIndex].depth <= depth) {
      return scanIndex;
    }
  }
  return rows.length;
}

function rowSurfaceX(row: ProjectedMatrixRow): number {
  if (row.type === "project") {
    return 8;
  }
  if (row.type === "wbs") {
    return 28 + Math.max(0, row.depth - 1) * 22;
  }
  return 0;
}

function rowSurfaceTopY(row: ProjectedMatrixRow, index: number): number {
  return row.type === "project" ? rowTopY(index) : rowTopY(index) + 2;
}

function rowSurfaceBottomY(rows: readonly ProjectedMatrixRow[], index: number): number {
  return rowTopY(rowSurfaceEndIndex(rows, index)) - 2;
}

function drawRow(
  svg: SVGSVGElement,
  row: ProjectedMatrixRow,
  rowIndex: number,
  y: number,
  columns: CommunigramMatrixProjection["columns"],
  handlers: SvgMatrixHandlers,
  options: SvgMatrixRenderOptions,
  activityByCell: ReadonlyMap<string, ActivityCellDescriptor>,
  workflowByCell: ReadonlyMap<string, MatrixCellWorkflowStatus>,
): void {
  const selected = options.selectedRowId === row.id;
  const selectedColumnId = options.selectedColumnId;

  svg.append(
    el("rect", {
      x: 0,
      y,
      width: matrixMetrics.rowHeaderWidth,
      height: matrixMetrics.rowHeight,
      fill: selected ? "rgba(255, 250, 240, 0.74)" : rowHeaderFill(row),
      stroke: "transparent",
    }),
  );
  if (!selected) {
    const leafBand = leafRowHeaderBandDescriptor(row);
    if (leafBand) {
      svg.append(
        el("rect", {
          x: leafBand.x,
          y,
          width: leafBand.width,
          height: matrixMetrics.rowHeight,
          fill: leafBand.fill,
          "pointer-events": "none",
        }),
      );
    }
  }

  for (let column = 0; column < columns.length; column += 1) {
    const projectedColumn = columns[column];
    const cellSelected = options.selectedCell?.rowId === row.id && options.selectedCell.columnId === projectedColumn.id;
    const markerSelected = options.selectedMarker?.rowId === row.id && options.selectedMarker.columnId === projectedColumn.id;
    const rowHighlighted = selected;
    const columnHighlighted = selectedColumnId === projectedColumn.id;
    const cellX = columnLeftX(column);
    const workflowStatus = workflowByCell.get(workflowStatusKey(row.id, projectedColumn.id));
    svg.append(
      el("rect", {
        x: cellX,
        y,
        width: matrixMetrics.columnWidth,
        height: matrixMetrics.rowHeight,
        fill: matrixCellFill(
          row,
          projectedColumn,
          rowHighlighted,
          columnHighlighted,
          cellSelected || markerSelected,
          options.visualTone,
        ),
        stroke: cellSelected || markerSelected ? colors.relationship : "transparent",
        "stroke-width": cellSelected || markerSelected ? 2 : 1,
      }),
    );
    const activity = activityByCell.get(activityCellKey(rowIndex, column));
    if (activity) {
      drawActivityCell(svg, activity, cellX, y, options.activityVariant ?? "calm");
    }
    if (workflowStatus) {
      drawWorkflowCellSurface(svg, workflowStatus, cellX, y, options.workflowEntryAnimation ?? false);
    }
    const cellHitArea = el("rect", {
      x: cellX,
      y,
      width: matrixMetrics.columnWidth,
      height: matrixMetrics.rowHeight,
      fill: "transparent",
      role: "button",
      tabindex: 0,
      "pointer-events": "all",
      "aria-label": `Select cell ${displayName(row.shortName, row.name, row.id)} / ${projectedColumn.label}${workflowStatus ? `. ${workflowStatus.summary}` : ""}`,
      "data-row-id": row.id,
      "data-column-id": projectedColumn.id,
      "data-matrix-side": options.matrixSide,
    });
    addTitle(
      cellHitArea,
      `${displayName(row.shortName, row.name, row.id)}\n${projectedColumn.label}${workflowStatus ? `\n\n${workflowStatusTooltip(workflowStatus)}` : ""}`,
    );
    if (options.relationshipDragEnabled) {
      bindRelationshipDrag(cellHitArea, svg, row.id, handlers, options.matrixSide);
    }
    if (workflowStatus) {
      bindWorkflowCellReplay(cellHitArea, svg, row.id, projectedColumn.id);
    }
    bindActivation(cellHitArea, (position) => handlers.selectCell?.(row.id, projectedColumn.id, position));
    bindDoubleClick(cellHitArea, (position) => handlers.openMarkerMenu?.(row.id, projectedColumn.id, position));
    bindContextMenu(cellHitArea, (position) => handlers.openMarkerMenu?.(row.id, projectedColumn.id, position));
    svg.append(cellHitArea);
  }

  if (row.milestone) {
    drawMilestoneGateLine(svg, y, columns.length);
  }

  if (selected) {
    svg.append(
      el("rect", {
        x: 0,
        y,
        width: 5,
        height: matrixMetrics.rowHeight,
        fill: colors.relationship,
      }),
    );
  }

  const hitArea = el("rect", {
    x: 0,
    y,
    width: matrixMetrics.rowHeaderWidth,
    height: matrixMetrics.rowHeight,
    fill: "transparent",
    role: "button",
    tabindex: 0,
    "pointer-events": "all",
    "aria-label": `Select row ${displayName(row.shortName, row.name, row.id)}`,
    "data-row-id": row.id,
    "data-matrix-side": options.matrixSide,
  });
  bindActivation(hitArea, (position) => handlers.selectRow(row.id, position));
  bindDoubleClick(hitArea, (position) => handlers.openRowEditor?.(row.id, position));
  bindContextMenu(hitArea, (position) => handlers.openContextMenu?.({ type: "row", rowId: row.id }, position));
  svg.append(hitArea);

  drawRowLabel(svg, row, y, options);
  drawRowDisclosure(svg, row, y, handlers);
  if (shouldShowRelationshipSourceBox(options, row.id)) {
    svg.append(
      el("rect", {
        x: 4,
        y: y + 4,
        width: matrixMetrics.rowHeaderWidth - 8,
        height: matrixMetrics.rowHeight - 8,
        rx: 6,
        fill: "none",
        stroke: colors.relationship,
        "stroke-width": 2,
        "stroke-dasharray": "4 4",
        "pointer-events": "none",
      }),
    );
  }
}

function drawWorkflowCellSurface(
  svg: SVGSVGElement,
  status: MatrixCellWorkflowStatus,
  x: number,
  y: number,
  entryAnimation: boolean,
): void {
  if (status.state !== "BLOCKED" && status.state !== "CHANGES_REQUESTED" && status.state !== "AT_RISK") {
    return;
  }
  const tone = workflowTone(status.state);
  svg.append(
    el("rect", {
      class: `workflow-cell-attention${entryAnimation ? " workflow-surface-entry" : ""}`,
      x: x + 2,
      y: y + 2,
      width: matrixMetrics.columnWidth - 4,
      height: matrixMetrics.rowHeight - 4,
      rx: 6,
      fill: tone.soft,
      stroke: "none",
      "data-workflow-row-id": status.rowId,
      "data-workflow-column-id": status.columnId,
    }),
  );
  svg.append(
    el("path", {
      class: `workflow-cell-attention${entryAnimation ? " workflow-surface-entry" : ""}`,
      d: `M ${x + matrixMetrics.columnWidth - 10} ${y + 2} L ${x + matrixMetrics.columnWidth - 2} ${y + 2} L ${x + matrixMetrics.columnWidth - 2} ${y + 10} Z`,
      fill: tone.accent,
      opacity: 0.78,
      "data-workflow-row-id": status.rowId,
      "data-workflow-column-id": status.columnId,
    }),
  );
}

function drawColumnCoordinateGuides(svg: SVGSVGElement, columnCount: number): void {
  for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
    const x = columnLeftX(columnIndex) + 5;
    const y = columnTreeLayout.leafTopY + 13;
    svg.append(
      text(columnCoordinateLabel(columnIndex), x, y, {
        className: "matrix-coordinate-pill",
        color: "rgba(15, 38, 56, 0.58)",
        size: 8.2,
        weight: 850,
      }),
    );
  }
}

function drawRowCoordinateGuide(svg: SVGSVGElement, rowIndex: number, y: number): void {
  svg.append(
    text(String(rowIndex + 1), matrixMetrics.rowHeaderWidth - 18, y + matrixMetrics.rowHeight / 2 + 4, {
      anchor: "middle",
      className: "matrix-coordinate-pill",
      color: "rgba(15, 38, 56, 0.48)",
      size: 8.6,
      weight: 850,
    }),
  );
}

function drawActivityCell(
  svg: SVGSVGElement,
  activity: ActivityCellDescriptor,
  x: number,
  y: number,
  variant: ActivityAnimationVariant,
): void {
  if (variant === "expressive") {
    drawExpressiveActivityCell(svg, activity, x, y);
    return;
  }
  drawCalmActivityCell(svg, activity, x, y);
}

function drawCalmActivityCell(
  svg: SVGSVGElement,
  activity: ActivityCellDescriptor,
  x: number,
  y: number,
): void {
  const group = el("g", {
    class: `matrix-activity-hum matrix-activity-${activity.style}`,
    "data-activity-cell": activity.coordinate,
    "data-activity-variant": "calm",
    "pointer-events": "none",
  });
  group.append(
    el("rect", {
      class: "matrix-activity-base",
      x: x + 4,
      y: y + 4,
      width: matrixMetrics.columnWidth - 8,
      height: matrixMetrics.rowHeight - 8,
      rx: 8,
    }),
  );
  group.append(
    el("rect", {
      class: "matrix-activity-ring",
      x: x + 6,
      y: y + 6,
      width: matrixMetrics.columnWidth - 12,
      height: matrixMetrics.rowHeight - 12,
      rx: 7,
    }),
  );
  group.append(
    el("rect", {
      class: "matrix-activity-spark",
      x: x + matrixMetrics.columnWidth / 2 - 6,
      y: y + 7,
      width: 12,
      height: matrixMetrics.rowHeight - 14,
      rx: 6,
    }),
  );
  const label = text(activity.coordinate, x + matrixMetrics.columnWidth - 5, y + 12, {
    anchor: "end",
    className: "matrix-coordinate-pill",
    color: "rgba(15, 23, 42, 0.72)",
    size: 8,
    weight: 900,
  });
  group.append(label);
  svg.append(group);
}

function drawExpressiveActivityCell(
  svg: SVGSVGElement,
  activity: ActivityCellDescriptor,
  x: number,
  y: number,
): void {
  const profile = activityMotionProfile(activity.style);
  const group = el("g", {
    class: `matrix-activity-hum matrix-activity-${activity.style} matrix-activity-${profile.motion}`,
    "data-activity-cell": activity.coordinate,
    "data-activity-motion": profile.motion,
    "data-activity-variant": "expressive",
    "pointer-events": "none",
  });
  group.append(
    el("rect", {
      class: "matrix-activity-fill",
      x: x + 4,
      y: y + 4,
      width: matrixMetrics.columnWidth - 8,
      height: matrixMetrics.rowHeight - 8,
      rx: 8,
      fill: profile.fill,
    }),
  );
  drawExpressiveActivityMotion(group, profile, x, y);
  const label = text(activity.coordinate, x + matrixMetrics.columnWidth - 5, y + 12, {
    anchor: "end",
    className: "matrix-coordinate-pill",
    color: "rgba(15, 23, 42, 0.72)",
    size: 8,
    weight: 900,
  });
  group.append(label);
  svg.append(group);
}

function drawExpressiveActivityMotion(
  group: SVGGElement,
  profile: ActivityMotionProfile,
  x: number,
  y: number,
): void {
  switch (profile.motion) {
    case "breath":
      drawBreathingActivity(group, profile, x, y);
      break;
    case "ripple":
      drawRippleActivity(group, profile, x, y);
      break;
    case "scan":
      drawScanActivity(group, profile, x, y);
      break;
    case "cornerSparks":
      drawCornerSparkActivity(group, profile, x, y);
      break;
    case "gateBand":
      drawGateBandActivity(group, profile, x, y);
      break;
  }
}

function drawBreathingActivity(group: SVGGElement, profile: ActivityMotionProfile, x: number, y: number): void {
  group.append(
    el("rect", {
      class: "matrix-activity-breath-ring",
      x: x + 6,
      y: y + 6,
      width: matrixMetrics.columnWidth - 12,
      height: matrixMetrics.rowHeight - 12,
      rx: 7,
      stroke: profile.accent,
    }),
  );
  group.append(
    el("rect", {
      class: "matrix-activity-breath-ring delayed",
      x: x + 12,
      y: y + 10,
      width: matrixMetrics.columnWidth - 24,
      height: matrixMetrics.rowHeight - 20,
      rx: 5,
      stroke: profile.accent,
    }),
  );
}

function drawRippleActivity(group: SVGGElement, profile: ActivityMotionProfile, x: number, y: number): void {
  const center = activityCellCenter(x, y);
  group.append(
    el("ellipse", {
      class: "matrix-activity-ripple",
      cx: center.x,
      cy: center.y,
      rx: 19,
      ry: 15,
      stroke: profile.accent,
    }),
  );
  group.append(
    el("ellipse", {
      class: "matrix-activity-ripple delayed",
      cx: center.x,
      cy: center.y,
      rx: 19,
      ry: 15,
      stroke: profile.accent,
    }),
  );
}

function drawScanActivity(group: SVGGElement, profile: ActivityMotionProfile, x: number, y: number): void {
  group.append(
    el("rect", {
      class: "matrix-activity-scan",
      x: x + matrixMetrics.columnWidth / 2 - 4,
      y: y + 5,
      width: 8,
      height: matrixMetrics.rowHeight - 10,
      rx: 4,
      fill: profile.accent,
    }),
  );
  group.append(
    el("line", {
      x1: x + 8,
      y1: y + 9,
      x2: x + matrixMetrics.columnWidth - 8,
      y2: y + 9,
      stroke: profile.accent,
      "stroke-width": 1.3,
      opacity: 0.38,
    }),
  );
  group.append(
    el("line", {
      x1: x + 8,
      y1: y + matrixMetrics.rowHeight - 9,
      x2: x + matrixMetrics.columnWidth - 8,
      y2: y + matrixMetrics.rowHeight - 9,
      stroke: profile.accent,
      "stroke-width": 1.3,
      opacity: 0.38,
    }),
  );
}

function drawCornerSparkActivity(group: SVGGElement, profile: ActivityMotionProfile, x: number, y: number): void {
  const sparkPoints = [
    [x + 11, y + 10, ""],
    [x + matrixMetrics.columnWidth - 11, y + 10, "alt"],
    [x + 11, y + matrixMetrics.rowHeight - 10, "alt"],
    [x + matrixMetrics.columnWidth - 11, y + matrixMetrics.rowHeight - 10, ""],
  ] as const;
  for (const [cx, cy, extraClass] of sparkPoints) {
    group.append(
      el("circle", {
        class: `matrix-activity-corner-spark ${extraClass}`,
        cx,
        cy,
        r: 3.3,
        fill: profile.accent,
      }),
    );
  }
  group.append(
    el("line", {
      x1: x + 13,
      y1: y + matrixMetrics.rowHeight - 12,
      x2: x + matrixMetrics.columnWidth - 13,
      y2: y + 12,
      stroke: profile.accent,
      "stroke-width": 1.35,
      opacity: 0.28,
    }),
  );
}

function drawGateBandActivity(group: SVGGElement, profile: ActivityMotionProfile, x: number, y: number): void {
  const center = activityCellCenter(x, y);
  group.append(
    el("rect", {
      class: "matrix-activity-gate-bar",
      x: x + 8,
      y: y + matrixMetrics.rowHeight - 11,
      width: matrixMetrics.columnWidth - 16,
      height: 3,
      rx: 1.5,
      fill: profile.accent,
    }),
  );
  group.append(
    el("rect", {
      class: "matrix-activity-gate-diamond",
      x: center.x - 4.6,
      y: center.y - 4.6,
      width: 9.2,
      height: 9.2,
      rx: 1.2,
      fill: profile.accent,
    }),
  );
  group.append(
    el("line", {
      x1: x + 9,
      y1: center.y,
      x2: x + matrixMetrics.columnWidth - 9,
      y2: center.y,
      stroke: profile.accent,
      "stroke-width": 1.2,
      opacity: 0.34,
    }),
  );
}

function activityCellCenter(x: number, y: number): Point {
  return {
    x: x + matrixMetrics.columnWidth / 2,
    y: y + matrixMetrics.rowHeight / 2,
  };
}

function drawRowLabel(
  svg: SVGSVGElement,
  row: ProjectedMatrixRow,
  y: number,
  options: Pick<SvgMatrixRenderOptions, "matrixSide"> = {},
): void {
  const labelX = rowLabelX(row);
  const titleMaxLength = Math.max(10, Math.floor((matrixMetrics.rowHeaderWidth - labelX - 18) / 7));
  const titleWeight = row.type === "project" || row.type === "wbs" || row.milestone ? 760 : 580;
  const subtitle = rowSubtitle(row);
  const textAnchor = options.matrixSide === "secondary" ? "end" : "start";

  if (row.milestone) {
    const gateX = Math.max(72, labelX - 42);
    const gateY = y + 3;
    const gateHeight = matrixMetrics.rowHeight - 6;
    const gateWidth = matrixMetrics.rowHeaderWidth - gateX - 12;
    const centerY = y + matrixMetrics.rowHeight / 2;
    svg.append(
      el("path", {
        d: gateBandPath(gateX, gateY, gateWidth, gateHeight),
        fill: "rgba(255, 242, 200, 0.48)",
        stroke: "none",
        "pointer-events": "none",
      }),
    );
    svg.append(
      el("path", {
        d: gateBandOutlinePath(gateX, gateY, gateWidth, gateHeight),
        fill: "none",
        stroke: "rgba(210, 156, 33, 0.28)",
        "stroke-width": 1.1,
        "pointer-events": "none",
      }),
    );
    svg.append(
      el("polygon", {
        points: pointsToString([
          [gateX + 14, centerY - 11],
          [gateX + 25, centerY],
          [gateX + 14, centerY + 11],
          [gateX + 3, centerY],
        ]),
        fill: colors.gate,
        stroke: "rgba(255, 255, 255, 0.72)",
        "stroke-width": 1.2,
        "pointer-events": "none",
      }),
    );
    svg.append(
      el("line", {
        x1: labelX,
        y1: y + matrixMetrics.rowHeight - 7,
        x2: matrixMetrics.rowHeaderWidth - 18,
        y2: y + matrixMetrics.rowHeight - 7,
        stroke: colors.gate,
        "stroke-width": 2,
        "stroke-linecap": "round",
        opacity: 0.86,
        "pointer-events": "none",
      }),
    );
  }

  if (row.workState === "stuck" || row.workState === "active") {
    svg.append(
      el("rect", {
        x: Math.max(6, labelX - 10),
        y: y + 6,
        width: 3,
        height: matrixMetrics.rowHeight - 12,
        rx: 1.5,
        fill: row.workState === "stuck" ? colors.stuckBar : colors.myColumnStroke,
        "pointer-events": "none",
      }),
    );
  }

  svg.append(
    text(shorten(displayName(row.shortName, row.name, row.id), titleMaxLength), labelX, y + 15, {
      weight: titleWeight,
      size: row.type === "project" ? 14.2 : 13,
      color: row.workState === "planned" ? "#7a8796" : row.workState === "stuck" ? colors.stuckText : undefined,
      className: "matrix-row-label",
      anchor: textAnchor,
    }),
  );
  svg.append(
    text(subtitle, labelX, y + 29, {
      color:
        row.workState === "stuck"
          ? colors.stuckText
          : row.workState === "planned"
            ? "#8b97a5"
            : row.milestone
              ? "#8a6818"
              : colors.muted,
      size: 10.5,
      weight: row.workState === "stuck" || row.milestone ? 720 : 540,
      className: "matrix-row-subtitle",
      anchor: textAnchor,
    }),
  );
}

function drawRowDisclosure(
  svg: SVGSVGElement,
  row: ProjectedMatrixRow,
  y: number,
  handlers: SvgMatrixHandlers,
): void {
  if (!row.expandable) {
    return;
  }

  const button = rowDisclosureButtonDescriptor(row);
  const x = button.x;
  const buttonSize = button.size;
  const buttonY = y + (matrixMetrics.rowHeight - buttonSize) / 2;
  const symbol = row.collapsed ? "+" : "-";

  svg.append(
    el("rect", {
      x,
      y: buttonY,
      width: buttonSize,
      height: buttonSize,
      rx: 5,
      fill: row.collapsed ? colors.relationship : "#ffffff",
      stroke: colors.relationship,
      "stroke-width": 1.4,
      "pointer-events": "none",
    }),
  );
  svg.append(
    text(symbol, x + buttonSize / 2, buttonY + 13, {
      weight: 900,
      size: 12,
      color: row.collapsed ? "#ffffff" : colors.relationship,
      anchor: "middle",
    }),
  );

  const hitArea = el("rect", {
    x: x - 5,
    y: buttonY - 5,
    width: buttonSize + 10,
    height: buttonSize + 10,
    fill: "transparent",
    role: "button",
    tabindex: 0,
    "pointer-events": "all",
    "aria-label": `${row.collapsed ? "Expand" : "Collapse"} row ${displayName(row.shortName, row.name, row.id)}`,
    "data-row-id": row.id,
  });
  const activate = () => handlers.toggleRow(row.id);
  addTitle(hitArea, `${row.collapsed ? "Expand" : "Collapse"} ${displayName(row.shortName, row.name, row.id)}`);
  bindActivation(hitArea, activate);
  svg.append(hitArea);
}

export function rowDisclosureButtonDescriptor(row: ProjectedMatrixRow): { size: number; x: number } {
  return {
    size: 18,
    x: rowDisclosureX(row),
  };
}

export interface SelectionFrameDescriptor {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function selectedRowFrameDescriptor(
  rows: readonly ProjectedMatrixRow[],
  columnCount: number,
  selectedRowId: string | undefined,
): SelectionFrameDescriptor | undefined {
  if (!selectedRowId) {
    return undefined;
  }
  const rowIndex = rows.findIndex((row) => row.id === selectedRowId);
  if (rowIndex < 0) {
    return undefined;
  }
  return {
    x: 1,
    y: matrixMetrics.columnHeaderHeight + rowIndex * matrixMetrics.rowHeight + 1,
    width: matrixMetrics.rowHeaderWidth + Math.max(columnCount, 0) * matrixMetrics.columnWidth - 2,
    height: matrixMetrics.rowHeight - 2,
  };
}

export function selectedColumnFrameDescriptor(
  columns: CommunigramMatrixProjection["columns"],
  rowCount: number,
  selectedColumnId: string | undefined,
): SelectionFrameDescriptor | undefined {
  if (!selectedColumnId) {
    return undefined;
  }
  const columnIndex = columns.findIndex((column) => column.id === selectedColumnId);
  if (columnIndex < 0) {
    return undefined;
  }
  return {
    x: columnLeftX(columnIndex) + 1,
    y: columnTreeLayout.leafTopY + 1,
    width: matrixMetrics.columnWidth - 2,
    height:
      matrixMetrics.columnHeaderHeight -
      columnTreeLayout.leafTopY +
      Math.max(rowCount, 0) * matrixMetrics.rowHeight -
      2,
  };
}

function drawSelectionFrames(
  svg: SVGSVGElement,
  matrix: CommunigramMatrixProjection,
  options: SvgMatrixRenderOptions,
): void {
  const rowFrame = selectedRowFrameDescriptor(matrix.rows, matrix.columns.length, options.selectedRowId);
  if (rowFrame) {
    svg.append(selectionFrameRect(rowFrame, "row"));
  }
  if (shouldDrawSelectedColumnOverlay(options)) {
    const columnFrame = selectedColumnFrameDescriptor(matrix.columns, matrix.rows.length, options.selectedColumnId);
    if (columnFrame) {
      svg.append(selectionFrameRect(columnFrame, "column"));
    }
  }
}

function selectionFrameRect(frame: SelectionFrameDescriptor, axis: "row" | "column"): SVGRectElement {
  return el("rect", {
    x: frame.x,
    y: frame.y,
    width: frame.width,
    height: frame.height,
    fill: "none",
    stroke: colors.relationship,
    "stroke-width": 2,
    "pointer-events": "none",
    class: `matrix-selection-frame matrix-selection-frame-${axis}`,
  });
}

function drawMilestoneGateLine(svg: SVGSVGElement, y: number, columnCount: number): void {
  if (columnCount === 0) {
    return;
  }

  const band = milestoneMatrixBandDescriptor(y, columnCount);
  svg.append(
    el("path", {
      d: band.fillPath,
      fill: band.fill,
      "pointer-events": "none",
    }),
  );
  svg.append(
    el("path", {
      d: band.outlinePath,
      fill: "none",
      stroke: band.stroke,
      "stroke-width": 1.1,
      "pointer-events": "none",
    }),
  );
  svg.append(
    el("line", {
      x1: band.lineX1,
      y1: band.lineY,
      x2: band.lineX2,
      y2: band.lineY,
      stroke: "#dcae2d",
      "stroke-width": 2,
      "stroke-linecap": "round",
      opacity: 0.86,
      "pointer-events": "none",
    }),
  );
}

export function milestoneMatrixBandDescriptor(rowY: number, columnCount: number): MilestoneMatrixBandDescriptor {
  const x = matrixMetrics.rowHeaderWidth - 18;
  const rightX = matrixMetrics.rowHeaderWidth + columnCount * matrixMetrics.columnWidth - 6;
  const y = rowY + 3;
  const height = matrixMetrics.rowHeight - 6;
  const bottomY = y + height;
  return {
    bottomY,
    fill: "rgba(255, 242, 200, 0.48)",
    fillPath: roundedRightRectPath(x, y, Math.max(0, rightX - x), height, 8),
    height,
    lineX1: x,
    lineX2: Math.max(x, rightX - 8),
    lineY: rowY + matrixMetrics.rowHeight - 7,
    outlinePath: roundedRightOutlinePath(x, y, Math.max(0, rightX - x), height, 8),
    rightX,
    stroke: "rgba(210, 156, 33, 0.28)",
    width: Math.max(0, rightX - x),
    x,
    y,
  };
}

function rowLabelX(row: ProjectedMatrixRow): number {
  if (row.type === "project") {
    return 58;
  }
  if (row.type === "wbs") {
    return 84 + Math.max(0, row.depth - 1) * 22;
  }
  return 98 + Math.max(0, row.depth - 1) * 18;
}

function rowDisclosureX(row: ProjectedMatrixRow): number {
  if (row.type === "project") {
    return 28;
  }
  if (row.type === "wbs") {
    return 48 + Math.max(0, row.depth - 1) * 22;
  }
  return 8 + Math.min(row.depth, 5) * 14;
}

function rowSubtitle(row: ProjectedMatrixRow): string {
  return personalRowCaption(row);
}

function drawConnector(
  svg: SVGSVGElement,
  markers: readonly CommunigramProjectViewMarker[],
  centerY: number,
  columnIndexes: ReadonlyMap<string, number>,
): void {
  const visible = visibleMarkers(markers, columnIndexes);
  if (visible.length <= 1) {
    return;
  }

  const first = columnIndexes.get(visible[0].columnId);
  const last = columnIndexes.get(visible[visible.length - 1].columnId);
  if (first === undefined || last === undefined) {
    return;
  }

  svg.append(
    el("line", {
      x1: centerX(first),
      y1: centerY,
      x2: centerX(last),
      y2: centerY,
      stroke: colors.connector,
      "stroke-width": 4,
      "stroke-linecap": "round",
      opacity: 0.28,
      "pointer-events": "none",
    }),
  );
}

function drawMarkers(
  svg: SVGSVGElement,
  markers: readonly CommunigramProjectViewMarker[],
  centerY: number,
  columnIndexes: ReadonlyMap<string, number>,
  handlers: SvgMatrixHandlers,
  options: SvgMatrixRenderOptions,
  workflowByCell: ReadonlyMap<string, MatrixCellWorkflowStatus>,
): void {
  for (const marker of visibleMarkers(markers, columnIndexes)) {
    const columnIndex = columnIndexes.get(marker.columnId);
    if (columnIndex !== undefined) {
      drawMarker(
        svg,
        marker,
        centerX(columnIndex),
        centerY,
        handlers,
        options,
        workflowByCell.get(workflowStatusKey(marker.rowId, marker.columnId)),
      );
    }
  }
}

function drawMarker(
  svg: SVGSVGElement,
  marker: CommunigramProjectViewMarker,
  markerCenterX: number,
  markerCenterY: number,
  handlers: SvgMatrixHandlers,
  options: SvgMatrixRenderOptions,
  workflowStatus?: MatrixCellWorkflowStatus,
): void {
  const selected = options.selectedMarker?.rowId === marker.rowId && options.selectedMarker.columnId === marker.columnId;
  if (workflowStatus) {
    drawWorkflowStatusHalo(svg, workflowStatus, markerCenterX, markerCenterY, options.workflowEntryAnimation ?? false);
  }
  if (selected) {
    svg.append(
      el("circle", {
        cx: markerCenterX,
        cy: markerCenterY,
        r: 15.5,
        fill: "#fff7df",
        stroke: colors.relationship,
        "stroke-width": 2.2,
        "pointer-events": "none",
      }),
    );
  }
  switch (marker.kind) {
    case "RESPONSIBLE":
      filledCircle(svg, markerCenterX, markerCenterY, matrixMetrics.responsibleRadius, marker);
      break;
    case "WBS_OWNER":
      hollowCircle(svg, markerCenterX, markerCenterY, matrixMetrics.wbsOwnerRadius, marker);
      break;
    case "INFORMED":
      hollowCircle(svg, markerCenterX, markerCenterY, matrixMetrics.smallCircleRadius, marker);
      break;
    case "MILESTONE_OWNER":
      diamond(svg, markerCenterX, markerCenterY, marker);
      break;
    case "PARTICIPANT":
      filledCircle(svg, markerCenterX, markerCenterY, matrixMetrics.smallDotRadius, marker);
      break;
  }
  const hitArea = el("circle", {
    cx: markerCenterX,
    cy: markerCenterY,
    r: 17,
    fill: "transparent",
    role: "button",
    tabindex: 0,
    "pointer-events": "all",
    "aria-label": `${markerLabel(marker)}${workflowStatus ? `. ${workflowStatus.summary}` : ""}`,
    "data-row-id": marker.rowId,
    "data-column-id": marker.columnId,
    "data-matrix-side": options.matrixSide,
  });
  if (options.relationshipDragEnabled) {
    bindRelationshipDrag(hitArea, svg, marker.rowId, handlers, options.matrixSide);
  }
  if (workflowStatus) {
    bindWorkflowCellReplay(hitArea, svg, marker.rowId, marker.columnId);
  }
  bindActivation(hitArea, (position) => handlers.selectMarker?.(marker.rowId, marker.columnId, position));
  bindDoubleClick(hitArea, (position) => handlers.openMarkerMenu?.(marker.rowId, marker.columnId, position));
  bindContextMenu(hitArea, (position) => handlers.openMarkerMenu?.(marker.rowId, marker.columnId, position));
  addTitle(hitArea, workflowStatus ? `${markerLabel(marker)}\n\n${workflowStatusTooltip(workflowStatus)}` : markerLabel(marker));
  svg.append(hitArea);
}

function drawWorkflowStatusHalo(
  svg: SVGSVGElement,
  status: MatrixCellWorkflowStatus,
  x: number,
  y: number,
  entryAnimation: boolean,
): void {
  const radius = 13.2;
  const circumference = 2 * Math.PI * radius;
  const tone = workflowTone(status.state);
  const group = el("g", {
    class: `workflow-status-layer workflow-status-${status.state}${status.fresh ? " workflow-status-fresh" : ""}${entryAnimation ? " workflow-status-entry" : ""}`,
    "data-workflow-state": status.state,
    "data-workflow-row-id": status.rowId,
    "data-workflow-column-id": status.columnId,
    "aria-hidden": "true",
  });
  group.append(
    el("circle", {
      class: "workflow-status-keyline",
      cx: x,
      cy: y,
      r: radius,
    }),
  );
  group.append(
    el("circle", {
      class: "workflow-status-ring",
      cx: x,
      cy: y,
      r: radius,
      "stroke-dasharray": workflowRingPattern(status.state, circumference),
      transform: status.state === "PARTIAL" ? `rotate(-90 ${x} ${y})` : undefined,
    }),
  );

  if (status.state === "PARTIAL" && status.receiverCount > 0) {
    const acceptedArc = circumference * Math.min(1, status.acceptedCount / status.receiverCount);
    group.append(
      el("circle", {
        class: "workflow-status-ring",
        cx: x,
        cy: y,
        r: radius,
        stroke: "#16845b",
        "stroke-dasharray": `${acceptedArc} ${Math.max(0, circumference - acceptedArc)}`,
        transform: `rotate(-90 ${x} ${y})`,
      }),
    );
  }

  group.append(
    el("circle", {
      class: "workflow-status-event-ring",
      cx: x,
      cy: y,
      r: radius + 1,
      stroke: tone.accent,
    }),
  );
  drawWorkflowStatusSymbol(group, status.state, x, y, tone.accent);
  if (status.sourceCount > 1) {
    group.append(
      el("circle", {
        cx: x + 10.5,
        cy: y + 10.5,
        r: 5.2,
        fill: "#ffffff",
        stroke: tone.accent,
        "stroke-width": 1.2,
      }),
    );
    group.append(
      text(String(Math.min(9, status.sourceCount)), x + 10.5, y + 13.1, {
        anchor: "middle",
        color: tone.accent,
        size: 7.2,
        weight: 900,
      }),
    );
  }
  svg.append(group);
}

function drawWorkflowStatusSymbol(
  group: SVGGElement,
  state: MatrixWorkflowState,
  x: number,
  y: number,
  accent: string,
): void {
  const badgeX = x + 10.2;
  const badgeY = y - 10.2;
  if (state === "WORKING" || state === "PARTIAL") {
    return;
  }
  group.append(el("circle", { cx: badgeX, cy: badgeY, r: 4.5, fill: "#ffffff", stroke: accent, "stroke-width": 1.2 }));
  if (state === "DELIVERED") {
    group.append(
      el("path", {
        class: "workflow-status-symbol",
        d: `M ${badgeX - 2.1} ${badgeY} L ${badgeX + 1.8} ${badgeY} M ${badgeX + 0.2} ${badgeY - 1.8} L ${badgeX + 2.2} ${badgeY} L ${badgeX + 0.2} ${badgeY + 1.8}`,
        fill: "none",
        stroke: accent,
      }),
    );
    return;
  }
  if (state === "APPROVED") {
    group.append(
      el("path", {
        class: "workflow-status-symbol",
        d: `M ${badgeX - 2.2} ${badgeY} L ${badgeX - 0.4} ${badgeY + 1.8} L ${badgeX + 2.6} ${badgeY - 2}`,
        fill: "none",
        stroke: accent,
      }),
    );
    return;
  }
  if (state === "REVIEW_PENDING") {
    group.append(
      el("path", {
        class: "workflow-status-symbol",
        d: `M ${badgeX} ${badgeY - 2.2} L ${badgeX} ${badgeY + 0.2} L ${badgeX + 1.7} ${badgeY + 1.2}`,
        fill: "none",
        stroke: accent,
      }),
    );
    return;
  }
  if (state === "BLOCKED") {
    group.append(
      el("path", {
        class: "workflow-status-symbol",
        d: `M ${badgeX - 1.8} ${badgeY - 1.8} L ${badgeX + 1.8} ${badgeY + 1.8} M ${badgeX + 1.8} ${badgeY - 1.8} L ${badgeX - 1.8} ${badgeY + 1.8}`,
        fill: "none",
        stroke: accent,
      }),
    );
    return;
  }
  group.append(
    el("path", {
      class: "workflow-status-symbol",
      d: `M ${badgeX} ${badgeY - 2.1} L ${badgeX} ${badgeY + 0.6} M ${badgeX} ${badgeY + 2.2} L ${badgeX} ${badgeY + 2.3}`,
      fill: "none",
      stroke: accent,
    }),
  );
}

function workflowRingPattern(state: MatrixWorkflowState, circumference: number): string | undefined {
  switch (state) {
    case "WORKING":
      return `${circumference * 0.72} ${circumference * 0.28}`;
    case "DELIVERED":
      return `${circumference * 0.8} ${circumference * 0.2}`;
    case "REVIEW_PENDING":
      return "5 4";
    case "PARTIAL":
      return undefined;
    case "CHANGES_REQUESTED":
      return "13 5";
    case "AT_RISK":
      return "4 4";
    case "BLOCKED":
      return "10 4";
    case "APPROVED":
      return undefined;
  }
}

function workflowTone(state: MatrixWorkflowState): { accent: string; soft: string } {
  switch (state) {
    case "WORKING":
      return { accent: "#1677d2", soft: "rgba(22, 119, 210, 0.07)" };
    case "DELIVERED":
      return { accent: "#078f9a", soft: "rgba(7, 143, 154, 0.07)" };
    case "REVIEW_PENDING":
    case "PARTIAL":
    case "AT_RISK":
      return { accent: "#b77908", soft: "rgba(245, 158, 11, 0.10)" };
    case "APPROVED":
      return { accent: "#16845b", soft: "rgba(22, 132, 91, 0.08)" };
    case "CHANGES_REQUESTED":
      return { accent: "#c05a0c", soft: "rgba(234, 88, 12, 0.10)" };
    case "BLOCKED":
      return { accent: "#b42318", soft: "rgba(180, 35, 24, 0.10)" };
  }
}

function drawRelationshipArrows(
  svg: SVGSVGElement,
  matrix: CommunigramMatrixProjection,
  columnIndexes: ReadonlyMap<string, number>,
  rowCenterYs: ReadonlyMap<string, number>,
  handlers: SvgMatrixHandlers,
  options: SvgMatrixRenderOptions,
  workflowByRelationship: ReadonlyMap<string, MatrixRelationshipWorkflowStatus>,
): void {
  for (const relationship of matrix.relationships) {
    const endpoints = matrix.relationshipEndpoints(relationship);
    if (!endpoints) {
      continue;
    }

    const predecessorColumn = columnIndexes.get(endpoints.predecessorColumnId);
    const successorColumn = columnIndexes.get(endpoints.successorColumnId);
    const predecessorY = rowCenterYs.get(endpoints.predecessorRowId);
    const successorY = rowCenterYs.get(endpoints.successorRowId);

    if (
      predecessorColumn === undefined ||
      successorColumn === undefined ||
      predecessorY === undefined ||
      successorY === undefined
    ) {
      continue;
    }

    drawArrow(
      svg,
      centerX(predecessorColumn),
      predecessorY,
      centerX(successorColumn),
      successorY,
      relationship.id,
      handlers,
      options.selectedRelationshipId === relationship.id,
      workflowByRelationship.get(relationship.id),
      options.workflowEntryAnimation ?? false,
    );
  }
}

function drawArrow(
  svg: SVGSVGElement,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  relationshipId: string,
  handlers: SvgMatrixHandlers,
  selected: boolean,
  workflowStatus?: MatrixRelationshipWorkflowStatus,
  entryAnimation = false,
): void {
  const dx = endX - startX;
  const dy = endY - startY;
  const length = Math.hypot(dx, dy);

  if (length < 1) {
    return;
  }

  const unitX = dx / length;
  const unitY = dy / length;
  const adjustedStartX = startX + unitX * 13;
  const adjustedStartY = startY + unitY * 13;
  const adjustedEndX = endX - unitX * 14;
  const adjustedEndY = endY - unitY * 14;

  svg.append(
    el("line", {
      x1: adjustedStartX,
      y1: adjustedStartY,
      x2: adjustedEndX,
      y2: adjustedEndY,
      stroke: colors.relationship,
      "stroke-width": selected ? 4 : 2.4,
      "stroke-linecap": "round",
      opacity: selected ? 1 : 0.78,
      "pointer-events": "none",
      "data-relationship-id": relationshipId,
    }),
  );

  if (workflowStatus) {
    const tone = workflowTone(workflowStatus.state);
    svg.append(
      el("line", {
        x1: adjustedStartX,
        y1: adjustedStartY,
        x2: adjustedStartX + (adjustedEndX - adjustedStartX) * 0.22,
        y2: adjustedStartY + (adjustedEndY - adjustedStartY) * 0.22,
        stroke: tone.accent,
        "stroke-width": 3.4,
        "stroke-linecap": "round",
        opacity: 0.86,
        "pointer-events": "none",
        "data-relationship-workflow-state": workflowStatus.state,
      }),
    );
    drawDeliveryPacket(
      svg,
      adjustedStartX,
      adjustedStartY,
      adjustedEndX,
      adjustedEndY,
      tone.accent,
      relationshipId,
      workflowStatus.animate || entryAnimation,
    );
  }

  const angle = Math.atan2(dy, dx);
  const headLength = 9;
  const headSpread = Math.PI / 7;
  const tipX = endX - unitX * 12;
  const tipY = endY - unitY * 12;
  svg.append(
    el("polygon", {
      points: pointsToString([
        [tipX, tipY],
        [tipX - headLength * Math.cos(angle - headSpread), tipY - headLength * Math.sin(angle - headSpread)],
        [tipX - headLength * Math.cos(angle + headSpread), tipY - headLength * Math.sin(angle + headSpread)],
      ]),
      fill: colors.relationship,
      opacity: selected ? 1 : 0.85,
      "pointer-events": "none",
      "data-relationship-id": relationshipId,
    }),
  );

  const hitArea = el("line", {
    x1: adjustedStartX,
    y1: adjustedStartY,
    x2: adjustedEndX,
    y2: adjustedEndY,
    stroke: "transparent",
    "stroke-width": 18,
    "stroke-linecap": "round",
    role: "button",
    tabindex: 0,
    "pointer-events": "stroke",
    "aria-label": `Select relationship ${relationshipId}`,
    "data-relationship-id": relationshipId,
  });
  if (workflowStatus) {
    bindWorkflowRelationshipReplay(hitArea, svg, relationshipId);
  }
  bindActivation(hitArea, (position) => handlers.selectRelationship?.(relationshipId, position));
  bindContextMenu(hitArea, (position) => handlers.openContextMenu?.({ type: "relationship", relationshipId }, position));
  svg.append(hitArea);
}

function drawDeliveryPacket(
  svg: SVGSVGElement,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  accent: string,
  relationshipId: string,
  autoplay: boolean,
): void {
  const packet = el("circle", {
    class: "workflow-delivery-packet",
    cx: 0,
    cy: 0,
    r: 4.2,
    fill: accent,
    stroke: "#ffffff",
    "stroke-width": 1.4,
    opacity: 0,
    "data-workflow-relationship-id": relationshipId,
  });
  const motion = document.createElementNS(SVG_NS, "animateMotion");
  motion.setAttribute("path", `M ${startX} ${startY} L ${endX} ${endY}`);
  motion.setAttribute("dur", "900ms");
  motion.setAttribute("repeatCount", "1");
  motion.setAttribute("fill", "freeze");
  motion.setAttribute("begin", autoplay ? "0s" : "indefinite");
  const fade = document.createElementNS(SVG_NS, "animate");
  fade.setAttribute("attributeName", "opacity");
  fade.setAttribute("values", "0;1;1;0");
  fade.setAttribute("keyTimes", "0;0.12;0.82;1");
  fade.setAttribute("dur", "900ms");
  fade.setAttribute("repeatCount", "1");
  fade.setAttribute("fill", "freeze");
  fade.setAttribute("begin", autoplay ? "0s" : "indefinite");
  packet.append(motion, fade);
  svg.append(packet);
}

function visibleMarkers(
  markers: readonly CommunigramProjectViewMarker[],
  columnIndexes: ReadonlyMap<string, number>,
): CommunigramProjectViewMarker[] {
  return markers
    .filter((marker) => columnIndexes.has(marker.columnId))
    .sort((left, right) => columnIndexes.get(left.columnId)! - columnIndexes.get(right.columnId)!);
}

function filledCircle(
  svg: SVGSVGElement,
  x: number,
  y: number,
  radius: number,
  marker: CommunigramProjectViewMarker,
): void {
  const circle = el("circle", {
    cx: x,
    cy: y,
    r: radius,
    fill: colors.marker,
    stroke: "#ffffff",
    "stroke-width": 1.5,
    "pointer-events": "none",
    "aria-label": markerLabel(marker),
  });
  svg.append(circle);
}

function hollowCircle(
  svg: SVGSVGElement,
  x: number,
  y: number,
  radius: number,
  marker: CommunigramProjectViewMarker,
): void {
  const circle = el("circle", {
    cx: x,
    cy: y,
    r: radius,
    fill: "#ffffff",
    stroke: colors.marker,
    "stroke-width": 2.25,
    "pointer-events": "none",
    "aria-label": markerLabel(marker),
  });
  svg.append(circle);
}

function diamond(svg: SVGSVGElement, x: number, y: number, marker: CommunigramProjectViewMarker): void {
  const radius = matrixMetrics.diamondRadius;
  svg.append(
    el("polygon", {
      points: pointsToString([
        [x, y - radius],
        [x + radius, y],
        [x, y + radius],
        [x - radius, y],
      ]),
      fill: colors.marker,
      stroke: "#ffffff",
      "stroke-width": 1.5,
      "pointer-events": "none",
      "aria-label": markerLabel(marker),
    }),
  );
}

function bindWorkflowCellReplay(
  hitArea: SVGElement,
  svg: SVGSVGElement,
  rowId: string,
  columnId: string,
): void {
  const replay = () => {
    if (prefersReducedMotion()) {
      return;
    }
    for (const layer of svg.querySelectorAll<SVGElement>(".workflow-status-layer")) {
      if (layer.dataset.workflowRowId === rowId && layer.dataset.workflowColumnId === columnId) {
        restartCssAnimation(layer, "workflow-status-replay");
      }
    }
    for (const surface of svg.querySelectorAll<SVGElement>(".workflow-cell-attention")) {
      if (surface.dataset.workflowRowId === rowId && surface.dataset.workflowColumnId === columnId) {
        restartCssAnimation(surface, "workflow-surface-replay");
      }
    }
  };
  hitArea.addEventListener("mouseenter", replay);
  hitArea.addEventListener("focus", replay);
}

function bindWorkflowRelationshipReplay(
  hitArea: SVGElement,
  svg: SVGSVGElement,
  relationshipId: string,
): void {
  const replay = () => {
    if (prefersReducedMotion()) {
      return;
    }
    for (const packet of svg.querySelectorAll<SVGElement>(".workflow-delivery-packet")) {
      if (packet.dataset.workflowRelationshipId !== relationshipId) {
        continue;
      }
      for (const animation of packet.querySelectorAll<SVGElement>("animateMotion, animate")) {
        const beginElement = (animation as SVGElement & { beginElement?: () => void }).beginElement;
        beginElement?.call(animation);
      }
    }
  };
  hitArea.addEventListener("mouseenter", replay);
  hitArea.addEventListener("focus", replay);
}

function restartCssAnimation(element: SVGElement, className: string): void {
  const previousTimer = workflowReplayTimers.get(element);
  if (previousTimer !== undefined) {
    window.clearTimeout(previousTimer);
  }
  element.classList.remove(className);
  void element.getBoundingClientRect();
  element.classList.add(className);
  workflowReplayTimers.set(
    element,
    window.setTimeout(() => {
      element.classList.remove(className);
      workflowReplayTimers.delete(element);
    }, 1000),
  );
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

function bindActivation(element: SVGElement, activate: (position?: ClientPosition) => void): void {
  element.addEventListener("click", (event) => {
    if (suppressedActivationClicks.has(element)) {
      suppressedActivationClicks.delete(element);
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    event.stopPropagation();
    activate({ x: event.clientX, y: event.clientY });
  });
  element.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      activate();
    }
  });
}

function bindContextMenu(element: SVGElement, open: (position: ClientPosition) => void): void {
  element.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    event.stopPropagation();
    open({ x: event.clientX, y: event.clientY });
  });
}

function bindRelationshipDrag(
  element: SVGElement,
  svg: SVGSVGElement,
  sourceRowId: string,
  handlers: SvgMatrixHandlers,
  sourceSide?: SvgMatrixPaneSide,
): void {
  if (!handlers.createRelationship) {
    return;
  }

  let drag:
    | {
        dragging: boolean;
        pointerId: number;
        preview?: SVGGElement;
        start: Point;
      }
    | undefined;

  element.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    drag = {
      dragging: false,
      pointerId: event.pointerId,
      start: svgPoint(svg, event),
    };
    safelySetPointerCapture(element, event.pointerId);
  });

  element.addEventListener("pointermove", (event) => {
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const current = svgPoint(svg, event);
    const distance = Math.hypot(current.x - drag.start.x, current.y - drag.start.y);
    if (!drag.dragging && distance < 5) {
      return;
    }

    event.preventDefault();
    drag.dragging = true;
    if (!drag.preview) {
      drag.preview = createRelationshipPreview();
      svg.append(drag.preview);
    }
    updateRelationshipPreview(drag.preview, drag.start, current);
  });

  element.addEventListener("pointerup", (event) => {
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    safelyReleasePointerCapture(element, event.pointerId);
    const completedDrag = drag.dragging;
    drag.preview?.remove();
    drag = undefined;

    if (!completedDrag) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    suppressedActivationClicks.add(element);

    const target = rowReferenceAtPoint(event.clientX, event.clientY);
    if (target) {
      handlers.createRelationship?.(sourceRowId, target.rowId, {
        sourceSide,
        targetSide: target.side,
      });
    }
  });

  element.addEventListener("pointercancel", (event) => {
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    drag.preview?.remove();
    drag = undefined;
  });

  if (!supportsPointerEvents()) {
    element.addEventListener("mousedown", (event) => {
      if (event.button !== 0) {
        return;
      }
      drag = {
        dragging: false,
        pointerId: -1,
        start: svgPoint(svg, event),
      };
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp, { once: true });
    });
  }

  function handleMouseMove(event: MouseEvent): void {
    if (!drag || drag.pointerId !== -1) {
      return;
    }
    updateDragPreview(event);
  }

  function handleMouseUp(event: MouseEvent): void {
    if (!drag || drag.pointerId !== -1) {
      return;
    }
    completeDrag(event);
    window.removeEventListener("mousemove", handleMouseMove);
  }

  function updateDragPreview(event: MouseEvent | PointerEvent): void {
    const current = svgPoint(svg, event);
    const distance = Math.hypot(current.x - drag!.start.x, current.y - drag!.start.y);
    if (!drag!.dragging && distance < 5) {
      return;
    }

    event.preventDefault();
    drag!.dragging = true;
    if (!drag!.preview) {
      drag!.preview = createRelationshipPreview();
      svg.append(drag!.preview);
    }
    updateRelationshipPreview(drag!.preview, drag!.start, current);
  }

  function completeDrag(event: MouseEvent | PointerEvent): void {
    const completedDrag = drag!.dragging;
    drag!.preview?.remove();
    drag = undefined;

    if (!completedDrag) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    suppressedActivationClicks.add(element);

    const target = rowReferenceAtPoint(event.clientX, event.clientY);
    if (target) {
      handlers.createRelationship?.(sourceRowId, target.rowId, {
        sourceSide,
        targetSide: target.side,
      });
    }
  }
}

function safelySetPointerCapture(element: SVGElement, pointerId: number): void {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // Synthetic test events and a few browser edge cases do not allow capture.
  }
}

function safelyReleasePointerCapture(element: SVGElement, pointerId: number): void {
  try {
    if (element.hasPointerCapture(pointerId)) {
      element.releasePointerCapture(pointerId);
    }
  } catch {
    // The pointer may have been cancelled or never captured.
  }
}

function svgPoint(svg: SVGSVGElement, event: MouseEvent | PointerEvent): Point {
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const transform = svg.getScreenCTM();
  if (!transform) {
    return { x: point.x, y: point.y };
  }
  const transformed = point.matrixTransform(transform.inverse());
  return { x: transformed.x, y: transformed.y };
}

function supportsPointerEvents(): boolean {
  return typeof window !== "undefined" && "PointerEvent" in window;
}

function rowReferenceAtPoint(
  clientX: number,
  clientY: number,
): { rowId: string; side?: SvgMatrixPaneSide } | undefined {
  const targets =
    typeof document.elementsFromPoint === "function"
      ? document.elementsFromPoint(clientX, clientY)
      : [document.elementFromPoint(clientX, clientY)].filter((target): target is Element => Boolean(target));
  return rowReferenceFromPointTargets(targets);
}

export function rowIdFromPointTargets(
  targets: readonly Pick<Element, "closest" | "getAttribute">[],
): string | undefined {
  return rowReferenceFromPointTargets(targets)?.rowId;
}

export function rowReferenceFromPointTargets(
  targets: readonly Pick<Element, "closest" | "getAttribute">[],
): { rowId: string; side?: SvgMatrixPaneSide } | undefined {
  for (const target of targets) {
    const rowTarget = target.closest("[data-row-id]");
    const rowId = rowTarget?.getAttribute("data-row-id") ?? undefined;
    if (rowId) {
      const side = rowTarget?.getAttribute("data-matrix-side");
      return {
        rowId,
        side: side === "primary" || side === "secondary" ? side : undefined,
      };
    }
  }
  return undefined;
}

export function shouldShowRelationshipSourceBox(
  options: Pick<SvgMatrixRenderOptions, "pendingRelationshipSourceId" | "showPendingRelationshipSourceHighlight">,
  rowId: string,
): boolean {
  return Boolean(options.showPendingRelationshipSourceHighlight && options.pendingRelationshipSourceId === rowId);
}

export function shouldDrawSelectedColumnOverlay(
  options: Pick<SvgMatrixRenderOptions, "selectedColumnId" | "showSelectedColumnOverlay">,
): boolean {
  return Boolean(options.selectedColumnId && options.showSelectedColumnOverlay !== false);
}

function createRelationshipPreview(): SVGGElement {
  const style = relationshipDragPreviewStyle();
  const group = el("g", {
    "pointer-events": "none",
    "aria-hidden": "true",
  });
  group.append(
    el("line", {
      stroke: style.stroke,
      "stroke-width": style.strokeWidth,
      "stroke-linecap": "round",
      "stroke-dasharray": style.strokeDasharray,
      opacity: style.opacity,
      "data-preview-line": "true",
    }),
  );
  if (style.showHead) {
    group.append(
      el("polygon", {
        fill: style.stroke,
        opacity: style.opacity,
        "data-preview-head": "true",
      }),
    );
  }
  return group;
}

function updateRelationshipPreview(group: SVGGElement, start: Point, end: Point): void {
  const line = group.querySelector<SVGLineElement>("[data-preview-line]");
  const head = group.querySelector<SVGPolygonElement>("[data-preview-head]");
  if (!line) {
    return;
  }

  line.setAttribute("x1", String(start.x));
  line.setAttribute("y1", String(start.y));
  line.setAttribute("x2", String(end.x));
  line.setAttribute("y2", String(end.y));
  head?.setAttribute("points", relationshipPreviewHeadPoints(start, end));
}

export function relationshipDragPreviewStyle(): RelationshipDragPreviewStyle {
  return {
    opacity: 0.46,
    showHead: false,
    stroke: "#64748b",
    strokeDasharray: undefined,
    strokeWidth: 1.6,
  };
}

function relationshipPreviewHeadPoints(start: Point, end: Point): string {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 8) {
    return "";
  }

  const angle = Math.atan2(dy, dx);
  const headLength = 10;
  const headSpread = Math.PI / 7;
  return pointsToString([
    [end.x, end.y],
    [end.x - headLength * Math.cos(angle - headSpread), end.y - headLength * Math.sin(angle - headSpread)],
    [end.x - headLength * Math.cos(angle + headSpread), end.y - headLength * Math.sin(angle + headSpread)],
  ]);
}

function bindDoubleClick(element: SVGElement, open: (position: { x: number; y: number }) => void): void {
  element.addEventListener("dblclick", (event) => {
    event.preventDefault();
    event.stopPropagation();
    open({ x: event.clientX, y: event.clientY });
  });
}

function rowFill(row: ProjectedMatrixRow): string {
  if (row.type === "project") {
    return colors.project;
  }
  if (row.type === "wbs") {
    return colors.wbs;
  }
  if (row.workState === "stuck") {
    return colors.stuckFill;
  }
  if (row.workState === "planned") {
    return colors.plannedFill;
  }
  if (row.involvement === "before") {
    return "#eef4fb";
  }
  if (row.involvement === "after") {
    return "#eef8f2";
  }
  if (row.milestone) {
    return colors.milestone;
  }
  return "#ffffff";
}

export function leafRowHeaderBandDescriptor(row: ProjectedMatrixRow): LeafRowHeaderBandDescriptor | undefined {
  if (row.type !== "task" || row.milestone) {
    return undefined;
  }
  const x = Math.max(72, rowLabelX(row) - 20);
  const fill =
    row.workState === "stuck"
      ? "rgba(196, 92, 88, 0.12)"
      : row.workState === "planned"
        ? "rgba(226, 232, 238, 0.72)"
        : row.workState === "active"
          ? "rgba(232, 198, 120, 0.16)"
          : "rgba(243, 251, 254, 0.72)";
  return {
    fill,
    width: matrixMetrics.rowHeaderWidth - x,
    x,
  };
}

function rowHeaderFill(row: ProjectedMatrixRow): string {
  if (row.type === "project" || row.type === "wbs") {
    return "transparent";
  }
  if (row.milestone) {
    return "transparent";
  }
  return "transparent";
}

export function matrixCellFill(
  row: ProjectedMatrixRow,
  column: CommunigramMatrixProjection["columns"][number],
  rowHighlighted: boolean,
  columnHighlighted: boolean,
  selected: boolean,
  visualTone: MatrixVisualTone = "primary",
): string {
  if (selected) {
    return colors.selected;
  }
  if (rowHighlighted && columnHighlighted) {
    return colors.selectedCross;
  }
  if (rowHighlighted) {
    return colors.selectedRow;
  }
  if (columnHighlighted) {
    return colors.selectedColumn;
  }
  if (row.milestone) {
    return rowFill(row);
  }
  if (row.type === "project") {
    return visibleGroupRowFill(row);
  }
  if (row.type === "wbs") {
    return visibleGroupRowFill(row);
  }
  const taskBand =
    row.workState === "stuck"
      ? "#f3d9d6"
      : row.workState === "planned"
        ? "#edf1f4"
        : row.involvement === "before"
          ? "#e3edf8"
          : row.involvement === "after"
            ? "#e3f3ea"
            : colors.taskMatrixBand;
  return mixHex(taskBand, columnLaneFill(column, visualTone), visualTone === "secondary" ? 0.62 : 0.5);
}

function visibleGroupRowFill(row: ProjectedMatrixRow): string {
  if (row.type === "project") {
    return mixHex(colors.projectSurface, "#ffffff", 0.72);
  }
  if (row.type === "wbs") {
    return mixHex(colors.wbsSurface, "#ffffff", 0.78);
  }
  return rowFill(row);
}

function mixHex(primary: string, secondary: string, primaryWeight: number): string {
  const left = hexToRgb(primary);
  const right = hexToRgb(secondary);
  const secondaryWeight = 1 - primaryWeight;
  return rgbToHex({
    r: Math.round(left.r * primaryWeight + right.r * secondaryWeight),
    g: Math.round(left.g * primaryWeight + right.g * secondaryWeight),
    b: Math.round(left.b * primaryWeight + right.b * secondaryWeight),
  });
}

function hexToRgb(value: string): { r: number; g: number; b: number } {
  return {
    r: Number.parseInt(value.slice(1, 3), 16),
    g: Number.parseInt(value.slice(3, 5), 16),
    b: Number.parseInt(value.slice(5, 7), 16),
  };
}

function rgbToHex(color: { r: number; g: number; b: number }): string {
  return `#${hexChannel(color.r)}${hexChannel(color.g)}${hexChannel(color.b)}`;
}

function hexChannel(value: number): string {
  return Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0");
}

function columnHeaderFill(
  column: CommunigramMatrixProjection["columns"][number],
  visualTone: MatrixVisualTone = "primary",
): string {
  return hierarchyPalette(column, visualTone).header[columnColorIndex(column)];
}

function columnLeafFill(
  column: CommunigramMatrixProjection["columns"][number],
  visualTone: MatrixVisualTone = "primary",
): string {
  return columnHeaderFill(column, visualTone);
}

export function columnLeafTabFrameDescriptor(
  column: CommunigramMatrixProjection["columns"][number],
  index: number,
  visualTone: MatrixVisualTone = "primary",
): ColumnLeafTabFrameDescriptor | undefined {
  if (column.expandable && column.collapsed) {
    return undefined;
  }
  if (column.expandable && !column.collapsed) {
    return undefined;
  }
  const x = columnLeftX(index) + 1;
  const y = columnTreeLayout.leafTopY;
  const width = matrixMetrics.columnWidth - 2;
  const height = matrixMetrics.columnHeaderHeight - y - 1;
  return {
    backdropFill: columnLeafBackdropFill(column, visualTone),
    fillPath: roundedTopRectPath(x, y, width, height, 8),
    height,
    outlinePath: roundedTopOutlinePath(x, y, width, height, 8),
    tabFill: columnLeafFill(column, visualTone),
    width,
    x,
    y,
  };
}

function columnLeafBackdropFill(
  column: CommunigramMatrixProjection["columns"][number],
  visualTone: MatrixVisualTone = "primary",
): string {
  if (column.depth <= 0) {
    return columnLeafFill(column, visualTone);
  }
  return hierarchyPalette(column, visualTone).header[depthIndex(column.depth - 1)];
}

function columnLaneFill(
  column: CommunigramMatrixProjection["columns"][number],
  visualTone: MatrixVisualTone = "primary",
): string {
  return hierarchyPalette(column, visualTone).lane[columnColorIndex(column)];
}

function hierarchyPalette(
  column: CommunigramMatrixProjection["columns"][number],
  visualTone: MatrixVisualTone = "primary",
) {
  if (visualTone === "secondary") {
    return secondaryHierarchy;
  }
  return column.type === "role" ? roleHierarchy : resourceHierarchy;
}

function columnOutlineStroke(visualTone: MatrixVisualTone = "primary", opacity: number): string {
  return visualTone === "secondary" ? `rgba(79, 91, 105, ${opacity})` : `rgba(25, 95, 144, ${opacity})`;
}

function depthIndex(depth: number): number {
  return Math.max(0, Math.min(5, depth));
}

function columnColorIndex(column: CommunigramMatrixProjection["columns"][number]): number {
  return column.expandable ? depthIndex(column.depth) : 5;
}

function columnLeftX(columnIndex: number): number {
  return matrixMetrics.rowHeaderWidth + columnIndex * matrixMetrics.columnWidth;
}

function centerX(columnIndex: number): number {
  return columnLeftX(columnIndex) + matrixMetrics.columnWidth / 2;
}

function rowTopY(rowIndex: number): number {
  return matrixMetrics.columnHeaderHeight + rowIndex * matrixMetrics.rowHeight;
}

export function activityCellDescriptors(rowCount: number, columnCount: number): ActivityCellDescriptor[] {
  return demoActivityCells
    .filter((activity) => activity.rowIndex < rowCount && activity.columnIndex < columnCount)
    .map((activity) => ({
      ...activity,
      coordinate: cellCoordinateLabel(activity.rowIndex, activity.columnIndex),
    }));
}

export function activityMotionProfile(style: ActivityCellStyle): ActivityMotionProfile {
  switch (style) {
    case "bluePulse":
      return { accent: "#0ea5e9", fill: "#38bdf8", motion: "breath" };
    case "amberGlow":
      return { accent: "#d97706", fill: "#f59e0b", motion: "ripple" };
    case "greenSweep":
      return { accent: "#16a34a", fill: "#22c55e", motion: "scan" };
    case "violetBreathe":
      return { accent: "#7c3aed", fill: "#8b5cf6", motion: "cornerSparks" };
    case "roseSignal":
      return { accent: "#e11d48", fill: "#fb7185", motion: "gateBand" };
  }
}

function activityDescriptorMap(descriptors: readonly ActivityCellDescriptor[]): Map<string, ActivityCellDescriptor> {
  return new Map(descriptors.map((descriptor) => [activityCellKey(descriptor.rowIndex, descriptor.columnIndex), descriptor]));
}

function activityCellKey(rowIndex: number, columnIndex: number): string {
  return `${rowIndex}:${columnIndex}`;
}

export function cellCoordinateLabel(rowIndex: number, columnIndex: number): string {
  return `${columnCoordinateLabel(columnIndex)}${rowIndex + 1}`;
}

export function columnCoordinateLabel(columnIndex: number): string {
  let label = "";
  let remaining = columnIndex + 1;
  while (remaining > 0) {
    const letterOffset = (remaining - 1) % 26;
    label = String.fromCharCode(65 + letterOffset) + label;
    remaining = Math.floor((remaining - 1) / 26);
  }
  return label;
}

function text(
  value: string,
  x: number,
  y: number,
  options: {
    weight?: number;
    size?: number;
    color?: string;
    className?: string;
    anchor?: "start" | "middle" | "end";
  } = {},
): SVGTextElement {
  const textElement = el("text", {
    x,
    y,
    fill: options.color ?? colors.text,
    "font-size": options.size ?? 13,
    "font-weight": options.weight ?? 400,
    class: options.className ?? "",
    "pointer-events": "none",
    "text-anchor": options.anchor,
  });
  textElement.textContent = value;
  return textElement;
}

function wrappedText(
  svg: SVGSVGElement,
  value: string,
  x: number,
  y: number,
  lineHeight: number,
  maxLines: number,
  options: {
    weight?: number;
    size?: number;
    color?: string;
    className?: string;
    maxCharsPerLine: number;
  },
): void {
  const lines = wrapText(value, options.maxCharsPerLine, maxLines);
  const textElement = text("", x, y, {
    weight: options.weight,
    size: options.size,
    color: options.color,
    className: options.className,
  });

  lines.forEach((line, index) => {
    const tspan = document.createElementNS(SVG_NS, "tspan");
    tspan.setAttribute("x", String(x));
    tspan.setAttribute("dy", index === 0 ? "0" : String(lineHeight));
    tspan.textContent = line;
    textElement.append(tspan);
  });

  svg.append(textElement);
}

function wrapText(value: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];

  for (const word of words) {
    const current = lines[lines.length - 1];
    if (!current) {
      lines.push(shorten(word, maxCharsPerLine));
      continue;
    }
    const candidate = `${current} ${word}`;
    if (candidate.length <= maxCharsPerLine) {
      lines[lines.length - 1] = candidate;
    } else if (lines.length < maxLines) {
      lines.push(shorten(word, maxCharsPerLine));
    } else {
      lines[lines.length - 1] = shorten(candidate, maxCharsPerLine);
    }
  }

  return lines.length ? lines.slice(0, maxLines) : [""];
}

function displayName(shortName: string, name: string, id: string): string {
  if (shortName.trim() && name.trim()) {
    return `${shortName} - ${name}`;
  }
  if (name.trim()) {
    return name;
  }
  if (shortName.trim()) {
    return shortName;
  }
  return id;
}

export function compactColumnLabel(label: string): string {
  const firstPart = readableColumnLabel(label);
  const withoutModernSuffix = firstPart.replace(/-MODERNTEST$/i, "");
  const withoutPersistenceSuffix = withoutModernSuffix.replace(/-[A-Z]$/i, "");
  const code = withoutPersistenceSuffix || withoutModernSuffix || firstPart;
  if (code.length <= 5) {
    return code.toUpperCase();
  }
  return code.slice(0, 5).toUpperCase();
}

export function readableColumnLabel(label: string): string {
  const parts = label.split(" - ");
  const firstPart = parts[0]?.trim() || label.trim();
  const fullName = parts.slice(1).join(" - ").trim();
  if (fullName && isSicpariStorageCode(firstPart)) {
    return fullName;
  }
  return firstPart;
}

function isSicpariStorageCode(value: string): boolean {
  return /^S[PS]\d{3}$/i.test(value) || /^SIPR[DO]$/i.test(value);
}

function markerLabel(marker: CommunigramProjectViewMarker): string {
  return `${marker.kind} marker for ${marker.rowId} and ${marker.columnId}`;
}

function shorten(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, Math.max(0, maxLength - 3))}...`;
}

function pointsToString(points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(" ");
}

function roundedTopRectPath(x: number, y: number, width: number, height: number, radius: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const r = Math.max(0, Math.min(radius, width / 2, height));
  return [
    `M ${x} ${bottomY}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    `L ${rightX - r} ${y}`,
    `Q ${rightX} ${y} ${rightX} ${y + r}`,
    `L ${rightX} ${bottomY}`,
    "Z",
  ].join(" ");
}

function roundedTopOutlinePath(x: number, y: number, width: number, height: number, radius: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const r = Math.max(0, Math.min(radius, width / 2, height));
  return [
    `M ${x} ${bottomY}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    `L ${rightX - r} ${y}`,
    `Q ${rightX} ${y} ${rightX} ${y + r}`,
    `L ${rightX} ${bottomY}`,
  ].join(" ");
}

function gateBandPath(x: number, y: number, width: number, height: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const centerY = y + height / 2;
  return [
    `M ${x + 18} ${y}`,
    `L ${rightX} ${y}`,
    `L ${rightX} ${bottomY}`,
    `L ${x + 18} ${bottomY}`,
    `Q ${x + 10} ${bottomY} ${x + 10} ${bottomY - 8}`,
    `L ${x} ${centerY}`,
    `L ${x + 10} ${y + 8}`,
    `Q ${x + 10} ${y} ${x + 18} ${y}`,
    "Z",
  ].join(" ");
}

function gateBandOutlinePath(x: number, y: number, width: number, height: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const centerY = y + height / 2;
  return [
    `M ${rightX} ${y}`,
    `L ${x + 18} ${y}`,
    `Q ${x + 10} ${y} ${x + 10} ${y + 8}`,
    `L ${x} ${centerY}`,
    `L ${x + 10} ${bottomY - 8}`,
    `Q ${x + 10} ${bottomY} ${x + 18} ${bottomY}`,
    `L ${rightX} ${bottomY}`,
  ].join(" ");
}

function roundedLeftSurfacePath(x: number, y: number, width: number, height: number, radius: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  return [
    `M ${rightX} ${y}`,
    `L ${x + r} ${y}`,
    `Q ${x} ${y} ${x} ${y + r}`,
    `L ${x} ${bottomY - r}`,
    `Q ${x} ${bottomY} ${x + r} ${bottomY}`,
    `L ${rightX} ${bottomY}`,
    "Z",
  ].join(" ");
}

function roundedLeftSurfaceOutlinePath(x: number, y: number, width: number, height: number, radius: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  return [
    `M ${rightX} ${y}`,
    `L ${x + r} ${y}`,
    `Q ${x} ${y} ${x} ${y + r}`,
    `L ${x} ${bottomY - r}`,
    `Q ${x} ${bottomY} ${x + r} ${bottomY}`,
    `L ${rightX} ${bottomY}`,
  ].join(" ");
}

function roundedSurfaceOutlinePath(x: number, y: number, width: number, height: number, radius: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  return [
    `M ${x + r} ${y}`,
    `L ${rightX - r} ${y}`,
    `Q ${rightX} ${y} ${rightX} ${y + r}`,
    `L ${rightX} ${bottomY - r}`,
    `Q ${rightX} ${bottomY} ${rightX - r} ${bottomY}`,
    `L ${x + r} ${bottomY}`,
    `Q ${x} ${bottomY} ${x} ${bottomY - r}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
  ].join(" ");
}

function roundedRightRectPath(x: number, y: number, width: number, height: number, radius: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const r = Math.max(0, Math.min(radius, width, height / 2));
  return [
    `M ${x} ${y}`,
    `L ${rightX - r} ${y}`,
    `Q ${rightX} ${y} ${rightX} ${y + r}`,
    `L ${rightX} ${bottomY - r}`,
    `Q ${rightX} ${bottomY} ${rightX - r} ${bottomY}`,
    `L ${x} ${bottomY}`,
    "Z",
  ].join(" ");
}

function roundedRightOutlinePath(x: number, y: number, width: number, height: number, radius: number): string {
  const rightX = x + width;
  const bottomY = y + height;
  const r = Math.max(0, Math.min(radius, width, height / 2));
  return [
    `M ${x} ${y}`,
    `L ${rightX - r} ${y}`,
    `Q ${rightX} ${y} ${rightX} ${y + r}`,
    `L ${rightX} ${bottomY - r}`,
    `Q ${rightX} ${bottomY} ${rightX - r} ${bottomY}`,
    `L ${x} ${bottomY}`,
  ].join(" ");
}

function el<K extends keyof SVGElementTagNameMap>(
  tagName: K,
  attrs: Record<string, string | number | boolean | undefined> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tagName);
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== undefined && value !== "") {
      element.setAttribute(name, String(value));
    }
  }
  return element;
}

function addTitle(element: SVGElement, value: string): void {
  element.setAttribute("data-tooltip", value);
  element.setAttribute("title", value);
  element.querySelector("title")?.remove();
  const title = el("title");
  title.textContent = value;
  element.prepend(title);
}
