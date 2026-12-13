import { describe, expect, it } from "vitest";

import type { CommunigramProjectView } from "../domain/communigramProjectView";
import { canChangeMarker, canCreateLine, canEditLineField, canManageRelationship, lineCapabilities } from "./projectCapabilities";

const view: CommunigramProjectView = {
  project: { id: "project:1", shortName: "P", name: "Project" },
  lines: [],
  columns: [],
  markers: [],
  relationships: [],
  capabilities: {
    source: "legacy-project-profile",
    superUser: false,
    schedule: false,
    manageRelationships: false,
    lines: {
      "wbs:10": {
        editFields: ["name"],
        editOwner: false,
        editParticipants: true,
        createWbs: false,
        createTask: true,
        createMilestone: true,
        delete: false,
        move: false,
        copy: true,
        convertToWbs: false,
        manageRelationships: true,
      },
    },
  },
};

describe("project capabilities", () => {
  it("uses legacy field and marker rights for a known row", () => {
    expect(canEditLineField(view, "wbs:10", "name")).toBe(true);
    expect(canEditLineField(view, "wbs:10", "duration")).toBe(false);
    expect(canChangeMarker(view, "wbs:10", "owner")).toBe(false);
    expect(canChangeMarker(view, "wbs:10", "participant")).toBe(true);
  });

  it("distinguishes child row types and endpoint relationship rights", () => {
    expect(canCreateLine(view, "wbs:10", "task")).toBe(true);
    expect(canCreateLine(view, "wbs:10", "wbs")).toBe(false);
    expect(canManageRelationship(view, { predecessorId: "wbs:10", successorId: "task:20" })).toBe(true);
  });

  it("keeps mock and older fixture views permissive", () => {
    const fixture = { ...view, capabilities: undefined };
    expect(lineCapabilities(fixture, "task:any").delete).toBe(true);
    expect(canCreateLine(fixture, "project:1", "wbs")).toBe(true);
    expect(canEditLineField(fixture, "task:any", "expectedFinishDate")).toBe(true);
    expect(canEditLineField(fixture, "task:any", "remainingDuration")).toBe(true);
  });
});
