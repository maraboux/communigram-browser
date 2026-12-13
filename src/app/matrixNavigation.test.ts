import { describe, expect, it } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import {
  collapsibleColumnIds,
  collapsibleRowIds,
  columnAncestorIds,
  rowAncestorIds,
  searchMatrixDocuments,
} from "./matrixNavigation";

describe("matrix navigation", () => {
  it("finds rows by title, deliverable, and hierarchy path", () => {
    expect(searchMatrixDocuments([{ side: "primary", view: sampleProjectView }], "research")[0]).toMatchObject({
      type: "row",
      id: "task-research",
    });
    expect(searchMatrixDocuments([{ side: "primary", view: sampleProjectView }], "collapsed rows arrows")).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: "task-prototype" })]),
    );
  });

  it("finds owner columns and retains the project side", () => {
    expect(
      searchMatrixDocuments([{ side: "secondary", view: sampleProjectView }], "frontend")[0],
    ).toMatchObject({ side: "secondary", type: "column", id: "role-frontend" });
  });

  it("identifies collapsible groups without treating leaves as groups", () => {
    expect(collapsibleRowIds(sampleProjectView)).toEqual(["project-alpha", "wbs-design", "wbs-build"]);
    expect(collapsibleColumnIds(sampleProjectView)).toEqual(expect.arrayContaining(["role-engineering"]));
    expect(collapsibleColumnIds(sampleProjectView)).not.toContain("resource-alice");
  });

  it("returns ancestors in reveal order", () => {
    expect(rowAncestorIds(sampleProjectView, "task-research")).toEqual(["wbs-design", "project-alpha"]);
    expect(columnAncestorIds(sampleProjectView, "role-frontend")).toEqual(["role-engineering"]);
  });
});
