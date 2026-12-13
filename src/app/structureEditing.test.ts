import { describe, expect, it } from "vitest";

import type { CommunigramProjectView } from "../domain/communigramProjectView";
import { canContainRows, pasteTargetRequest, rowStructureOperations } from "./structureEditing";

const view: CommunigramProjectView = {
  project: { id: "project:1", shortName: "P", name: "Project" },
  lines: [
    line("wbs:10", "project:1", "wbs", 10),
    line("task:11", "wbs:10", "task", 10),
    line("task:12", "wbs:10", "task", 20),
    line("wbs:20", "project:1", "wbs", 20),
    line("task:21", "project:1", "task", 30),
  ],
  columns: [],
  markers: [],
  relationships: [],
};

describe("rowStructureOperations", () => {
  it("moves a row before or after adjacent siblings", () => {
    expect(rowStructureOperations(view, "task:12").moveUp).toEqual({ parentId: "wbs:10" });
    expect(rowStructureOperations(view, "wbs:20").moveDown).toEqual({
      parentId: "project:1",
      previousSiblingId: "task:21",
    });
  });

  it("indents below a preceding WBS and outdents after its parent", () => {
    expect(rowStructureOperations(view, "task:21").indent).toEqual({
      parentId: "wbs:20",
    });
    expect(rowStructureOperations(view, "task:12").outdent).toEqual({
      parentId: "project:1",
      previousSiblingId: "wbs:10",
    });
  });

  it("only allows project and WBS rows to contain pasted branches", () => {
    expect(canContainRows(view, "project:1")).toBe(true);
    expect(canContainRows(view, "wbs:10")).toBe(true);
    expect(canContainRows(view, "task:11")).toBe(false);
    expect(pasteTargetRequest(view, "wbs:10")).toEqual({ parentId: "wbs:10", previousSiblingId: "task:12" });
  });
});

function line(id: string, parentId: string, type: "wbs" | "task", sequenceNumber: number) {
  return {
    type,
    id,
    parentId,
    shortName: id,
    name: id,
    status: "",
    trafficLight: "",
    deliverable: "",
    requirement: "",
    duration: 1,
    critical: false,
    milestone: false,
    sequenceNumber,
  };
}
