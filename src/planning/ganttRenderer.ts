import type { GanttDependency, GanttModel, GanttRow } from "./ganttModel";
import { matrixMetrics } from "../matrix/svgMatrixRenderer";
import {
  formatTimelineDate,
  formatTimelineTick,
  isWeekendDay,
  parsedTimelineDate,
} from "./timelineScale";

const SVG_NS = "http://www.w3.org/2000/svg";

export const ganttMetrics = {
  headerHeight: matrixMetrics.columnHeaderHeight,
  rowHeight: matrixMetrics.rowHeight,
  leftPadding: 12,
  rightPadding: 18,
  bottomPadding: 14,
} as const;

let activeDayWidth = 18;
let activeTimelineStart = 0;
let activeOrigin: Date | undefined;

const ganttColors = {
  text: "#182230",
  muted: "#657487",
  axis: "#c9d5e2",
  grid: "#e6edf5",
  rowEven: "#f3fbfe",
  rowOdd: "#edf8fc",
  selected: "#fff5d6",
  projectBand: "#e4eef7",
  projectBar: "#4fa3d6",
  projectStroke: "#2b7bad",
  wbsBand: "#e0f4fa",
  wbsBar: "#90cdea",
  wbsStroke: "#5aabd0",
  taskBar: "#1d4ed8",
  taskStroke: "#153e9f",
  taskSoft: "#93c5fd",
  criticalBar: "#dc2626",
  criticalStroke: "#991b1b",
  criticalSoft: "#fee2e2",
  milestone: "#d9a514",
  milestoneCritical: "#dc2626",
  milestoneSoft: "#fff6dd",
  dependency: "#6f879b",
  dependencyFocus: "#2563eb",
  baselineBar: "#8796a8",
  baselineStroke: "#5f7084",
} as const;

export interface GanttRendererOptions {
  comparisonModel?: GanttModel;
  fitWidth?: number;
  simulation?: GanttSimulationRendererOptions;
  selectedRowId?: string;
  selectedRelationshipId?: string;
  onSelectRow?(rowId: string, position?: ClientPosition): void;
  onSelectRelationship?(relationshipId: string, position?: ClientPosition): void;
  onOpenContextMenu?(target: GanttContextTarget, position: ClientPosition): void;
  zoom?: number;
}

export interface GanttSimulationRendererOptions {
  referenceModel: GanttModel;
  movedRowIds: ReadonlySet<string>;
  draggableRowIds: ReadonlySet<string>;
  onMoveTask(rowId: string, start: number): void;
}

export interface ClientPosition {
  x: number;
  y: number;
}

export type GanttContextTarget =
  | { type: "row"; rowId: string }
  | { type: "relationship"; relationshipId: string };

export interface GanttBarStyle {
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  criticalStripe: false;
}

export type GanttBarTrack = "primary" | "secondary";

export interface GanttDependencyStyle {
  stroke: string;
  strokeWidth: number;
  opacity: number;
  intent: "normal" | "critical" | "predecessor" | "successor" | "selected" | "unrelated";
}

interface GanttTraceContext {
  selectedRowId?: string;
  connectedRowIds: ReadonlySet<string>;
}

