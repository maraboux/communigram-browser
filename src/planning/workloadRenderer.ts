import type { ResourceWorkloadModel, WorkloadBucket } from "./workloadModel";
import { formatTimelineTick, isWeekendDay, parsedTimelineDate } from "./timelineScale";

const SVG_NS = "http://www.w3.org/2000/svg";

export interface WorkloadRendererOptions {
  onSelectRow?(rowId: string, position?: { x: number; y: number }): void;
}

export function renderWorkloadChart(
  target: HTMLElement,
  model: ResourceWorkloadModel,
  options: WorkloadRendererOptions = {},
): void {
  target.replaceChildren();
  const dayWidth = workloadDayWidth(model.totalDuration);
  const leadDays = workloadTickStep(model.totalDuration);
  const left = 52 + leadDays * dayWidth;
  const right = 24;
  const top = 82;
  const bottom = 42;
  const plotHeight = Math.max(220, Math.min(420, (target.clientHeight || 430) - top - bottom));
  const timelineWidth = Math.max(260, Math.ceil(model.totalDuration + leadDays) * dayWidth);
  const width = left + timelineWidth + right;
  const height = top + plotHeight + bottom;
  const maximum = workloadScaleMaximum(model);
  const svg = el("svg", {
    class: "workload-svg",
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": `Resource workload for ${model.label}`,
  });

  svg.append(el("rect", { x: 0, y: 0, width, height, fill: "#ffffff" }));
  drawGrid(svg, model, { left, top, plotHeight, timelineWidth, dayWidth, leadDays, maximum });
  model.buckets.forEach((bucket) =>
    drawBucket(svg, bucket, model, { left, top, plotHeight, dayWidth, maximum }, options),
  );
  drawCapacityLine(svg, model, { left, top, plotHeight, timelineWidth, maximum });
  target.append(svg);
}

interface ChartGeometry {
  left: number;
  top: number;
  plotHeight: number;
  timelineWidth: number;
  dayWidth: number;
  leadDays: number;
  maximum: number;
}

function drawGrid(svg: SVGSVGElement, model: ResourceWorkloadModel, geometry: ChartGeometry): void {
  const { left, top, plotHeight, timelineWidth, dayWidth, leadDays, maximum } = geometry;
  const baseline = top + plotHeight;
  const step = workloadTickStep(model.totalDuration);
  const origin = parsedTimelineDate(model.origin);
  for (let day = -leadDays; day <= Math.ceil(model.totalDuration); day += 1) {
    if (!isWeekendDay(origin, day)) {
      continue;
    }
    svg.append(el("rect", { x: left + day * dayWidth, y: top, width: dayWidth, height: plotHeight, fill: "#f1f5f9", "pointer-events": "none" }));
  }
  for (const ratio of [0, 0.5, 1]) {
    const value = ratio * model.capacity;
    const y = baseline - (value / maximum) * plotHeight;
    svg.append(el("line", { x1: left, y1: y, x2: left + timelineWidth, y2: y, stroke: ratio === 1 ? "#8aa0b5" : "#e6edf4", "stroke-dasharray": ratio === 1 ? "5 4" : undefined }));
    svg.append(text(`${Math.round(value)}%`, left - 8, y + 4, { anchor: "end", fill: "#6b7a8c", size: 10, weight: 700 }));
  }
  for (let day = -leadDays; day <= Math.ceil(model.totalDuration); day += step) {
    const x = left + day * dayWidth;
    svg.append(el("line", { x1: x, y1: top, x2: x, y2: baseline, stroke: day === 0 ? "#aab8c7" : "#edf2f7" }));
    svg.append(text(formatTimelineTick(origin, day, dayWidth), x, baseline + 22, { anchor: day === 0 ? "start" : "middle", fill: "#64748b", size: 10, weight: 700 }));
  }
  if (model.dataDateDay !== undefined) {
    const x = left + model.dataDateDay * dayWidth;
    svg.append(el("line", { x1: x, y1: top, x2: x, y2: baseline, stroke: "#c2410c", "stroke-width": 1.3, "stroke-dasharray": "4 3", "pointer-events": "none" }));
    svg.append(text("Data date", x + 4, top + 12, { fill: "#c2410c", size: 9, weight: 780 }));
  }
}

