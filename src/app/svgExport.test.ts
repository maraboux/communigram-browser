import { describe, expect, it } from "vitest";

import { standaloneSvgColor, standaloneSvgStyleText } from "./svgExport";

describe("standalone SVG export", () => {
  it("uses a compact SVG-only stylesheet", () => {
    const style = standaloneSvgStyleText();

    expect(style).toContain(".matrix-svg");
    expect(style).toContain(".mirrored-communigram-svg");
    expect(style).toContain(".workflow-status-ring");
    expect(style).toContain(".matrix-activity-bluePulse");
    expect(style).not.toContain(".app-shell");
    expect(style).not.toContain("button");
    expect(style).not.toContain("@media");
    expect(style).not.toContain("@keyframes");
    expect(style).not.toContain("animation:");
  });

  it("converts browser rgba colors to portable SVG colors and opacity", () => {
    expect(standaloneSvgColor("rgba(231, 246, 251, 0.74)")).toEqual({
      color: "rgb(231, 246, 251)",
      opacity: 0.74,
    });
    expect(standaloneSvgColor("#ffffff")).toBeUndefined();
  });
});
