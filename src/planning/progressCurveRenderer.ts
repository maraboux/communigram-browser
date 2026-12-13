import type {
  ProgressCurvePoint,
  ProgressCurveSeries,
  ProgressCurveSeriesKind,
  ProjectProgressCurveModel,
} from "./progressCurveModel";

const SVG_NS = "http://www.w3.org/2000/svg";

export interface ProgressCurveRendererOptions {
  onSelectRow?(rowId: string, position?: { x: number; y: number }): void;
}

interface ChartGeometry {
  left: number;
  top: number;
  plotWidth: number;
  plotHeight: number;
  dayWidth: number;
}

const seriesStyles: Record<ProgressCurveSeriesKind, { stroke: string; width: number; dash?: string }> = {
  baseline: { stroke: "#d18412", width: 2, dash: "7 5" },
  planned: { stroke: "#2563eb", width: 2.7 },
  actual: { stroke: "#0f8a6b", width: 3.2 },
};

export function renderProgressCurve(
  target: HTMLElement,
  model: ProjectProgressCurveModel,
  options: ProgressCurveRendererOptions = {},
): void {
  target.replaceChildren();
  const left = 58;
  const right = 28;
  const top = 170;
  const bottom = 48;
  const dayWidth = progressDayWidth(model.totalDuration);
  const availableWidth = Math.max(320, (target.clientWidth || 620) - left - right);
  const plotWidth = Math.max(availableWidth, Math.ceil(model.totalDuration) * dayWidth);
  const plotHeight = Math.max(230, Math.min(430, (target.clientHeight || 470) - top - bottom));
  const width = left + plotWidth + right;
  const height = top + plotHeight + bottom;
  const geometry = { left, top, plotWidth, plotHeight, dayWidth: plotWidth / Math.max(1, model.totalDuration) };
  const svg = el("svg", {
    class: "progress-curve-svg",
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": `Progress curves for ${model.projectLabel}`,
  });

  svg.append(el("rect", { x: 0, y: 0, width, height, fill: "#ffffff" }));
  drawLegend(svg, geometry);
  drawGrid(svg, model, geometry);
  drawToday(svg, model, geometry);
  const actual = model.series.find((series) => series.kind === "actual");
  if (actual?.points.length) {
    drawActualArea(svg, actual, geometry);
  }
  for (const series of model.series) {
    drawSeries(svg, series, geometry, options);
  }
  if (!model.series.some((series) => series.points.length)) {
    svg.append(text("Schedule the project to create progress curves", left + 16, top + 42, {
      fill: "#64748b",
      size: 13,
      weight: 650,
    }));
  }
  target.append(svg);
}

function drawLegend(svg: SVGSVGElement, geometry: ChartGeometry): void {
  let x = geometry.left;
  const y = 143;
  for (const kind of ["actual", "planned", "baseline"] as const) {
    const style = seriesStyles[kind];
    svg.append(el("line", {
      x1: x,
      y1: y,
      x2: x + 22,
      y2: y,
      stroke: style.stroke,
      "stroke-width": style.width,
      "stroke-dasharray": style.dash,
      "stroke-linecap": "round",
    }));
    const label = kind === "actual" ? "Actual" : kind === "planned" ? "Current plan" : "Baseline";
    svg.append(text(label, x + 29, y + 4, { fill: "#53657a", size: 10, weight: 750 }));
    x += kind === "planned" ? 112 : 94;
  }
}

function drawGrid(svg: SVGSVGElement, model: ProjectProgressCurveModel, geometry: ChartGeometry): void {
  const { left, top, plotWidth, plotHeight } = geometry;
  const baseline = top + plotHeight;
  for (const percent of [0, 25, 50, 75, 100]) {
    const y = progressY(percent, geometry);
    svg.append(el("line", {
      x1: left,
      y1: y,
      x2: left + plotWidth,
      y2: y,
      stroke: percent === 0 ? "#b9c7d5" : "#e7edf3",
      "stroke-width": percent === 0 ? 1.2 : 1,
    }));
    svg.append(text(`${percent}%`, left - 9, y + 4, { anchor: "end", fill: "#6b7a8c", size: 10, weight: 700 }));
  }

  const step = progressTickStep(model.totalDuration);
  for (let day = 0; day <= Math.ceil(model.totalDuration); day += step) {
    const x = progressX(day, geometry);
    svg.append(el("line", { x1: x, y1: top, x2: x, y2: baseline, stroke: day === 0 ? "#b9c7d5" : "#edf2f7" }));
    svg.append(text(axisLabel(model, day), x, baseline + 23, {
      anchor: day === 0 ? "start" : "middle",
      fill: "#64748b",
      size: 10,
      weight: 700,
    }));
  }
}

