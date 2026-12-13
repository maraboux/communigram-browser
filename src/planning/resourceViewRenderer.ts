import type { ResourceAssignmentBar, ResourceLane, ResourceViewModel } from "./resourceViewModel";
import {
  formatTimelineDate,
  formatTimelineTick,
  isWeekendDay,
  parsedTimelineDate,
} from "./timelineScale";

const SVG_NS = "http://www.w3.org/2000/svg";

export const resourceViewMetrics = {
  labelWidth: 168,
  headerHeight: 46,
  lanePadding: 8,
  assignmentHeight: 16,
  histogramHeight: 92,
  bottomPadding: 28,
} as const;

export interface ResourceViewRendererOptions {
  zoom?: number;
  fitWidth?: number;
  selectedRowId?: string;
  selectedColumnId?: string;
  onSelectRow?(rowId: string, position?: { x: number; y: number }): void;
  onSelectLane?(columnId: string): void;
}

export function renderResourceView(
  target: HTMLElement,
  model: ResourceViewModel,
  options: ResourceViewRendererOptions = {},
): void {
  target.replaceChildren();
  const dayWidth = resourceDayWidth(model.totalDuration, options.zoom, options.fitWidth);
  const origin = parsedTimelineDate(model.origin);
  const lead = tickStep(model.totalDuration);
  const left = resourceViewMetrics.labelWidth;
  const timelineWidth = Math.max(280, Math.ceil(model.totalDuration + lead) * dayWidth + 32);
  const lanes = model.lanes;
  const laneHeights = lanes.map((lane) => laneHeight(lane));
  const lanesHeight = laneHeights.reduce((sum, height) => sum + height, 0);
  const width = left + timelineWidth + 16;
  const height =
    resourceViewMetrics.headerHeight +
    lanesHeight +
    resourceViewMetrics.histogramHeight +
    resourceViewMetrics.bottomPadding;
  const svg = el("svg", {
    class: "resource-view-svg",
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": "Resource assignment view",
  });
  svg.append(el("rect", { x: 0, y: 0, width, height, fill: "#ffffff" }));
  drawAxis(svg, model, { left, dayWidth, lead, timelineWidth, height, origin });
  let y: number = resourceViewMetrics.headerHeight;
  const leadDays = lead;
  lanes.forEach((lane, index) => {
    const nextY = y + laneHeights[index];
    drawLane(svg, lane, {
      left,
      y,
      height: laneHeights[index],
      dayWidth,
      lead: leadDays,
      origin,
      selectedRowId: options.selectedRowId,
      selected: lane.columnId === options.selectedColumnId,
    }, options);
    y = nextY;
  });
  drawHistogram(svg, model, options.selectedColumnId, {
    left,
    y,
    dayWidth,
    timelineWidth,
    origin,
  });
  target.append(svg);
}

function drawAxis(
  svg: SVGSVGElement,
  model: ResourceViewModel,
  geometry: { left: number; dayWidth: number; lead: number; timelineWidth: number; height: number; origin?: Date },
): void {
  const { left, dayWidth, lead, timelineWidth, height, origin } = geometry;
  const axisY = resourceViewMetrics.headerHeight - 18;
  const step = visibleTickStep(model.totalDuration, dayWidth);
  svg.append(el("line", { x1: left, y1: axisY, x2: left + timelineWidth, y2: axisY, stroke: "#c9d5e2" }));
  for (let day = -lead; day <= Math.ceil(model.totalDuration); day += 1) {
    const x = left + (day + lead) * dayWidth;
    if (isWeekendDay(origin, day)) {
      svg.append(el("rect", { x, y: resourceViewMetrics.headerHeight, width: dayWidth, height: height - resourceViewMetrics.headerHeight - resourceViewMetrics.bottomPadding, fill: "#f1f5f9", "pointer-events": "none" }));
    }
  }
  for (let day = -lead; day <= Math.ceil(model.totalDuration); day += step) {
    const x = left + (day + lead) * dayWidth;
    svg.append(el("line", { x1: x, y1: axisY, x2: x, y2: height - resourceViewMetrics.bottomPadding, stroke: day === 0 ? "#aab8c7" : "#edf2f7" }));
    svg.append(text(formatTimelineTick(origin, day, dayWidth), x, axisY - 8, { fill: "#657487", size: 10, weight: 700 }));
  }
  if (model.dataDateDay !== undefined) {
    const x = left + (model.dataDateDay + lead) * dayWidth;
    svg.append(el("line", { x1: x, y1: axisY - 8, x2: x, y2: height - resourceViewMetrics.bottomPadding, stroke: "#c2410c", "stroke-width": 1.3, "stroke-dasharray": "4 3", "pointer-events": "none" }));
    svg.append(text("Data date", x + 4, axisY - 10, { fill: "#c2410c", size: 9, weight: 780 }));
  }
}