function drawBucket(
  svg: SVGSVGElement,
  bucket: WorkloadBucket,
  model: ResourceWorkloadModel,
  geometry: Pick<ChartGeometry, "left" | "top" | "plotHeight" | "dayWidth" | "maximum">,
  options: WorkloadRendererOptions,
): void {
  if (bucket.load <= 0) {
    return;
  }
  const { left, top, plotHeight, dayWidth, maximum } = geometry;
  const baseline = top + plotHeight;
  const x = left + bucket.day * dayWidth + Math.max(1, dayWidth * 0.1);
  const width = Math.max(2, dayWidth * 0.8);
  const state = workloadState(bucket.load, model.capacity);
  let accumulated = 0;
  for (const [index, contribution] of bucket.contributors.entries()) {
    const segmentHeight = Math.max(1, (contribution.allocation / maximum) * plotHeight);
    const y = baseline - ((accumulated + contribution.allocation) / maximum) * plotHeight;
    const segment = el("rect", {
      x,
      y,
      width,
      height: segmentHeight,
      rx: index === bucket.contributors.length - 1 ? Math.min(3, width / 3) : 0,
      fill: workloadColor(state, index),
      stroke: "#ffffff",
      "stroke-width": bucket.contributors.length > 1 ? 0.7 : 0,
      role: "button",
      tabindex: 0,
      class: "workload-segment",
      "aria-label": `${contribution.label}, day ${bucket.day}, ${formatPercent(contribution.allocation)} allocation`,
    });
    appendTitle(
      segment,
      `D${bucket.day}\n${contribution.label}: ${formatPercent(contribution.allocation)}\n` +
        `Total demand: ${formatPercent(bucket.load)} / ${formatPercent(model.capacity)} capacity`,
    );
    segment.addEventListener("click", (event) =>
      options.onSelectRow?.(contribution.rowId, { x: event.clientX, y: event.clientY }),
    );
    segment.addEventListener("keydown", (event) => {
      if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        options.onSelectRow?.(contribution.rowId);
      }
    });
    svg.append(segment);
    accumulated += contribution.allocation;
  }
}

function drawCapacityLine(
  svg: SVGSVGElement,
  model: ResourceWorkloadModel,
  geometry: Pick<ChartGeometry, "left" | "top" | "plotHeight" | "timelineWidth" | "maximum">,
): void {
  const y = geometry.top + geometry.plotHeight - (model.capacity / geometry.maximum) * geometry.plotHeight;
  svg.append(el("line", { x1: geometry.left, y1: y, x2: geometry.left + geometry.timelineWidth, y2: y, stroke: "#475569", "stroke-width": 1.2, "stroke-dasharray": "5 4", "pointer-events": "none" }));
  svg.append(text("Capacity", geometry.left + 8, y - 7, { fill: "#475569", size: 10, weight: 750 }));
}

function workloadScaleMaximum(model: ResourceWorkloadModel): number {
  return Math.max(100, model.capacity * 1.25, model.peakLoad * 1.12);
}

function workloadState(load: number, capacity: number): "normal" | "attention" | "overload" {
  if (load > capacity + 0.001) {
    return "overload";
  }
  if (load >= capacity * 0.85) {
    return "attention";
  }
  return "normal";
}

function workloadColor(state: "normal" | "attention" | "overload", index: number): string {
  const colors = {
    normal: ["#4fa3d6", "#2f86bd", "#75b9df"],
    attention: ["#e0a31a", "#c98508", "#f1bd45"],
    overload: ["#dc3f45", "#b91c2b", "#ef6b6f"],
  } as const;
  const palette = colors[state];
  return palette[index % palette.length];
}

function workloadDayWidth(totalDuration: number): number {
  if (totalDuration > 600) return 1.6;
  if (totalDuration > 240) return 2;
  if (totalDuration > 120) return 4;
  if (totalDuration > 60) return 7;
  return 18;
}

function workloadTickStep(totalDuration: number): number {
  if (totalDuration <= 10) return 2;
  if (totalDuration <= 30) return 5;
  if (totalDuration <= 80) return 10;
  if (totalDuration <= 240) return 20;
  if (totalDuration <= 600) return 50;
  return 100;
}

function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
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
  options: { anchor?: "start" | "middle" | "end"; fill: string; size: number; weight: number },
): SVGTextElement {
  const node = el("text", {
    x,
    y,
    fill: options.fill,
    "font-size": options.size,
    "font-weight": options.weight,
    "text-anchor": options.anchor ?? "start",
  });
  node.textContent = value;
  return node;
}

function appendTitle(target: SVGElement, value: string): void {
  const title = el("title", {});
  title.textContent = value;
  target.append(title);
}
