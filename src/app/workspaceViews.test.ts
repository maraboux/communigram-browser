import { describe, expect, it } from "vitest";

import {
  deleteNamedWorkspaceView,
  namedViewsStorageKey,
  readNamedWorkspaceViews,
  upsertNamedWorkspaceView,
  writeNamedWorkspaceViews,
  type NamedWorkspaceView,
} from "./workspaceViews";

const view: NamedWorkspaceView = {
  id: "view-1",
  name: "My critical work",
  updatedAt: "2026-07-22T10:00:00.000Z",
  primary: {
    rowScope: "critical",
    hiddenColumnIds: ["role-quality"],
    collapsedRowIds: ["wbs-build"],
    collapsedColumnIds: [],
  },
  planning: { open: true, width: 640, mode: "timeline", ganttZoom: 1.25, ganttFit: false },
  navigatorCollapsed: true,
};

describe("named workspace views", () => {
  it("uses a project-pair key for dual views", () => {
    expect(namedViewsStorageKey("product", "production")).toBe("communigram.named-views.product.production");
    expect(namedViewsStorageKey("product")).toBe("communigram.named-views.product");
  });

  it("round-trips a complete workspace view", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    writeNamedWorkspaceViews(storage, "project", undefined, [view]);
    expect(readNamedWorkspaceViews(storage, "project")).toEqual([view]);
  });

  it("overwrites a case-insensitive matching name without changing its identity", () => {
    const result = upsertNamedWorkspaceView([view], {
      ...view,
      id: "view-new",
      name: "my CRITICAL work",
      planning: { ...view.planning, ganttZoom: 2 },
    });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("view-1");
    expect(result[0].planning.ganttZoom).toBe(2);
  });

  it("deletes a saved view without affecting the others", () => {
    expect(deleteNamedWorkspaceView([view, { ...view, id: "view-2", name: "Gates" }], "view-1"))
      .toEqual([expect.objectContaining({ id: "view-2" })]);
  });

  it("ignores malformed stored entries", () => {
    const storage = {
      getItem: () => JSON.stringify([{ id: "broken", name: "No state" }]),
      setItem: () => undefined,
    };
    expect(readNamedWorkspaceViews(storage, "project")).toEqual([]);
  });
});
