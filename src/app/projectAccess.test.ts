import { describe, expect, it } from "vitest";
import { projectAccessConfirmation, projectAccessGroupId, projectAccessOptions } from "./projectAccess";

describe("project access", () => {
  const groups = [
    { id: "3", name: "Engineering", parentId: "1", sequenceNumber: 2 },
    { id: "1", name: "Company", parentId: "", sequenceNumber: 1 },
    { id: "2", name: "Operations", parentId: "1", sequenceNumber: 1 },
  ];

  it("orders and indents the OBS hierarchy", () => {
    expect(projectAccessOptions(groups).map(({ id, depth }) => [id, depth])).toEqual([
      ["1", 0],
      ["2", 1],
      ["3", 1],
    ]);
  });

  it("reads the access group from the project or WBS", () => {
    const view = {
      project: { id: "project:7", shortName: "P", name: "Project", accessGroupId: "1" },
      lines: [],
      columns: [],
      markers: [],
      relationships: [],
    };
    expect(projectAccessGroupId(view, { type: "project", id: "project:7", accessGroupId: "9" } as never)).toBe("1");
    expect(projectAccessGroupId(view, { type: "wbs", id: "wbs:2", accessGroupId: "3" } as never)).toBe("3");
  });

  it("warns that access changes affect the branch", () => {
    expect(projectAccessConfirmation("Engineering", "wbs")).toContain("subproject and its descendants");
    expect(projectAccessConfirmation("Engineering", "project")).toContain("entire project");
  });
});
