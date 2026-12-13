import { describe, expect, it } from "vitest";

import { createMockCommunigramApi } from "../api/communigramApi";
import type {
  CommunigramProjectView,
  CommunigramProjectViewLine,
  CommunigramProjectViewMarker,
  CommunigramProjectViewRelationship,
} from "../domain/communigramProjectView";
import { sampleProjectView } from "../fixtures/sampleProjectView";
import {
  combineMyWorkViews,
  isMyWorkProjectId,
  MY_WORK_PROJECT_ID,
  numericProjectId,
  personalCollapsedColumnIds,
  personalCommunigram,
  personalExpandedColumnIds,
  personalRowCaption,
  personalWorkState,
  projectIdForRow,
} from "./myWork";

describe("myCommunigram personal matrix", () => {
  it("combines projects as personal roots and keeps the real project id on each row", () => {
    const secondary = {
      ...sampleProjectView,
      project: { ...sampleProjectView.project, id: "project-beta", shortName: "BETA", name: "Beta launch" },
      currentUserColumnId: "resource-alice",
      lines: sampleProjectView.lines.map((line) => ({
        ...line,
        id: `beta-${line.id}`,
        parentId: line.parentId === sampleProjectView.project.id ? "project-beta" : `beta-${line.parentId}`,
      })),
      markers: sampleProjectView.markers.map((marker) => ({ ...marker, rowId: `beta-${marker.rowId}` })),
      relationships: [],
    };
    const view = combineMyWorkViews(
      [{ ...sampleProjectView, currentUserColumnId: "resource-alice" }, secondary],
      "resource-alice",
    );

    expect(view.project.id).toBe(MY_WORK_PROJECT_ID);
    expect(view.capabilities?.schedule).toBe(false);
    expect(view.lines.filter((line) => line.type === "project").map((line) => line.shortName)).toEqual(["ALPHA", "BETA"]);
    expect(projectIdForRow(view, "task-research")).toBe("project-alpha");
    expect(projectIdForRow(view, "beta-task-research")).toBe("project-beta");
    expect(numericProjectId("project:20")).toBe("20");
    expect(numericProjectId("project-alpha")).toBe("project-alpha");
    expect(view.lines.find((line) => line.id === "task-research")?.involvement).toBe("owner");
    expect(numericProjectId("project:20")).toBe("20");
    expect(numericProjectId("project-alpha")).toBe("project-alpha");
    expect(isMyWorkProjectId(MY_WORK_PROJECT_ID)).toBe(true);
  });

  it("loads My work from the mock adapter as a combined personal matrix", async () => {
    const api = createMockCommunigramApi({ ...sampleProjectView, currentUserColumnId: "resource-alice" });
    const view = await api.loadProjectView(MY_WORK_PROJECT_ID);
    expect(view.project.id).toBe(MY_WORK_PROJECT_ID);
    expect(view.lines.some((line) => line.id === "task-research")).toBe(true);
    expect(projectIdForRow(view, "task-research")).toBe("project-alpha");
  });

  it("keeps your rows plus the deliverable before and after, and drops the rest", () => {
    const source = {
      ...sampleProjectView,
      currentUserColumnId: "resource-alice",
      lines: [
        ...sampleProjectView.lines,
        {
          type: "task" as const,
          id: "task-unrelated",
          parentId: "wbs-build",
          shortName: "ZZ",
          name: "Unrelated paperwork",
          status: "Open",
          trafficLight: "",
          deliverable: "",
          requirement: "",
          duration: 1,
          critical: false,
          milestone: false,
          sequenceNumber: 99,
        },
        {
          type: "task" as const,
          id: "task-supplier",
          parentId: "wbs-design",
          shortName: "IN",
          name: "Incoming brief",
          status: "Open",
          trafficLight: "",
          deliverable: "",
          requirement: "",
          duration: 1,
          critical: false,
          milestone: false,
          sequenceNumber: 1,
        },
      ],
      markers: [
        ...sampleProjectView.markers,
        { rowId: "task-unrelated", columnId: "resource-bob", kind: "RESPONSIBLE" as const },
        { rowId: "task-supplier", columnId: "resource-bob", kind: "RESPONSIBLE" as const },
      ],
      relationships: [
        ...sampleProjectView.relationships,
        { id: "rel-supplier-research", predecessorId: "task-supplier", successorId: "task-research" },
      ],
    };
    const view = personalCommunigram(combineMyWorkViews([source], "resource-alice"));
    const ids = view.lines.filter((line) => line.type === "task").map((line) => line.id);

    expect(ids).toContain("task-research");
    expect(ids).toContain("task-prototype");
    expect(ids).toContain("task-supplier");
    expect(ids).toContain("task-api");
    expect(ids).not.toContain("task-unrelated");
    expect(view.lines.find((line) => line.id === "task-supplier")?.involvement).toBe("before");
    expect(view.lines.find((line) => line.id === "task-api")?.involvement).toBe("after");
    expect(personalRowCaption({ id: "task-supplier", type: "task", involvement: "before" })).toBe("You receive this");
    expect(personalRowCaption({ id: "task-api", type: "task", involvement: "after" })).toBe("You deliver to this");
    expect(personalRowCaption({ id: "task-api", type: "task", involvement: "related" })).toBe("In your flow");

    const expanded = personalExpandedColumnIds(view);
    expect(expanded.has("resource-alice")).toBe(true);
    expect(expanded.has("resource-bob")).toBe(true);
    expect(expanded.has("role-frontend")).toBe(true);
    expect(personalCollapsedColumnIds(view)).not.toContain("resource-alice");
    expect(personalCollapsedColumnIds(view)).not.toContain("resource-bob");
    expect(personalCollapsedColumnIds(view)).not.toContain("role-frontend");
    expect(ids).not.toContain("milestone-beta");
  });

  it("marks planned, active, and stuck personal rows", () => {
    expect(personalWorkState({ type: "task", status: "NOT_STARTED", trafficLight: "" })).toBe("planned");
    expect(personalWorkState({ type: "task", status: "STARTED", trafficLight: "GREEN" })).toBe("active");
    expect(personalWorkState({ type: "task", status: "STARTED", trafficLight: "RED" })).toBe("stuck");
    expect(
      personalWorkState(
        { type: "task", status: "STARTED", trafficLight: "GREEN", plannedFinishDate: "2026-07-01" },
        "2026-07-20",
      ),
    ).toBe("stuck");
    expect(personalWorkState({ type: "task", status: "COMPLETED", trafficLight: "GREEN" })).toBe("done");
    expect(personalRowCaption({ id: "task-1", type: "task", involvement: "owner", workState: "stuck" })).toBe(
      "Stuck · You own this",
    );
    expect(personalRowCaption({ id: "task-1", type: "task", involvement: "owner", workState: "planned" })).toBe(
      "Planned · You own this",
    );
  });

  it("shows only active projects where you participate with a large dot, small dot, or small circle", () => {
    const product = remapSampleProject(sampleProjectView, {
      id: "project-product",
      shortName: "Product",
      name: "Product (car part)",
      status: "ACTIVE",
      prefix: "product",
      keepUserMarkers: false,
      initiatorColumnId: "resource-alice",
      extraRelationships: [{ id: "rel-cross-product", predecessorId: "task-research", successorId: "product-task-api" }],
    });
    const ps = remapSampleProject(sampleProjectView, {
      id: "project-ps",
      shortName: "PS",
      name: "Production System",
      status: "PLANNED",
      prefix: "ps",
      keepUserMarkers: true,
    });
    const informedOnly = remapSampleProject(sampleProjectView, {
      id: "project-seed",
      shortName: "SEED15",
      name: "Starter plan",
      status: "ACTIVE",
      prefix: "seed",
      keepUserMarkers: false,
      extraMarkers: [{ rowId: "seed-task-research", columnId: "resource-alice", kind: "INFORMED" as const }],
      lineOverrides: { "seed-task-research": { status: "STARTED" } },
    });
    const view = combineMyWorkViews(
      [{ ...sampleProjectView, currentUserColumnId: "resource-alice" }, product, ps, informedOnly],
      "resource-alice",
    );

    expect(view.lines.filter((line) => line.type === "project").map((line) => line.shortName)).toEqual(["ALPHA", "SEED15"]);
    expect(view.lines.some((line) => line.shortName === "Product" || line.id.startsWith("product-"))).toBe(false);
    expect(view.lines.some((line) => line.shortName === "PS" || line.id.startsWith("ps-"))).toBe(false);
    expect(view.lines.some((line) => line.id === "seed-task-research")).toBe(true);
  });

  it("keeps a participating project row even when WBS parents do not point at it", () => {
    const source = {
      ...sampleProjectView,
      currentUserColumnId: "resource-alice",
      project: { ...sampleProjectView.project, status: "ACTIVE" },
      lines: sampleProjectView.lines.map((line) =>
        line.parentId === sampleProjectView.project.id ? { ...line, parentId: "wbs:missing" } : line,
      ),
    };
    const view = combineMyWorkViews([source], "resource-alice");
    expect(view.lines.some((line) => line.type === "project" && line.shortName === "ALPHA")).toBe(true);
    expect(view.lines.some((line) => line.id === "task-research")).toBe(true);
  });

  it("collapses unused owner branches while keeping your column and neighbour owners expanded", () => {
    const view = personalCommunigram(
      combineMyWorkViews(
        [
          {
            ...sampleProjectView,
            currentUserColumnId: "resource-alice",
            columns: [
              ...sampleProjectView.columns,
              { id: "resource-contractors", type: "resource", label: "Contractors", parentId: "", sequenceNumber: 40 },
              { id: "resource-vendor", type: "resource", label: "Vendor", parentId: "resource-contractors", sequenceNumber: 10 },
            ],
            markers: [
              ...sampleProjectView.markers,
              { rowId: "task-research", columnId: "resource-vendor", kind: "PARTICIPANT" },
            ],
          },
        ],
        "resource-alice",
      ),
    );
    expect(personalCollapsedColumnIds(view)).toContain("resource-contractors");
    expect(personalExpandedColumnIds(view).has("resource-alice")).toBe(true);
  });
});

