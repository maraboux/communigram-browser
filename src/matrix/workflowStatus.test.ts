import { describe, expect, it } from "vitest";

import type { TaskValidationActivity } from "../domain/taskValidation";
import { sampleProjectView } from "../fixtures/sampleProjectView";
import { projectCommunigramMatrix } from "./projectMatrixProjection";
import { buildMatrixWorkflowPresentation } from "./workflowStatus";

describe("matrix workflow status", () => {
  it("keeps marker semantics separate while placing delivery state on the owner cell", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const activities = new Map<string, TaskValidationActivity>([
      ["task-research", activity("task-research", "PENDING", 0, 2)],
    ]);

    const presentation = buildMatrixWorkflowPresentation(sampleProjectView, matrix, activities);
    const source = presentation.cells.find((status) => status.rowId === "task-research");

    expect(source).toMatchObject({ state: "DELIVERED", receiverCount: 2 });
    expect(matrix.ownerMarkerForRow("task-research")?.kind).toBe("RESPONSIBLE");
  });

  it("shows partial acceptance and maps outstanding review to the successor owner", () => {
    const relationship = sampleProjectView.relationships[0];
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const pending = activity(relationship.predecessorId, "PENDING", 1, 2);
    pending.entries = [
      {
        id: "decision-1",
        type: "DECISION",
        status: "APPROVED",
        relationshipId: relationship.id,
        message: "Accepted",
      },
    ];
    const presentation = buildMatrixWorkflowPresentation(
      sampleProjectView,
      matrix,
      new Map([[relationship.predecessorId, pending]]),
    );

    expect(presentation.cells.find((status) => status.rowId === relationship.predecessorId)?.state).toBe("PARTIAL");
    expect(presentation.relationships.find((status) => status.relationshipId === relationship.id)?.state).toBe("APPROVED");
  });

  it("aggregates hidden descendant status into its collapsed visible owner cell", () => {
    const view = {
      ...sampleProjectView,
      markers: sampleProjectView.markers.map((marker) =>
        marker.rowId === "task-prototype" && marker.kind === "RESPONSIBLE"
          ? { ...marker, columnId: "resource-alice" }
          : marker,
      ),
    };
    const matrix = projectCommunigramMatrix(view, { collapsedRowIds: new Set(["wbs-design"]) });
    const activities = new Map<string, TaskValidationActivity>([
      ["task-research", activity("task-research", "CHANGES_REQUESTED", 0, 1, 1)],
      ["task-prototype", activity("task-prototype", "PENDING", 0, 1)],
    ]);
    const presentation = buildMatrixWorkflowPresentation(view, matrix, activities);

    expect(presentation.cells).toContainEqual(
      expect.objectContaining({ rowId: "wbs-design", state: "CHANGES_REQUESTED", sourceCount: 3 }),
    );
  });

  it("maps legacy traffic-light updates to working and attention states", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const onTrack = activity("task-research", "NOT_SENT", 0, 0);
    onTrack.entries = [
      { id: "progress", type: "PROGRESS", status: "GREEN", message: "First package complete" },
    ];

    const presentation = buildMatrixWorkflowPresentation(sampleProjectView, matrix, new Map([[onTrack.rowId, onTrack]]));

    expect(presentation.cells.find((status) => status.rowId === onTrack.rowId)).toMatchObject({
      state: "WORKING",
      summary: "On track",
      detail: "First package complete",
    });
  });

  it("places each participant's latest progress update on that participant cell", () => {
    const matrix = projectCommunigramMatrix(sampleProjectView);
    const progress = activity("task-research", "NOT_SENT", 0, 0);
    progress.entries = [
      {
        id: "progress-alice-old",
        type: "PROGRESS",
        status: "GREEN",
        date: "2026-07-20T09:00:00Z",
        actorColumnId: "resource-alice",
        message: "Earlier update",
      },
      {
        id: "progress-alice-new",
        type: "PROGRESS",
        status: "YELLOW",
        date: "2026-07-21T09:00:00Z",
        actorColumnId: "resource-alice",
        message: "Input is late",
      },
    ];

    const presentation = buildMatrixWorkflowPresentation(sampleProjectView, matrix, new Map([[progress.rowId, progress]]));

    expect(
      presentation.cells.find(
        (status) => status.rowId === progress.rowId && status.columnId === "resource-alice",
      ),
    ).toMatchObject({ state: "AT_RISK", detail: "Input is late" });
  });
});

function activity(
  rowId: string,
  state: TaskValidationActivity["state"],
  acceptedCount: number,
  receiverCount: number,
  changesRequestedCount = 0,
): TaskValidationActivity {
  return {
    rowId,
    state,
    requestCount: state === "NOT_SENT" ? 0 : 1,
    receiverCount,
    acceptedCount,
    changesRequestedCount,
    canRequestValidation: true,
    canRestartValidation: state !== "NOT_SENT",
    entries: [],
  };
}