export function renderGanttChart(
  target: HTMLElement,
  model: GanttModel,
  options: GanttRendererOptions = {},
): void {
  target.replaceChildren();

  const totalDuration = Math.max(
    model.totalDuration,
    options.comparisonModel?.totalDuration ?? 1,
    options.simulation?.referenceModel.totalDuration ?? 1,
  );
  const earliestVisibleDay = Math.min(
    0,
    ...model.rows.flatMap((row) => [row.start, row.baselineStart ?? row.start]),
    ...(options.comparisonModel?.rows.flatMap((row) => [row.start, row.baselineStart ?? row.start]) ?? []),
    ...(options.simulation?.referenceModel.rows.flatMap((row) => [row.start, row.baselineStart ?? row.start]) ?? []),
  );
  activeTimelineStart = Math.min(-timelineLeadDays(totalDuration), Math.floor(earliestVisibleDay) - 1);
  activeDayWidth = ganttDayWidth(totalDuration, options.zoom, options.fitWidth, activeTimelineStart);
  activeOrigin = parsedTimelineDate(model.origin);
  const rowCount = Math.max(model.rows.length, options.comparisonModel?.rows.length ?? 0);
  const timelineWidth = Math.max(220, Math.ceil(totalDuration - activeTimelineStart) * activeDayWidth + 44);
  const width = ganttMetrics.leftPadding + timelineWidth + ganttMetrics.rightPadding;
  const height = ganttMetrics.headerHeight + rowCount * ganttMetrics.rowHeight + ganttMetrics.bottomPadding;
  const svg = el("svg", {
    class: "gantt-svg",
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": "Project time planning chart",
  });

  drawBackground(svg, width, height);
  drawWeekendBands(svg, model, totalDuration, height);
  const trace = ganttTraceContext(model, options.selectedRowId);
  drawRows(svg, model, timelineWidth, options, rowCount);
  drawAxis(svg, model, totalDuration, timelineWidth, height);
  drawBaselines(svg, model, trace, "primary");
  if (options.comparisonModel) {
    drawBaselines(svg, options.comparisonModel, { connectedRowIds: new Set() }, "secondary");
  }
  if (options.simulation) {
    drawSimulationReferences(svg, options.simulation.referenceModel, options.simulation.movedRowIds);
  }
  drawDependencies(svg, model, trace, options);
  drawBars(svg, model, options, trace, "primary");
  if (options.comparisonModel) {
    drawBars(svg, options.comparisonModel, { ...options, selectedRowId: undefined }, { connectedRowIds: new Set() }, "secondary");
  }
  drawDataDate(svg, model, height);

  target.append(svg);
}

function drawSimulationReferences(
  svg: SVGSVGElement,
  reference: GanttModel,
  movedRowIds: ReadonlySet<string>,
): void {
  reference.rows.forEach((row, index) => {
    if (!movedRowIds.has(row.id)) {
      return;
    }
    const centerY = ganttTrackCenterY(index, "primary");
    const x = timeX(row.start);
    const group = el("g", {
      opacity: 0.58,
      "pointer-events": "none",
      "data-gantt-saved-reference-row-id": row.id,
    });
    appendTitle(group, `${rowLabel(row)} saved plan\n${durationTooltip(row)}`);
    if (row.milestone) {
      const radius = 6;
      group.append(el("polygon", {
        points: [
          `${x},${centerY - radius}`,
          `${x + radius},${centerY}`,
          `${x},${centerY + radius}`,
          `${x - radius},${centerY}`,
        ].join(" "),
        fill: "#ffffff",
        stroke: "#7d8b9b",
        "stroke-width": 1.5,
        "stroke-dasharray": "3 2",
      }));
    } else {
      const height = row.type === "task" ? 8 : 10;
      group.append(el("rect", {
        x,
        y: centerY - height / 2,
        width: Math.max(7, row.duration * activeDayWidth),
        height,
        rx: height / 2,
        fill: "#ffffff",
        stroke: "#7d8b9b",
        "stroke-width": 1.4,
        "stroke-dasharray": "4 3",
      }));
    }
    svg.append(group);
  });
}

function drawBackground(svg: SVGSVGElement, width: number, height: number): void {
  svg.append(el("rect", { x: 0, y: 0, width, height, rx: 10, fill: "#ffffff" }));
}

function drawWeekendBands(svg: SVGSVGElement, model: GanttModel, totalDuration: number, height: number): void {
  const origin = parsedTimelineDate(model.origin);
  if (!origin) {
    return;
  }
  const top = ganttMetrics.headerHeight;
  const bottom = height - ganttMetrics.bottomPadding;
  for (let day = Math.floor(activeTimelineStart); day <= Math.ceil(totalDuration); day += 1) {
    if (!isWeekendDay(origin, day)) {
      continue;
    }
    svg.append(
      el("rect", {
        x: timeX(day),
        y: top,
        width: Math.max(1, activeDayWidth),
        height: Math.max(0, bottom - top),
        fill: "#f1f5f9",
        "pointer-events": "none",
      }),
    );
  }
}