function drawToday(svg: SVGSVGElement, model: ProjectProgressCurveModel, geometry: ChartGeometry): void {
  if (model.todayDay === undefined || model.todayDay < 0 || model.todayDay > model.totalDuration) {
    return;
  }
  const x = progressX(model.todayDay, geometry);
  svg.append(el("line", {
    x1: x,
    y1: geometry.top - 8,
    x2: x,
    y2: geometry.top + geometry.plotHeight,
    stroke: "#8b5cf6",
    "stroke-width": 1.4,
    "stroke-dasharray": "3 5",
  }));
  svg.append(text("Today", x + 6, geometry.top - 13, { fill: "#7c3aed", size: 9, weight: 800 }));
}

function drawActualArea(svg: SVGSVGElement, series: ProgressCurveSeries, geometry: ChartGeometry): void {
  const points = seriesPathPoints(series, geometry);
  if (points.length < 2) {
    return;
  }
  const baseline = geometry.top + geometry.plotHeight;
  const first = points[0];
  const last = points[points.length - 1];
  const path = `M ${first.x} ${baseline} L ${points.map((point) => `${point.x} ${point.y}`).join(" L ")} L ${last.x} ${baseline} Z`;
  svg.append(el("path", { d: path, fill: "#0f8a6b", opacity: 0.08, "pointer-events": "none" }));
}

function drawSeries(
  svg: SVGSVGElement,
  series: ProgressCurveSeries,
  geometry: ChartGeometry,
  options: ProgressCurveRendererOptions,
): void {
  if (!series.points.length) {
    return;
  }
  const style = seriesStyles[series.kind];
  const pathPoints = seriesPathPoints(series, geometry);
  svg.append(el("path", {
    d: `M ${pathPoints.map((point) => `${point.x} ${point.y}`).join(" L ")}`,
    fill: "none",
    stroke: style.stroke,
    "stroke-width": style.width,
    "stroke-dasharray": style.dash,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "pointer-events": "none",
  }));
  series.points.forEach((point) => drawPoint(svg, series, point, geometry, options));
}

function drawPoint(
  svg: SVGSVGElement,
  series: ProgressCurveSeries,
  point: ProgressCurvePoint,
  geometry: ChartGeometry,
  options: ProgressCurveRendererOptions,
): void {
  const style = seriesStyles[series.kind];
  const x = progressX(point.day, geometry);
  const y = progressY(point.percent, geometry);
  const group = el("g", {
    class: `progress-curve-point progress-curve-point-${series.kind}`,
    role: "button",
    tabindex: 0,
    "aria-label": `${series.label}, ${formatPercent(point.percent)}, ${point.taskLabels.join(", ")}`,
  });
  appendTitle(
    group,
    `${series.label} · ${point.date ?? `D${Math.round(point.day)}`} · ${formatPercent(point.percent)}\n${point.taskLabels.join("\n")}`,
  );
  group.append(el("circle", { cx: x, cy: y, r: 7, fill: "transparent" }));
  group.append(el("circle", {
    cx: x,
    cy: y,
    r: series.kind === "actual" ? 4.2 : 3.3,
    fill: series.kind === "baseline" ? "#ffffff" : style.stroke,
    stroke: style.stroke,
    "stroke-width": 2,
  }));
  group.addEventListener("click", (event) => {
    const rowId = point.taskIds[0];
    if (rowId) options.onSelectRow?.(rowId, { x: event.clientX, y: event.clientY });
  });
  group.addEventListener("keydown", (event) => {
    if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      const rowId = point.taskIds[0];
      if (rowId) options.onSelectRow?.(rowId);
    }
  });
  svg.append(group);
}

function seriesPathPoints(series: ProgressCurveSeries, geometry: ChartGeometry): { x: number; y: number }[] {
  return [
    { x: progressX(0, geometry), y: progressY(0, geometry) },
    ...series.points.map((point) => ({ x: progressX(point.day, geometry), y: progressY(point.percent, geometry) })),
  ];
}

function progressX(day: number, geometry: ChartGeometry): number {
  return geometry.left + day * geometry.dayWidth;
}

function progressY(percent: number, geometry: ChartGeometry): number {
  return geometry.top + geometry.plotHeight - (Math.max(0, Math.min(100, percent)) / 100) * geometry.plotHeight;
}

function progressDayWidth(totalDuration: number): number {
  if (totalDuration > 600) return 1.8;
  if (totalDuration > 240) return 2.5;
  if (totalDuration > 120) return 4;
  if (totalDuration > 60) return 7;
  return 14;
}

function progressTickStep(totalDuration: number): number {
  if (totalDuration <= 14) return 2;
  if (totalDuration <= 40) return 5;
  if (totalDuration <= 100) return 10;
  if (totalDuration <= 240) return 20;
  if (totalDuration <= 600) return 50;
  return 100;
}

function axisLabel(model: ProjectProgressCurveModel, day: number): string {
  if (!model.startDate) {
    return `D${day}`;
  }
  const date = new Date(`${model.startDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + day);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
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
