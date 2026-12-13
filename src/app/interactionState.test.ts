import { describe, expect, it } from "vitest";

import { applyMatrixHit, applyRelationshipDrag, initialInteractionState } from "./interactionState";

describe("interactionState", () => {
  it("selects cells and markers in select mode", () => {
    const state = initialInteractionState();

    expect(applyMatrixHit(state, { type: "cell", rowId: "task-1", columnId: "resource:25" })).toMatchObject({
      selection: { type: "cell", rowId: "task-1", columnId: "resource:25" },
    });
    expect(applyMatrixHit(state, { type: "marker", rowId: "task-1", columnId: "resource:25" })).toMatchObject({
      selection: { type: "marker", rowId: "task-1", columnId: "resource:25" },
    });
  });

  it("starts and completes a two-click relationship command", () => {
    const armed = { ...initialInteractionState(), toolMode: "relationship" as const };
    const afterFirst = applyMatrixHit(armed, { type: "row", rowId: "task-1" });
    const afterSecond = applyMatrixHit(afterFirst, { type: "row", rowId: "task-2" });

    expect(afterFirst.pendingRelationshipSourceId).toBe("task-1");
    expect(afterSecond.command).toEqual({
      type: "createRelationship",
      predecessorId: "task-1",
      successorId: "task-2",
    });
    expect(afterSecond.pendingRelationshipSourceId).toBeUndefined();
  });

  it("turns a drag from one row to another into a relationship command without selecting a row", () => {
    const state = initialInteractionState();

    const afterDrag = applyRelationshipDrag(state, "task-1", "task-2");

    expect(afterDrag.command).toEqual({
      type: "createRelationship",
      predecessorId: "task-1",
      successorId: "task-2",
    });
    expect(afterDrag.selection).toEqual({ type: "none" });
    expect(afterDrag.pendingRelationshipSourceId).toBeUndefined();
  });

  it("ignores drags that end on the source row without opening a contextual panel", () => {
    const state = initialInteractionState();

    const afterDrag = applyRelationshipDrag(state, "task-1", "task-1");

    expect(afterDrag.command).toBeUndefined();
    expect(afterDrag.selection).toEqual({ type: "none" });
  });

  it("turns marker tool clicks into immediate save commands", () => {
    const state = { ...initialInteractionState(), toolMode: "informed" as const };

    expect(applyMatrixHit(state, { type: "cell", rowId: "task-1", columnId: "role:7" }).command).toEqual({
      type: "setMarker",
      rowId: "task-1",
      columnId: "role:7",
      kind: "INFORMED",
    });
  });
});