function drawAxis(
  svg: SVGSVGElement,
  model: GanttModel,
  totalDuration: number,
  timelineWidth: number,
  height: number,
): void {
  const startX = timeOriginX();
  const axisY = ganttMetrics.headerHeight - 22;
  const step = visibleTickStep(totalDuration, activeDayWidth);
  const firstTick = Math.ceil(activeTimelineStart / step) * step;
  const origin = parsedTimelineDate(model.origin);

  svg.append(el("line", { x1: startX, y1: axisY, x2: startX + timelineWidth, y2: axisY, stroke: ganttColors.axis }));
  for (let day = firstTick; day <= Math.ceil(totalDuration); day += step) {
    const x = timeX(day);
    svg.append(el("line", { x1: x, y1: axisY + 1, x2: x, y2: height - ganttMetrics.bottomPadding, stroke: ganttColors.grid }));
    svg.append(
      text(formatTimelineTick(origin, day, activeDayWidth), x, axisY - 10, {
        anchor: day === 0 ? "start" : "middle",
        fill: ganttColors.muted,
        size: 10,
        weight: 700,
      }),
    );
  }
}

function drawDataDate(svg: SVGSVGElement, model: GanttModel, height: number): void {
  if (model.dataDateDay === undefined || !Number.isFinite(model.dataDateDay)) {
    return;
  }
  const x = timeX(model.dataDateDay);
  svg.append(
    el("line", {
      x1: x,
      y1: ganttMetrics.headerHeight - 28,
      x2: x,
      y2: height - ganttMetrics.bottomPadding,
      stroke: "#c2410c",
      "stroke-width": 1.4,
      "stroke-dasharray": "4 3",
      "pointer-events": "none",
    }),
  );
  svg.append(
    text("Data date", x + 4, ganttMetrics.headerHeight - 32, {
      fill: "#c2410c",
      size: 9,
      weight: 780,
    }),
  );
}

function drawRows(
  svg: SVGSVGElement,
  model: GanttModel,
  timelineWidth: number,
  options: GanttRendererOptions,
  rowCount = model.rows.length,
): void {
  const chartX = timeOriginX();
  const rowWidth = timelineWidth;
  for (let index = 0; index < rowCount; index += 1) {
    const row = model.rows[index] ?? options.comparisonModel?.rows[index];
    if (!row) {
      continue;
    }
    const y = ganttRowY(index);
    const selected = options.selectedRowId === row.id;
    svg.append(
      el("rect", {
        x: ganttMetrics.leftPadding,
        y,
        width: rowWidth,
        height: ganttMetrics.rowHeight,
        fill: selected ? ganttColors.selected : rowFill(row, index),
      }),
    );
    svg.append(el("line", { x1: ganttMetrics.leftPadding, y1: y, x2: ganttMetrics.leftPadding + rowWidth, y2: y, stroke: "#edf2f7" }));
    const hit = el("rect", {
      class: "gantt-row-hit",
      x: ganttMetrics.leftPadding,
      y,
      width: rowWidth,
      height: ganttMetrics.rowHeight,
      fill: "transparent",
      tabindex: 0,
      role: "button",
      "aria-label": `Select ${rowLabel(row)}`,
    });
    hit.addEventListener("click", (event) => options.onSelectRow?.(row.id, { x: event.clientX, y: event.clientY }));
    hit.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      options.onOpenContextMenu?.({ type: "row", rowId: row.id }, { x: event.clientX, y: event.clientY });
    });
    hit.addEventListener("keydown", (event) => {
      if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        options.onSelectRow?.(row.id);
      }
    });
    svg.append(hit);
  }

  svg.append(el("line", { x1: chartX, y1: 0, x2: chartX, y2: ganttRowY(rowCount), stroke: ganttColors.axis }));
}

function drawDependencies(
  svg: SVGSVGElement,
  model: GanttModel,
  trace: GanttTraceContext,
  options: GanttRendererOptions,
): void {
  const rowIndexById = new Map(model.rows.map((row, index) => [row.id, index]));
  const rowById = new Map(model.rows.map((row) => [row.id, row]));

  for (const dependency of model.dependencies) {
    const predecessor = rowById.get(dependency.predecessorId);
    const successor = rowById.get(dependency.successorId);
    const predecessorIndex = rowIndexById.get(dependency.predecessorId);
    const successorIndex = rowIndexById.get(dependency.successorId);
    if (!predecessor || !successor || predecessorIndex === undefined || successorIndex === undefined) {
      continue;
    }
    drawDependency(svg, dependency, model, predecessor, successor, predecessorIndex, successorIndex, trace.selectedRowId, options);
  }
}

