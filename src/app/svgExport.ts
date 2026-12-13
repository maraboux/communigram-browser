const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

export function prepareStandaloneSvg(svg: SVGSVGElement): SVGSVGElement {
  svg.setAttribute("xmlns", SVG_NAMESPACE);
  svg.setAttribute("version", "1.1");
  svg.setAttribute("preserveAspectRatio", "xMinYMin meet");
  svg.setAttribute("color-interpolation", "sRGB");

  svg.querySelectorAll("style").forEach((element) => element.remove());
  svg.querySelectorAll("script, foreignObject, animate, animateMotion, set").forEach((element) => element.remove());
  svg.querySelectorAll('[role="button"]').forEach((element) => element.remove());
  svg.querySelectorAll(".workflow-delivery-packet, .workflow-status-event-ring").forEach((element) => element.remove());
  normalizeSvgColorAttributes(svg);

  for (const element of svg.querySelectorAll<SVGElement>("*")) {
    for (const attribute of Array.from(element.attributes)) {
      if (
        attribute.name === "tabindex" ||
        attribute.name === "role" ||
        attribute.name === "pointer-events" ||
        attribute.name.startsWith("aria-") ||
        attribute.name.startsWith("data-")
      ) {
        element.removeAttribute(attribute.name);
      }
    }
  }

  const style = document.createElementNS(SVG_NAMESPACE, "style");
  style.setAttribute("type", "text/css");
  style.textContent = standaloneSvgStyleText();
  svg.append(style);
  return svg;
}

export function serializeStandaloneSvg(svg: SVGSVGElement): string {
  const prepared = prepareStandaloneSvg(svg);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(prepared)}`;
}

export function standaloneSvgStyleText(): string {
  return `
    svg {
      font-family: Inter, "Segoe UI", Arial, sans-serif;
      text-rendering: geometricPrecision;
    }
    text {
      letter-spacing: 0;
    }
    .matrix-svg,
    .dual-secondary-label-overlay {
      overflow: visible;
    }
    .mirrored-communigram-svg {
      transform: scaleX(-1);
      transform-origin: center;
    }
    .mirrored-communigram-svg text {
      transform: scaleX(-1);
      transform-box: fill-box;
      transform-origin: center;
    }
    .mirrored-communigram-svg .matrix-row-label,
    .mirrored-communigram-svg .matrix-row-subtitle {
      opacity: 0;
    }
    .dual-secondary-row-label,
    .dual-secondary-row-subtitle {
      paint-order: stroke;
      stroke: #ffffff;
      stroke-opacity: 0.72;
      stroke-width: 2.4px;
    }
    .matrix-coordinate-pill {
      paint-order: stroke;
      stroke: #ffffff;
      stroke-opacity: 0.82;
      stroke-width: 3px;
      stroke-linejoin: round;
    }
    .matrix-activity-base {
      opacity: 0.24;
    }
    .matrix-activity-ring {
      fill: none;
      stroke-width: 1.6;
      opacity: 0.42;
    }
    .matrix-activity-spark {
      opacity: 0.46;
    }
    .matrix-activity-fill {
      opacity: 0.2;
    }
    .matrix-activity-breath-ring,
    .matrix-activity-ripple {
      fill: none;
      stroke-width: 1.6;
      opacity: 0.42;
    }
    .matrix-activity-scan,
    .matrix-activity-corner-spark,
    .matrix-activity-gate-bar,
    .matrix-activity-gate-diamond {
      opacity: 0.5;
    }
    .matrix-activity-bluePulse .matrix-activity-base { fill: #38bdf8; }
    .matrix-activity-bluePulse .matrix-activity-ring { stroke: #0284c7; }
    .matrix-activity-bluePulse .matrix-activity-spark { fill: #0ea5e9; }
    .matrix-activity-amberGlow .matrix-activity-base { fill: #f59e0b; }
    .matrix-activity-amberGlow .matrix-activity-ring { stroke: #d97706; }
    .matrix-activity-amberGlow .matrix-activity-spark { fill: #fbbf24; }
    .matrix-activity-greenSweep .matrix-activity-base { fill: #22c55e; }
    .matrix-activity-greenSweep .matrix-activity-ring { stroke: #15803d; }
    .matrix-activity-greenSweep .matrix-activity-spark { fill: #86efac; }
    .matrix-activity-violetBreathe .matrix-activity-base { fill: #8b5cf6; }
    .matrix-activity-violetBreathe .matrix-activity-ring { stroke: #6d28d9; }
    .matrix-activity-violetBreathe .matrix-activity-spark { fill: #c4b5fd; }
    .matrix-activity-roseSignal .matrix-activity-base { fill: #fb7185; }
    .matrix-activity-roseSignal .matrix-activity-ring { stroke: #e11d48; }
    .matrix-activity-roseSignal .matrix-activity-spark { fill: #fecdd3; }
    .workflow-status-keyline {
      fill: none;
      stroke: #ffffff;
      stroke-width: 5.4;
    }
    .workflow-status-ring {
      fill: none;
      stroke-width: 2.8;
      stroke-linecap: round;
    }
    .workflow-status-WORKING .workflow-status-ring { stroke: #1677d2; }
    .workflow-status-DELIVERED .workflow-status-ring { stroke: #078f9a; }
    .workflow-status-REVIEW_PENDING .workflow-status-ring,
    .workflow-status-PARTIAL .workflow-status-ring { stroke: #b66a0a; }
    .workflow-status-APPROVED .workflow-status-ring { stroke: #16845b; }
    .workflow-status-CHANGES_REQUESTED .workflow-status-ring { stroke: #c05a0c; }
    .workflow-status-AT_RISK .workflow-status-ring { stroke: #b77908; }
    .workflow-status-BLOCKED .workflow-status-ring { stroke: #b42318; }
    .workflow-status-symbol {
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 1.8;
    }
  `;
}

function normalizeSvgColorAttributes(svg: SVGSVGElement): void {
  for (const element of [svg, ...svg.querySelectorAll<SVGElement>("*")]) {
    normalizeSvgColorAttribute(element, "fill", "fill-opacity");
    normalizeSvgColorAttribute(element, "stroke", "stroke-opacity");
  }
}

function normalizeSvgColorAttribute(
  element: SVGElement,
  colorAttribute: "fill" | "stroke",
  opacityAttribute: "fill-opacity" | "stroke-opacity",
): void {
  const value = element.getAttribute(colorAttribute);
  if (!value) return;
  const normalized = standaloneSvgColor(value);
  if (!normalized) return;

  element.setAttribute(colorAttribute, normalized.color);
  if (normalized.opacity < 1) {
    const existingOpacity = Number.parseFloat(element.getAttribute(opacityAttribute) ?? "1");
    const opacity = Number.isFinite(existingOpacity) ? existingOpacity * normalized.opacity : normalized.opacity;
    element.setAttribute(opacityAttribute, formatOpacity(opacity));
  }
}

export function standaloneSvgColor(value: string): { color: string; opacity: number } | undefined {
  const match = value.match(
    /^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(0(?:\.\d+)?|1(?:\.0+)?)\s*\)$/i,
  );
  if (!match) return undefined;

  const red = Math.min(255, Number.parseInt(match[1], 10));
  const green = Math.min(255, Number.parseInt(match[2], 10));
  const blue = Math.min(255, Number.parseInt(match[3], 10));
  const opacity = Math.max(0, Math.min(1, Number.parseFloat(match[4])));
  return { color: `rgb(${red}, ${green}, ${blue})`, opacity };
}

function formatOpacity(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}
