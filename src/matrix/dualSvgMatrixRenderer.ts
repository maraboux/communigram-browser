import {
  backToBackMatrixSize,
  backToBackCrossArrowPath,
  backToBackStageLayout,
  crossProjectLinkEndpoints,
  dualMatrixMarkerPoint,
  type BackToBackCrossLink,
} from "./dualProjectMatrix";
import { personalRowCaption } from "../app/myWork";
import type { CommunigramMatrixProjection, ProjectedMatrixRow } from "./projectMatrixProjection";
import {
  matrixMetrics,
  renderSvgMatrix,
  type ClientPosition,
  type SvgMatrixHandlers,
  type SvgMatrixRenderOptions,
} from "./svgMatrixRenderer";

const SVG_NS = "http://www.w3.org/2000/svg";

export interface BackToBackMatrixRenderOptions {
  crossLinks?: readonly BackToBackCrossLink[];
  onOpenCrossLinkContextMenu?: (relationshipId: string, position: ClientPosition) => void;
  onSelectCrossLink?: (relationshipId: string, position: ClientPosition) => void;
  primaryOptions?: SvgMatrixRenderOptions;
  selectedCrossLinkId?: string;
  secondaryOptions?: SvgMatrixRenderOptions;
}

export function renderBackToBackSvgMatrix(
  target: HTMLElement,
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  primaryHandlers: SvgMatrixHandlers,
  secondaryHandlers: SvgMatrixHandlers,
  options: BackToBackMatrixRenderOptions = {},
): void {
  target.replaceChildren();

  const layout = backToBackStageLayout(primaryMatrix, secondaryMatrix);
  const stage = document.createElement("div");
  stage.className = "dual-matrix-stage";
  stage.style.width = `${layout.width}px`;
  stage.style.height = `${layout.height}px`;

  const primaryHost = document.createElement("div");
  primaryHost.className = "dual-matrix-pane dual-matrix-primary";
  primaryHost.style.left = `${layout.primaryX}px`;
  primaryHost.style.width = `${layout.primaryWidth}px`;
  primaryHost.style.height = `${layout.primaryHeight}px`;

  const lane = document.createElement("div");
  lane.className = "dual-coordination-lane";
  lane.style.left = `${layout.primaryWidth}px`;
  lane.style.width = `${layout.laneWidth}px`;
  lane.style.height = `${layout.height}px`;

  const secondaryHost = document.createElement("div");
  secondaryHost.className = "dual-matrix-pane dual-matrix-secondary";
  secondaryHost.style.left = `${layout.secondaryX}px`;
  secondaryHost.style.width = `${layout.secondaryWidth}px`;
  secondaryHost.style.height = `${layout.secondaryHeight}px`;

  stage.append(primaryHost, lane, secondaryHost);
  target.append(stage);

  renderSvgMatrix(primaryHost, primaryMatrix, primaryHandlers, {
    ...options.primaryOptions,
    relationshipDragEnabled: options.primaryOptions?.relationshipDragEnabled ?? false,
  });
  renderSvgMatrix(secondaryHost, secondaryMatrix, secondaryHandlers, {
    ...options.secondaryOptions,
    relationshipDragEnabled: options.secondaryOptions?.relationshipDragEnabled ?? false,
  });
  secondaryHost.querySelector(".matrix-svg")?.classList.add("mirrored-communigram-svg");
  renderSecondaryLabelOverlay(secondaryHost, secondaryMatrix);

  const overlay = crossProjectOverlay(primaryMatrix, secondaryMatrix, options);
  stage.append(overlay);
}

function renderSecondaryLabelOverlay(target: HTMLElement, matrix: CommunigramMatrixProjection): void {
  target.querySelector(".dual-secondary-label-overlay")?.remove();

  const size = backToBackMatrixSize(matrix);
  const svg = svgEl("svg", {
    class: "dual-secondary-label-overlay",
    width: size.width,
    height: size.height,
    viewBox: `0 0 ${size.width} ${size.height}`,
    "aria-hidden": "true",
  });

  drawSecondaryRowLabels(svg, matrix, size.width);
  target.append(svg);
}