function drawDependency(
  svg: SVGSVGElement,
  dependency: GanttDependency,
  model: GanttModel,
  predecessor: GanttRow,
  successor: GanttRow,
  predecessorIndex: number,
  successorIndex: number,
  selectedRowId?: string,
  options: GanttRendererOptions = {},
): void {
  const startX = barEndX(predecessor);
  const startY = ganttRowY(predecessorIndex) + ganttMetrics.rowHeight / 2;
  const endX = successor.milestone ? timeX(successor.start) - 8 : timeX(successor.start);
  const endY = ganttRowY(successorIndex) + ganttMetrics.rowHeight / 2;
  const elbowX = Math.max(startX + 12, Math.min(endX - 10, startX + 28));
  const path = `M ${startX} ${startY} H ${elbowX} V ${endY} H ${Math.max(elbowX, endX - 7)}`;
  const style = ganttDependencyVisualStyle(dependency, model, selectedRowId, options.selectedRelationshipId);

  svg.append(
    el("path", {
      d: path,
      fill: "none",
      stroke: style.stroke,
      "stroke-width": style.strokeWidth,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      opacity: style.opacity,
      "pointer-events": "none",
      "data-gantt-dependency-id": dependency.id,
      "data-gantt-dependency-intent": style.intent,
    }),
  );
  const hitArea = el("path", {
    d: path,
    fill: "none",
    stroke: "transparent",
    "stroke-width": 16,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    role: "button",
    tabindex: 0,
    "pointer-events": "stroke",
    "aria-label": `Select dependency ${dependency.id}`,
    "data-gantt-dependency-hit-id": dependency.id,
  });
  bindGanttRelationshipSelection(hitArea, dependency.id, options);
  svg.append(hitArea);
  svg.append(
    el("path", {
      d: arrowHeadPath(endX - 1, endY),
      fill: style.stroke,
      opacity: Math.min(1, style.opacity + 0.08),
      "pointer-events": "none",
      "data-gantt-dependency-arrow-id": dependency.id,
    }),
  );
}

function drawBars(
  svg: SVGSVGElement,
  model: GanttModel,
  options: GanttRendererOptions,
  trace: GanttTraceContext,
  track: GanttBarTrack,
): void {
  model.rows.forEach((row, index) => {
    const centerY = ganttTrackCenterY(index, track);
    if (row.milestone) {
      drawMilestone(svg, row, centerY, options, trace, track);
      return;
    }
    drawBar(svg, row, centerY, options, trace, track);
  });
}

function drawBaselines(
  svg: SVGSVGElement,
  model: GanttModel,
  trace: GanttTraceContext,
  track: GanttBarTrack,
): void {
  model.rows.forEach((row, index) => {
    if (row.baselineStart === undefined || row.baselineFinish === undefined) {
      return;
    }
    const centerY = ganttTrackCenterY(index, track) + 7;
    const opacity = (track === "secondary" ? 0.48 : 0.82) * barOpacity(row, trace);
    const group = el("g", {
      opacity,
      "pointer-events": "none",
      "data-gantt-baseline-row-id": row.id,
      "data-gantt-baseline-track": track,
    });
    appendTitle(group, `${rowLabel(row)} baseline\n${baselineTooltip(row)}`);
    const x = timeX(row.baselineStart);
    if (row.milestone || row.baselineDuration === 0) {
      const radius = track === "secondary" ? 4 : 4.5;
      group.append(el("polygon", {
        points: [
          `${x},${centerY - radius}`,
          `${x + radius},${centerY}`,
          `${x},${centerY + radius}`,
          `${x - radius},${centerY}`,
        ].join(" "),
        fill: ganttColors.baselineBar,
        stroke: ganttColors.baselineStroke,
        "stroke-width": 1,
      }));
    } else {
      const height = row.type === "task" ? 4 : 5;
      const width = Math.max(5, (row.baselineDuration ?? 0) * activeDayWidth);
      group.append(el("rect", {
        x,
        y: centerY - height / 2,
        width,
        height,
        rx: height / 2,
        fill: ganttColors.baselineBar,
        stroke: ganttColors.baselineStroke,
        "stroke-width": 0.8,
      }));
    }
    svg.append(group);
  });
}

