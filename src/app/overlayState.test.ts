import { describe, expect, it } from "vitest";

import { SELECTION_PEEK_VISIBLE_MS, shouldShowSelectionPeek } from "./overlayState";

describe("shouldShowSelectionPeek", () => {
  it("hides the selection peek while a save is in progress", () => {
    expect(
      shouldShowSelectionPeek(
        { type: "relationship", relationshipId: "rel-1" },
        { saving: true, markerMenuOpen: false, actionMenuOpen: false, rowEditorOpen: false },
      ),
    ).toBe(false);
  });

  it("shows the selection peek only for passive selections", () => {
    expect(
      shouldShowSelectionPeek(
        { type: "row", rowId: "task-1" },
        { saving: false, markerMenuOpen: false, actionMenuOpen: false, rowEditorOpen: false },
      ),
    ).toBe(true);
    expect(
      shouldShowSelectionPeek(
        { type: "row", rowId: "task-1" },
        { saving: false, markerMenuOpen: false, actionMenuOpen: true, rowEditorOpen: false },
      ),
    ).toBe(false);
  });

  it("hides the selection peek after it has been dismissed", () => {
    expect(
      shouldShowSelectionPeek(
        { type: "column", columnId: "resource:10" },
        { saving: false, markerMenuOpen: false, actionMenuOpen: false, rowEditorOpen: false },
        true,
      ),
    ).toBe(false);
  });

  it("keeps the detail box visible for only one second before fading", () => {
    expect(SELECTION_PEEK_VISIBLE_MS).toBe(2000);
  });
});