function drawSecondaryRowLabels(svg: SVGSVGElement, matrix: CommunigramMatrixProjection, matrixWidth: number): void {
  matrix.rows.forEach((row, index) => {
    const y = matrixMetrics.columnHeaderHeight + index * matrixMetrics.rowHeight;
    const labelX = secondaryRowLabelEndX(row, matrixWidth);
    const availableWidth = Math.max(64, labelX - (matrixWidth - matrixMetrics.rowHeaderWidth) - 14);
    const titleMaxLength = Math.max(8, Math.floor(availableWidth / (row.type === "project" ? 7.7 : 7.1)));
    const titleWeight = row.type === "project" || row.type === "wbs" || row.milestone ? 780 : 620;
    svg.append(
      svgText(shorten(displayRowName(row), titleMaxLength), labelX, y + 15, {
        anchor: "end",
        className: "dual-secondary-row-label",
        color: "#182230",
        size: row.type === "project" ? 13.6 : 12.5,
        weight: titleWeight,
      }),
    );
    svg.append(
      svgText(rowSubtitle(row), labelX, y + 29, {
        anchor: "end",
        className: "dual-secondary-row-subtitle",
        color: row.milestone ? "#8a6818" : "#657487",
        size: 10,
        weight: row.milestone ? 720 : 560,
      }),
    );
  });
}

function secondaryRowLabelEndX(row: ProjectedMatrixRow, matrixWidth: number): number {
  const rightEdgeInset = 62;
  if (row.type === "project") {
    return matrixWidth - rightEdgeInset;
  }
  if (row.type === "wbs") {
    return matrixWidth - rightEdgeInset - 32 - Math.max(0, row.depth - 1) * 20;
  }
  return matrixWidth - rightEdgeInset - 72 - Math.max(0, row.depth - 1) * 18;
}

function displayRowName(row: ProjectedMatrixRow): string {
  const shortName = row.shortName.trim();
  const name = row.name.trim();
  if (shortName && name && !name.startsWith(shortName)) {
    return `${shortName} - ${name}`;
  }
  return name || shortName || row.id;
}

function rowSubtitle(row: ProjectedMatrixRow): string {
  return personalRowCaption(row);
}