function drawLane(
  svg: SVGSVGElement,
  lane: ResourceLane,
  geometry: {
    left: number;
    y: number;
    height: number;
    dayWidth: number;
    lead: number;
    origin?: Date;
    selectedRowId?: string;
    selected: boolean;
  },
  options: ResourceViewRendererOptions,
): void {
  const { left, y, height, dayWidth, selectedRowId, selected } = geometry;
  svg.append(el("rect", { x: 0, y, width: left + 4000, height, fill: selected ? "#fff7ed" : "#ffffff" }));
  svg.append(el("line", { x1: 0, y1: y + height, x2: left + 4000, y2: y + height, stroke: "#e5edf4" }));
  const label = el("text", { x: 12, y: y + 18, fill: "#1e293b", "font-size": 12, "font-weight": 760 });
  label.textContent = lane.label;
  label.style.cursor = "pointer";
  label.addEventListener("click", () => options.onSelectLane?.(lane.columnId));
  svg.append(label);
  const meta = el("text", { x: 12, y: y + 32, fill: "#64748b", "font-size": 10, "font-weight": 650 });
  meta.textContent = `${lane.assignments.length} assignment${lane.assignments.length === 1 ? "" : "s"} · peak ${Math.round(lane.peakLoad)}%`;
  svg.append(meta);
  for (const assignment of lane.assignments) {
    drawAssignment(svg, assignment, lane, {
      left,
      y,
      dayWidth,
      lead: geometry.lead,
      origin: geometry.origin,
      selected: selectedRowId === assignment.rowId,
    }, options);
  }
}

function drawAssignment(
  svg: SVGSVGElement,
  assignment: ResourceAssignmentBar,
  lane: ResourceLane,
  geometry: { left: number; y: number; dayWidth: number; lead: number; origin?: Date; selected: boolean },
  options: ResourceViewRendererOptions,
): void {
  const x = geometry.left + (assignment.start + geometry.lead) * geometry.dayWidth;
  const y = geometry.y + resourceViewMetrics.lanePadding + 22 + assignment.track * (resourceViewMetrics.assignmentHeight + 4);
  const width = assignment.milestone
    ? Math.max(10, geometry.dayWidth)
    : Math.max(8, assignment.duration * geometry.dayWidth);
  const fill = assignment.critical ? "#dc2626" : assignment.owner ? "#1d4ed8" : "#38bdf8";
  const group = el("g", {
    role: "button",
    tabindex: 0,
    class: "resource-assignment",
    "aria-label": `${assignment.label} on ${lane.label}`,
  });
  appendTitle(
    group,
    `${assignment.label}\n${lane.label}\n${formatTimelineDate(geometry.origin, assignment.start)} → ${formatTimelineDate(geometry.origin, assignment.finish)}\n${assignment.owner ? "Owner" : "Participant"}${assignment.allocation ? ` · ${Math.round(assignment.allocation)}%` : ""}`,
  );
  if (assignment.milestone) {
    const cx = x;
    const cy = y + resourceViewMetrics.assignmentHeight / 2;
    group.append(
      el("polygon", {
        points: `${cx},${cy - 6} ${cx + 6},${cy} ${cx},${cy + 6} ${cx - 6},${cy}`,
        fill,
        stroke: geometry.selected ? "#0f172a" : "#ffffff",
        "stroke-width": geometry.selected ? 2 : 1,
      }),
    );
  } else {
    group.append(
      el("rect", {
        x,
        y,
        width,
        height: resourceViewMetrics.assignmentHeight,
        rx: 8,
        fill,
        stroke: geometry.selected ? "#0f172a" : "#ffffff",
        "stroke-width": geometry.selected ? 2 : 1,
      }),
    );
    if (width >= 44) {
      group.append(text(assignment.label, x + 6, y + 11.5, { fill: "#ffffff", size: 9, weight: 740 }));
    }
  }
  group.addEventListener("click", (event) => options.onSelectRow?.(assignment.rowId, { x: event.clientX, y: event.clientY }));
  group.addEventListener("keydown", (event) => {
    if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      options.onSelectRow?.(assignment.rowId);
    }
  });
  svg.append(group);
}