function drawBar(
  svg: SVGSVGElement,
  row: GanttRow,
  centerY: number,
  options: GanttRendererOptions,
  trace: GanttTraceContext,
  track: GanttBarTrack,
): void {
  const selected = options.selectedRowId === row.id;
  const height = track === "secondary" ? (row.type === "task" ? 6 : 8) : row.type === "task" ? 8 : 10;
  const x = timeX(row.start);
  const y = centerY - height / 2;
  const width = Math.max(7, row.duration * activeDayWidth);
  const style = ganttBarVisualStyle(row, trace, track);
  const simulationMoved = track === "primary" && Boolean(options.simulation?.movedRowIds.has(row.id));
  const simulationDraggable = track === "primary" && Boolean(options.simulation?.draggableRowIds.has(row.id));

  const group = el("g", {
    role: track === "secondary" ? undefined : "button",
    tabindex: track === "secondary" ? undefined : 0,
    "aria-label": `${rowLabel(row)}: ${durationTooltip(row)}`,
    opacity: style.opacity,
    "data-gantt-track": track,
    "data-gantt-simulation-row-id": simulationMoved ? row.id : undefined,
    "pointer-events": track === "secondary" ? "none" : undefined,
    cursor: simulationDraggable ? "grab" : undefined,
  });
  appendTitle(group, `${rowLabel(row)}\n${durationTooltip(row)}${simulationDraggable ? "\nWhat-if task: drag or use the arrow keys to move" : ""}`);
  if (track === "primary") {
    bindGanttSelection(group, row.id, options);
    bindGanttRowContextMenu(group, row.id, options);
    if (simulationDraggable && options.simulation) {
      bindGanttTaskDrag(group, svg, row, options.simulation);
    }
  }
  if (selected) {
    group.append(
      el("rect", {
        x: x - 3,
        y: y - 3,
        width: width + 6,
        height: height + 6,
        rx: height / 2 + 3,
        fill: "none",
        stroke: "#2563eb",
        "stroke-width": 2,
        opacity: 0.72,
        "pointer-events": "none",
      }),
    );
  }
  group.append(
    el("rect", {
      x,
      y,
      width,
      height,
      rx: height / 2,
      fill: style.fill,
      stroke: style.stroke,
      "stroke-width": style.strokeWidth,
    }),
  );
  if (track === "primary" && row.progress !== undefined && row.progress > 0 && width > 8) {
    const progressWidth = Math.max(2, Math.min(width, width * row.progress));
    group.append(
      el("rect", {
        x,
        y,
        width: progressWidth,
        height,
        rx: height / 2,
        fill: "#0f172a",
        opacity: 0.22,
        "pointer-events": "none",
      }),
    );
  }
  if (track === "primary" && width >= 46 && row.shortName) {
    group.append(
      text(row.shortName, x + 6, centerY + 3.5, {
        fill: "#ffffff",
        size: 9,
        weight: 750,
      }),
    );
  }
  if (simulationMoved) {
    group.append(el("rect", {
      x: x - 2,
      y: y - 2,
      width: width + 4,
      height: height + 4,
      rx: height / 2 + 2,
      fill: "none",
      stroke: "#7c3aed",
      "stroke-width": 2,
      "pointer-events": "none",
    }));
  }
  svg.append(group);
}

function drawMilestone(
  svg: SVGSVGElement,
  row: GanttRow,
  centerY: number,
  options: GanttRendererOptions,
  trace: GanttTraceContext,
  track: GanttBarTrack,
): void {
  const selected = options.selectedRowId === row.id;
  const x = timeX(row.start);
  const radius = track === "secondary" ? 5.5 : selected ? 8.5 : 7.5;
  const simulationMoved = track === "primary" && Boolean(options.simulation?.movedRowIds.has(row.id));
  const simulationDraggable = track === "primary" && Boolean(options.simulation?.draggableRowIds.has(row.id));
  const points = [
    `${x},${centerY - radius}`,
    `${x + radius},${centerY}`,
    `${x},${centerY + radius}`,
    `${x - radius},${centerY}`,
  ].join(" ");

  const group = el("g", {
    role: track === "secondary" ? undefined : "button",
    tabindex: track === "secondary" ? undefined : 0,
    "aria-label": `${rowLabel(row)}: ${durationTooltip(row)}`,
    opacity: track === "secondary" ? 0.58 : barOpacity(row, trace),
    "data-gantt-track": track,
    "data-gantt-simulation-row-id": simulationMoved ? row.id : undefined,
    "pointer-events": track === "secondary" ? "none" : undefined,
    cursor: simulationDraggable ? "grab" : undefined,
  });
  appendTitle(group, `${rowLabel(row)}\n${durationTooltip(row)}${simulationDraggable ? "\nWhat-if milestone: drag or use the arrow keys to move" : ""}`);
  if (track === "primary") {
    bindGanttSelection(group, row.id, options);
    bindGanttRowContextMenu(group, row.id, options);
    if (simulationDraggable && options.simulation) {
      bindGanttTaskDrag(group, svg, row, options.simulation);
    }
  }
  group.append(
    el("polygon", {
      points,
      fill: track === "secondary" ? "#94a3b8" : row.critical ? ganttColors.milestoneCritical : ganttColors.milestone,
      stroke: simulationMoved ? "#7c3aed" : selected ? "#2563eb" : track === "secondary" ? "#64748b" : row.critical ? ganttColors.criticalStroke : "#b17b06",
      "stroke-width": simulationMoved || selected ? 2.5 : 1.2,
    }),
  );
  svg.append(group);
}