function shorten(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, Math.max(0, maxLength - 3))}...`;
}

function crossProjectOverlay(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  options: BackToBackMatrixRenderOptions,
): SVGSVGElement {
  const layout = backToBackStageLayout(primaryMatrix, secondaryMatrix);
  const svg = svgEl("svg", {
    class: "dual-cross-overlay",
    width: layout.width,
    height: layout.height,
    viewBox: `0 0 ${layout.width} ${layout.height}`,
    role: "group",
    "aria-label": "Cross-project arrows",
  });
  const defs = svgEl("defs");
  const marker = svgEl("marker", {
    id: "dual-cross-arrowhead",
    markerHeight: 8,
    markerWidth: 8,
    orient: "auto",
    refX: 7,
    refY: 4,
    viewBox: "0 0 8 8",
  });
  marker.append(svgEl("path", { d: "M 0 0 L 8 4 L 0 8 z", fill: "#7c3aed" }));
  defs.append(marker);
  svg.append(defs);

  for (const route of crossProjectLinkEndpoints(primaryMatrix, secondaryMatrix, options.crossLinks ?? [])) {
    const start = pointForEndpoint(primaryMatrix, secondaryMatrix, route.from);
    const end = pointForEndpoint(primaryMatrix, secondaryMatrix, route.to);
    if (!start || !end) {
      continue;
    }
    const adjusted = insetLine(start, end, 15);
    const path = backToBackCrossArrowPath(adjusted.start, adjusted.end);
    const selected = options.selectedCrossLinkId === route.id;
    svg.append(
      svgEl("path", {
        d: path,
        fill: "none",
        stroke: selected ? "rgba(37, 99, 235, 0.22)" : "rgba(124, 58, 237, 0.14)",
        "stroke-linecap": "round",
        "stroke-width": selected ? 11 : 9,
        "pointer-events": "none",
      }),
    );
    svg.append(
      svgEl("path", {
        d: path,
        fill: "none",
        stroke: selected ? "#2563eb" : "#7c3aed",
        "stroke-linecap": "round",
        "stroke-width": selected ? 3.2 : 2.4,
        "marker-end": "url(#dual-cross-arrowhead)",
        "pointer-events": "none",
      }),
    );
    const hitPath = svgEl("path", {
      d: path,
      fill: "none",
      stroke: "transparent",
      "stroke-linecap": "round",
      "stroke-width": 16,
      "pointer-events": "stroke",
      role: "button",
      tabindex: 0,
      "aria-label": "Select cross-project arrow",
      "data-cross-relationship-id": route.id,
    });
    bindCrossLinkHitPath(hitPath, route.id, options);
    svg.append(hitPath);
  }

  return svg;
}

function bindCrossLinkHitPath(
  element: SVGPathElement,
  relationshipId: string,
  options: BackToBackMatrixRenderOptions,
): void {
  element.addEventListener("click", (event) => {
    options.onSelectCrossLink?.(relationshipId, { x: event.clientX, y: event.clientY });
  });
  element.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    options.onOpenCrossLinkContextMenu?.(relationshipId, { x: event.clientX, y: event.clientY });
  });
  element.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    event.preventDefault();
    const rect = element.getBoundingClientRect();
    options.onSelectCrossLink?.(relationshipId, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  });
}

function pointForEndpoint(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
  endpoint: ReturnType<typeof crossProjectLinkEndpoints>[number]["from"],
) {
  const matrix = endpoint.side === "primary" ? primaryMatrix : secondaryMatrix;
  const layout = backToBackStageLayout(primaryMatrix, secondaryMatrix);
  const point = dualMatrixMarkerPoint(matrix, endpoint.side, endpoint.rowId, endpoint.columnId);
  if (!point) {
    return undefined;
  }
  return {
    x: point.x + (endpoint.side === "secondary" ? layout.secondaryX : layout.primaryX),
    y: point.y,
  };
}

function insetLine(start: { x: number; y: number }, end: { x: number; y: number }, inset: number) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) {
    return { start, end };
  }
  const unitX = dx / length;
  const unitY = dy / length;
  return {
    end: {
      x: Math.round((end.x - unitX * inset) * 100) / 100,
      y: Math.round((end.y - unitY * inset) * 100) / 100,
    },
    start: {
      x: Math.round((start.x + unitX * inset) * 100) / 100,
      y: Math.round((start.y + unitY * inset) * 100) / 100,
    },
  };
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  name: K,
  attributes: Record<string, string | number | boolean | undefined> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined) {
      element.setAttribute(key, String(value));
    }
  }
  return element;
}

function svgText(
  value: string,
  x: number,
  y: number,
  options: {
    anchor?: "start" | "middle" | "end";
    className?: string;
    color?: string;
    size?: number;
    weight?: number;
  } = {},
): SVGTextElement {
  const element = svgEl("text", {
    class: options.className,
    fill: options.color ?? "#182230",
    "font-size": options.size ?? 12,
    "font-weight": options.weight ?? 600,
    "pointer-events": "none",
    "text-anchor": options.anchor,
    x,
    y,
  });
  element.textContent = value;
  return element;
}

function addNativeTitle(element: SVGElement, value: string): void {
  element.setAttribute("data-tooltip", value);
  element.setAttribute("title", value);
  const title = svgEl("title");
  title.textContent = value;
  element.prepend(title);
}