function drawHistogram(
  svg: SVGSVGElement,
  model: ResourceViewModel,
  selectedColumnId: string | undefined,
  geometry: { left: number; y: number; dayWidth: number; timelineWidth: number; origin?: Date },
): void {
  const { left, y, dayWidth, timelineWidth } = geometry;
  const top = y + 10;
  const plotHeight = resourceViewMetrics.histogramHeight - 24;
  const baseline = top + plotHeight;
  const lead = tickStep(model.totalDuration);
  const focus = selectedColumnId ? model.lanes.filter((lane) => lane.columnId === selectedColumnId) : model.lanes;
  const buckets = Array.from({ length: Math.max(1, Math.ceil(model.totalDuration)) }, (_, day) => {
    const load = focus.reduce((sum, lane) => {
      return (
        sum +
        lane.assignments
          .filter((assignment) => !assignment.milestone && assignment.start <= day && assignment.finish > day)
          .reduce((inner, assignment) => inner + Math.max(assignment.allocation, assignment.owner ? 100 : 0), 0)
      );
    }, 0);
    return { day, load };
  });
  const capacity = Math.max(100, focus.length * 100);
  const maximum = Math.max(capacity * 1.15, ...buckets.map((bucket) => bucket.load), 100);
  svg.append(el("rect", { x: 0, y, width: left + timelineWidth + 16, height: resourceViewMetrics.histogramHeight + resourceViewMetrics.bottomPadding, fill: "#f8fafc" }));
  svg.append(text(selectedColumnId ? "Selected resource load" : "All resources load", 12, y + 16, { fill: "#475569", size: 10, weight: 760 }));
  const capacityY = baseline - (capacity / maximum) * plotHeight;
  svg.append(el("line", { x1: left, y1: capacityY, x2: left + timelineWidth, y2: capacityY, stroke: "#64748b", "stroke-dasharray": "4 3" }));
  for (const bucket of buckets) {
    if (bucket.load <= 0) {
      continue;
    }
    const x = left + (bucket.day + lead) * dayWidth + dayWidth * 0.12;
    const height = Math.max(1, (bucket.load / maximum) * plotHeight);
    svg.append(
      el("rect", {
        x,
        y: baseline - height,
        width: Math.max(2, dayWidth * 0.76),
        height,
        rx: 2,
        fill: bucket.load > capacity ? "#dc2626" : "#38bdf8",
      }),
    );
  }
  svg.append(el("line", { x1: left, y1: baseline, x2: left + timelineWidth, y2: baseline, stroke: "#cbd5e1" }));
}

function laneHeight(lane: ResourceLane): number {
  return 38 + lane.tracks * (resourceViewMetrics.assignmentHeight + 4) + resourceViewMetrics.lanePadding;
}

function resourceDayWidth(totalDuration: number, zoom = 1, fitWidth?: number): number {
  const base = totalDuration > 240 ? 3 : totalDuration > 80 ? 7 : 16;
  if (fitWidth && fitWidth > resourceViewMetrics.labelWidth + 80) {
    return Math.max(1.4, (fitWidth - resourceViewMetrics.labelWidth - 24) / Math.max(1, totalDuration + tickStep(totalDuration)));
  }
  return Math.max(1.4, Math.min(36, base * Math.max(0.35, Math.min(3, zoom))));
}

function tickStep(totalDuration: number): number {
  if (totalDuration <= 10) return 2;
  if (totalDuration <= 30) return 5;
  if (totalDuration <= 80) return 10;
  if (totalDuration <= 240) return 20;
  return 40;
}

function visibleTickStep(totalDuration: number, dayWidth: number): number {
  let step = tickStep(totalDuration);
  while (step * dayWidth < 44) step *= 2;
  return step;
}

function el<K extends keyof SVGElementTagNameMap>(
  name: K,
  attributes: Record<string, string | number | undefined>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined) node.setAttribute(key, String(value));
  }
  return node;
}

function text(
  value: string,
  x: number,
  y: number,
  options: { fill: string; size: number; weight: number },
): SVGTextElement {
  const node = el("text", { x, y, fill: options.fill, "font-size": options.size, "font-weight": options.weight });
  node.textContent = value;
  return node;
}

function appendTitle(target: SVGElement, value: string): void {
  const title = el("title", {});
  title.textContent = value;
  target.append(title);
}