function remapSampleProject(
  source: CommunigramProjectView,
  options: {
    id: string;
    shortName: string;
    name: string;
    status: string;
    prefix: string;
    keepUserMarkers?: boolean;
    initiatorColumnId?: string;
    extraMarkers?: CommunigramProjectViewMarker[];
    extraRelationships?: CommunigramProjectViewRelationship[];
    lineOverrides?: Record<string, Partial<CommunigramProjectViewLine>>;
  },
): CommunigramProjectView {
  const prefixed = (id: string) => (id === source.project.id ? options.id : `${options.prefix}-${id}`);
  const lines = source.lines.map((line) => {
    const remapped: CommunigramProjectViewLine = {
      ...line,
      id: prefixed(line.id),
      parentId: line.parentId ? prefixed(line.parentId) : line.parentId,
      initiatorColumnId: options.initiatorColumnId,
    };
    return { ...remapped, ...options.lineOverrides?.[remapped.id] };
  });
  const markers = source.markers
    .filter((marker) => options.keepUserMarkers !== false || marker.columnId !== "resource-alice")
    .map((marker) => ({ ...marker, rowId: prefixed(marker.rowId) }));
  return {
    ...source,
    currentUserColumnId: "resource-alice",
    project: { ...source.project, id: options.id, shortName: options.shortName, name: options.name, status: options.status },
    lines,
    markers: [...markers, ...(options.extraMarkers ?? [])],
    relationships: [
      ...source.relationships.map((relationship) => ({
        ...relationship,
        id: `${options.prefix}-${relationship.id}`,
        predecessorId: prefixed(relationship.predecessorId),
        successorId: prefixed(relationship.successorId),
      })),
      ...(options.extraRelationships ?? []),
    ],
  };
}