export function ganttBarVisualStyle(
  row: GanttRow,
  trace: Partial<GanttTraceContext> = {},
  track: GanttBarTrack = "primary",
): GanttBarStyle {
  if (track === "secondary") {
    const base =
      row.type === "project"
        ? { fill: "#94a3b8", stroke: "#64748b", strokeWidth: 1 }
        : row.type === "wbs"
          ? { fill: "#cbd5e1", stroke: "#94a3b8", strokeWidth: 1 }
          : { fill: row.critical ? "#9ca3af" : "#64748b", stroke: "#475569", strokeWidth: 0.9 };
    return {
      ...base,
      opacity: trace.selectedRowId ? 0.38 : 0.58,
      criticalStripe: false,
    };
  }
  const base =
    row.type === "project"
      ? { fill: ganttColors.projectBar, stroke: ganttColors.projectStroke, strokeWidth: 1.1 }
      : row.type === "wbs"
        ? { fill: ganttColors.wbsBar, stroke: ganttColors.wbsStroke, strokeWidth: 1.1 }
        : row.critical
          ? { fill: ganttColors.criticalBar, stroke: ganttColors.criticalStroke, strokeWidth: 1.25 }
          : { fill: ganttColors.taskBar, stroke: ganttColors.taskStroke, strokeWidth: 1 };

  return {
    ...base,
    opacity: barOpacity(row, {
      selectedRowId: trace.selectedRowId,
      connectedRowIds: trace.connectedRowIds ?? new Set(),
    }),
    criticalStripe: false,
  };
}

export function ganttDependencyVisualStyle(
  dependency: GanttDependency,
  model: GanttModel,
  selectedRowId?: string,
  selectedRelationshipId?: string,
): GanttDependencyStyle {
  if (selectedRelationshipId === dependency.id) {
    return {
      stroke: ganttColors.dependencyFocus,
      strokeWidth: 2.8,
      opacity: 1,
      intent: "selected",
    };
  }
  const critical = isCriticalDependency(dependency, model);
  if (selectedRowId) {
    if (dependency.successorId === selectedRowId) {
      return {
        stroke: critical ? ganttColors.criticalBar : ganttColors.dependencyFocus,
        strokeWidth: 2.4,
        opacity: 0.96,
        intent: "predecessor",
      };
    }
    if (dependency.predecessorId === selectedRowId) {
      return {
        stroke: critical ? ganttColors.criticalBar : "#3b82f6",
        strokeWidth: 2.2,
        opacity: 0.9,
        intent: "successor",
      };
    }
    return {
      stroke: ganttColors.dependency,
      strokeWidth: 1.05,
      opacity: 0.14,
      intent: "unrelated",
    };
  }

  if (critical) {
    return {
      stroke: ganttColors.criticalBar,
      strokeWidth: 2,
      opacity: 0.86,
      intent: "critical",
    };
  }
  return {
    stroke: ganttColors.dependency,
    strokeWidth: 1.15,
    opacity: 0.34,
    intent: "normal",
  };
}

function ganttTraceContext(model: GanttModel, selectedRowId: string | undefined): GanttTraceContext {
  const connectedRowIds = new Set<string>();
  if (selectedRowId) {
    connectedRowIds.add(selectedRowId);
    for (const dependency of model.dependencies) {
      if (dependency.predecessorId === selectedRowId) {
        connectedRowIds.add(dependency.successorId);
      }
      if (dependency.successorId === selectedRowId) {
        connectedRowIds.add(dependency.predecessorId);
      }
    }
  }
  return { selectedRowId, connectedRowIds };
}

