import { describe, expect, it } from "vitest";
import type { CommunigramProjectView } from "../domain/communigramProjectView";
import type { TaskValidationActivity } from "../domain/taskValidation";
import { buildProjectActivityCenter, handoffActionsFor, receiverRelationshipId } from "./projectActivityCenter";

const view: CommunigramProjectView = {
  project: {
    id: "project:1",
    shortName: "CAR",
    name: "New car",
    dataDate: "2026-07-20",
  },
  lines: [
    {
      type: "task",
      id: "task:1",
      parentId: "project:1",
      shortName: "1.1",
      name: "Body concept",
      status: "ACTIVE",
      trafficLight: "",
      deliverable: "",
      requirement: "",
      duration: 5,
      critical: true,
      milestone: false,
      sequenceNumber: 1,
      plannedFinishDate: "2026-07-18",
    },
    {
      type: "task",
      id: "task:2",
      parentId: "project:1",
      shortName: "1.2",
      name: "Concept gate",
      status: "ACTIVE",
      trafficLight: "",
      deliverable: "",
      requirement: "",
      duration: 0,
      critical: true,
      milestone: true,
      sequenceNumber: 2,
      plannedFinishDate: "2026-07-23",
    },
  ],
  columns: [],
  markers: [],
  relationships: [],
};

function activity(overrides: Partial<TaskValidationActivity> = {}): TaskValidationActivity {
  return {
    rowId: "task:1",
    state: "PENDING",
    requestCount: 1,
    receiverCount: 1,
    acceptedCount: 0,
    changesRequestedCount: 0,
    canRequestValidation: false,
    canRestartValidation: false,
    latestRequestedAt: "2026-07-21T10:00:00Z",
    receiverActions: [
      {
        relationshipId: "rel:1",
        successorRowId: "task:2",
        successorLabel: "1.2 - Concept gate",
        status: "PENDING",
        canRespond: true,
      },
    ],
    entries: [],
    ...overrides,
  };
}

describe("buildProjectActivityCenter", () => {
  it("surfaces receiver decisions and schedule exceptions in priority order", () => {
    const model = buildProjectActivityCenter(
      [{ side: "primary", view, activities: new Map([["task:1", activity()]]) }],
      new Date("2026-07-20T12:00:00Z"),
    );

    expect(model.action.map((item) => item.kind)).toEqual(["decision", "overdue", "gate"]);
    expect(model.actionCount).toBe(3);
    expect(model.action[0]?.detail).toContain("Concept gate");
    expect(model.action[0]?.relationshipId).toBe("rel:1");
    expect(handoffActionsFor(model.action[0]!)).toEqual(["accept", "request-changes"]);
  });

  it("offers send-for-validation on owner deliverables that have not been sent", () => {
    const model = buildProjectActivityCenter(
      [
        {
          side: "primary",
          view,
          activities: new Map([
            [
              "task:1",
              activity({
                state: "NOT_SENT",
                canRequestValidation: true,
                receiverCount: 2,
                receiverActions: [],
                latestRequestedAt: undefined,
              }),
            ],
          ]),
        },
      ],
      new Date("2026-07-20T12:00:00Z"),
    );
    const send = model.action.find((item) => item.kind === "request");
    expect(send?.title).toBe("Deliverable ready to send");
    expect(handoffActionsFor(send!)).toEqual(["send-validation"]);
  });

  it("finds the receiver relationship owned by the current user", () => {
    const personal: CommunigramProjectView = {
      ...view,
      currentUserColumnId: "resource:me",
      markers: [
        { rowId: "task:1", columnId: "resource:other", kind: "RESPONSIBLE" },
        { rowId: "task:2", columnId: "resource:me", kind: "RESPONSIBLE" },
      ],
      relationships: [{ id: "rel:owned", predecessorId: "task:1", successorId: "task:2" }],
    };
    expect(receiverRelationshipId(personal, "task:1")).toBe("rel:owned");
    expect(receiverRelationshipId(personal, "task:2")).toBeUndefined();
  });

  it("keeps only the highest-priority issue for one row", () => {
    const model = buildProjectActivityCenter(
      [
        {
          side: "primary",
          view,
          activities: new Map([
            [
              "task:1",
              activity({
                state: "CHANGES_REQUESTED",
                changesRequestedCount: 1,
                receiverActions: [],
                entries: [
                  {
                    id: "progress:1",
                    type: "PROGRESS",
                    status: "YELLOW",
                    date: "2026-07-22T10:00:00Z",
                    message: "Supplier data is late",
                  },
                ],
              }),
            ],
          ]),
        },
      ],
      new Date("2026-07-20T12:00:00Z"),
    );

    expect(model.action.filter((item) => item.rowId === "task:1")).toHaveLength(1);
    expect(model.action.find((item) => item.rowId === "task:1")?.kind).toBe("changes");
  });

  it("maps activity history to a newest-first recent feed", () => {
    const model = buildProjectActivityCenter([
      {
        side: "primary",
        view,
        activities: new Map([
          [
            "task:1",
            activity({
              receiverActions: [],
              entries: [
                {
                  id: "request:1",
                  type: "REQUEST",
                  status: "PENDING",
                  date: "2026-07-20T10:00:00Z",
                  message: "Ready for review",
                },
                {
                  id: "decision:1",
                  type: "DECISION",
                  status: "APPROVED",
                  date: "2026-07-21T10:00:00Z",
                  message: "Accepted",
                },
              ],
            }),
          ],
        ]),
      },
    ]);

    expect(model.recent.map((item) => item.kind)).toEqual(["approved", "request"]);
    expect(model.recent[0]?.rowLabel).toBe("1.1 - Body concept");
  });

  it("keeps project sides distinct in a back-to-back view", () => {
    const second = {
      ...view,
      project: { ...view.project, id: "project:2", shortName: "PS" },
    };
    const model = buildProjectActivityCenter([
      { side: "primary", view, activities: new Map([["task:1", activity()]]) },
      { side: "secondary", view: second, activities: new Map([["task:1", activity()]]) },
    ]);

    expect(model.action.filter((item) => item.kind === "decision").map((item) => item.side)).toEqual([
      "primary",
      "secondary",
    ]);
    expect(new Set(model.action.map((item) => item.id)).size).toBe(model.action.length);
  });
});
