import { describe, expect, it } from "vitest";

import type { CommunigramProjectView } from "../domain/communigramProjectView";
import { assignmentColumnPath, assignmentColumns, matchingAssignmentColumns } from "./rowAssignments";

const view: CommunigramProjectView = {
  project: { id: "project:1", shortName: "P", name: "Project" },
  lines: [],
  columns: [
    { id: "resource:2", type: "resource", label: "EL - Elena", parentId: "resource:1", sequenceNumber: 10 },
  ],
  availableColumns: [
    { id: "resource:1", type: "resource", label: "RND - Research", parentId: "", sequenceNumber: 10 },
    { id: "resource:2", type: "resource", label: "EL - Elena", parentId: "resource:1", sequenceNumber: 10 },
    { id: "role:3", type: "role", label: "QA - Quality", parentId: "", sequenceNumber: 20 },
  ],
  markers: [{ rowId: "task:7", columnId: "role:3", kind: "PARTICIPANT" }],
  relationships: [],
};

describe("row assignments", () => {
  it("includes unused server resources without duplicating visible columns", () => {
    expect(assignmentColumns(view).map((column) => column.id)).toEqual(["resource:1", "resource:2", "role:3"]);
  });

  it("puts existing assignments first and searches labels and actor types", () => {
    expect(matchingAssignmentColumns(view, "task:7", "").map((column) => column.id)).toEqual([
      "role:3",
      "resource:2",
      "resource:1",
    ]);
    expect(matchingAssignmentColumns(view, "task:7", "resource").map((column) => column.id)).toEqual([
      "resource:2",
      "resource:1",
    ]);
  });

  it("builds a concise hierarchy path", () => {
    expect(assignmentColumnPath(view.columns[0], assignmentColumns(view))).toBe("RND - Research");
  });
});