function barOpacity(row: GanttRow, trace: GanttTraceContext): number {
  if (!trace.selectedRowId) {
    return 1;
  }
  if (trace.connectedRowIds.has(row.id)) {
    return 1;
  }
  if (row.type !== "task") {
    return 0.66;
  }
  return 0.24;
}

function isCriticalDependency(dependency: GanttDependency, model: GanttModel): boolean {
  const rows = new Map(model.rows.map((row) => [row.id, row]));
  return Boolean(rows.get(dependency.predecessorId)?.critical && rows.get(dependency.successorId)?.critical);
}

function rowFill(row: GanttRow, index: number): string {
  if (row.milestone) {
    return ganttColors.milestoneSoft;
  }
  if (row.type === "project") {
    return ganttColors.projectBand;
  }
  if (row.type === "wbs") {
    return ganttColors.wbsBand;
  }
  return index % 2 === 0 ? ganttColors.rowEven : ganttColors.rowOdd;
}

function tickStep(totalDuration: number): number {
  if (totalDuration <= 10) {
    return 2;
  }
  if (totalDuration <= 30) {
    return 5;
  }
  if (totalDuration <= 80) {
    return 10;
  }
  if (totalDuration <= 240) {
    return 20;
  }
  if (totalDuration <= 600) {
    return 50;
  }
  return 20;
}

function visibleTickStep(totalDuration: number, dayWidth: number): number {
  let step = tickStep(totalDuration);
  while (step * dayWidth < 42) step *= 2;
  return step;
}

function dayWidthFor(totalDuration: number): number {
  if (totalDuration > 600) {
    return 1.6;
  }
  if (totalDuration > 240) {
    return 2;
  }
  if (totalDuration > 120) {
    return 4;
  }
  if (totalDuration > 60) {
    return 7;
  }
  return 18;
}

export function ganttDayWidth(
  totalDuration: number,
  zoom = 1,
  fitWidth?: number,
  timelineStart = -timelineLeadDays(totalDuration),
): number {
  const base = dayWidthFor(totalDuration);
  if (fitWidth && fitWidth > ganttMetrics.leftPadding + ganttMetrics.rightPadding + 80) {
    const available = fitWidth - ganttMetrics.leftPadding - ganttMetrics.rightPadding - 44;
    const span = Math.max(1, Math.ceil(totalDuration - timelineStart));
    return clamp(available / span, 1.2, 36);
  }
  return clamp(base * clamp(zoom, 0.35, 3), 1.2, 54);
}

function timelineLeadDays(totalDuration: number): number {
  return tickStep(totalDuration);
}

export function ganttInitialScrollLeft(totalDuration: number, zoom = 1): number {
  return Math.max(0, timelineLeadDays(totalDuration) * ganttDayWidth(totalDuration, zoom) - 4);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function rowLabel(row: GanttRow): string {
  return row.shortName || row.name || row.id;
}

function durationTooltip(row: GanttRow): string {
  const baseline = row.baselineStart === undefined ? "" : `\nBaseline: ${baselineTooltip(row)}`;
  const progress =
    row.progress === undefined ? "" : `\nProgress: ${Math.round(row.progress * 100)}%`;
  if (row.milestone) {
    return `Milestone on ${formatTimelineDate(activeOrigin, row.start)}${baseline}`;
  }
  return `Duration: ${formatNumber(row.duration)}d\nStart: ${formatTimelineDate(activeOrigin, row.start)}\nFinish: ${formatTimelineDate(activeOrigin, row.finish)}${progress}${baseline}`;
}

function baselineTooltip(row: GanttRow): string {
  const start = row.baselineStart ?? 0;
  const finish = row.baselineFinish ?? start;
  if (row.milestone || row.baselineDuration === 0) {
    return formatTimelineDate(activeOrigin, start);
  }
  return `${formatTimelineDate(activeOrigin, start)} to ${formatTimelineDate(activeOrigin, finish)} (${formatNumber(row.baselineDuration ?? finish - start)}d)`;
}

function bindGanttSelection(element: SVGElement, rowId: string, options: GanttRendererOptions): void {
  element.addEventListener("click", (event) => {
    if (suppressedSimulationClick?.rowId === rowId && suppressedSimulationClick.until > Date.now()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    event.stopPropagation();
    options.onSelectRow?.(rowId, { x: event.clientX, y: event.clientY });
  });
  element.addEventListener("keydown", (event) => {
    if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      options.onSelectRow?.(rowId);
    }
  });
}

let suppressedSimulationClick: { rowId: string; until: number } | undefined;

function bindGanttTaskDrag(
  element: SVGElement,
  svg: SVGSVGElement,
  row: GanttRow,
  simulation: GanttSimulationRendererOptions,
): void {
  element.addEventListener("pointerdown", (event) => {
    if (!(event instanceof PointerEvent) || event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const initialClientX = event.clientX;
    const initialStart = row.start;
    const dayWidth = activeDayWidth;
    const svgRect = svg.getBoundingClientRect();
    const viewBoxWidth = svg.viewBox.baseVal.width || Number(svg.getAttribute("width")) || svgRect.width;
    const coordinateScale = svgRect.width > 0 ? viewBoxWidth / svgRect.width : 1;
    let lastStart = initialStart;
    let dragged = false;

    const finish = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      document.body.classList.remove("gantt-simulation-dragging");
      if (dragged) {
        suppressedSimulationClick = { rowId: row.id, until: Date.now() + 350 };
      }
    };
    const move = (moveEvent: PointerEvent) => {
      const deltaX = (moveEvent.clientX - initialClientX) * coordinateScale;
      if (!dragged && Math.abs(deltaX) < 3) {
        return;
      }
      dragged = true;
      const nextStart = Math.round(initialStart + deltaX / dayWidth);
      if (nextStart === lastStart) {
        return;
      }
      lastStart = nextStart;
      simulation.onMoveTask(row.id, nextStart);
    };

    document.body.classList.add("gantt-simulation-dragging");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish, { once: true });
    window.addEventListener("pointercancel", finish, { once: true });
  });
  element.addEventListener("keydown", (event) => {
    if (!(event instanceof KeyboardEvent) || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    simulation.onMoveTask(row.id, row.start + direction * (event.shiftKey ? 5 : 1));
  });
}

function bindGanttRowContextMenu(element: SVGElement, rowId: string, options: GanttRendererOptions): void {
  element.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    event.stopPropagation();
    options.onOpenContextMenu?.({ type: "row", rowId }, { x: event.clientX, y: event.clientY });
  });
}

function bindGanttRelationshipSelection(
  element: SVGElement,
  relationshipId: string,
  options: GanttRendererOptions,
): void {
  element.addEventListener("click", (event) => {
    event.stopPropagation();
    options.onSelectRelationship?.(relationshipId, { x: event.clientX, y: event.clientY });
  });
  element.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    event.stopPropagation();
    options.onOpenContextMenu?.({ type: "relationship", relationshipId }, { x: event.clientX, y: event.clientY });
  });
  element.addEventListener("keydown", (event) => {
    if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      options.onSelectRelationship?.(relationshipId);
    }
  });
}

function timeOriginX(): number {
  return ganttMetrics.leftPadding;
}

function timeX(day: number): number {
  return timeOriginX() + (day - activeTimelineStart) * activeDayWidth;
}

function barEndX(row: GanttRow): number {
  if (row.milestone) {
    return timeX(row.finish) + 8;
  }
  return timeX(row.finish);
}

function ganttTrackCenterY(index: number, track: GanttBarTrack): number {
  return ganttRowY(index) + ganttMetrics.rowHeight / 2 + (track === "secondary" ? 7 : -5);
}

export function ganttRowY(index: number): number {
  return ganttMetrics.headerHeight + index * ganttMetrics.rowHeight;
}

function arrowHeadPath(x: number, y: number): string {
  return `M ${x} ${y} l -7 -4 v 8 Z`;
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number | boolean | undefined> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value !== undefined) {
      element.setAttribute(key, String(value));
    }
  }
  return element;
}

function appendTitle(element: SVGElement, value: string): void {
  const title = el("title");
  title.textContent = value;
  element.append(title);
}

function text(
  value: string,
  x: number,
  y: number,
  options: { anchor?: "start" | "middle" | "end"; fill?: string; size?: number; weight?: number } = {},
): SVGTextElement {
  const element = el("text", {
    x,
    y,
    fill: options.fill ?? ganttColors.text,
    "font-size": options.size ?? 11,
    "font-weight": options.weight ?? 600,
    "text-anchor": options.anchor ?? "start",
    "dominant-baseline": "alphabetic",
    "pointer-events": "none",
  });
  element.textContent = value;
  return element;
}
