import type {
  CommunigramProjectView,
  CommunigramProjectViewMarker,
  CommunigramProjectViewRelationship,
} from "../domain/communigramProjectView";
import type { TaskActivityEntry, TaskValidationActivity } from "../domain/taskValidation";
import type { CommunigramMatrixProjection } from "./projectMatrixProjection";

export type MatrixWorkflowState =
  | "WORKING"
  | "DELIVERED"
  | "REVIEW_PENDING"
  | "PARTIAL"
  | "APPROVED"
  | "CHANGES_REQUESTED"
  | "AT_RISK"
  | "BLOCKED";

export interface MatrixCellWorkflowStatus {
  rowId: string;
  columnId: string;
  state: MatrixWorkflowState;
  states: readonly MatrixWorkflowState[];
  summary: string;
  detail: string;
  acceptedCount: number;
  receiverCount: number;
  sourceCount: number;
  fresh: boolean;
}

export interface MatrixRelationshipWorkflowStatus {
  relationshipId: string;
  state: "DELIVERED" | "APPROVED" | "CHANGES_REQUESTED";
  animate: boolean;
}

export interface MatrixWorkflowPresentation {
  cells: readonly MatrixCellWorkflowStatus[];
  relationships: readonly MatrixRelationshipWorkflowStatus[];
}

export interface WorkflowPulse {
  rowId: string;
  relationshipId?: string;
  kind: MatrixWorkflowState;
}

interface SourceStatus {
  rowId: string;
  columnId: string;
  state: MatrixWorkflowState;
  summary: string;
  detail: string;
  acceptedCount: number;
  receiverCount: number;
  fresh: boolean;
}

const ownerKinds = new Set(["RESPONSIBLE", "WBS_OWNER", "MILESTONE_OWNER"]);

const statePriority: Readonly<Record<MatrixWorkflowState, number>> = {
  BLOCKED: 80,
  CHANGES_REQUESTED: 70,
  AT_RISK: 60,
  REVIEW_PENDING: 50,
  PARTIAL: 45,
  DELIVERED: 40,
  WORKING: 30,
  APPROVED: 20,
};

export function buildMatrixWorkflowPresentation(
  view: CommunigramProjectView,
  matrix: CommunigramMatrixProjection,
  activities: ReadonlyMap<string, TaskValidationActivity>,
  pulse?: WorkflowPulse,
): MatrixWorkflowPresentation {
  const ownerByRow = sourceOwners(view.markers);
  const sourceStatuses: SourceStatus[] = [];
  const relationshipStatuses: MatrixRelationshipWorkflowStatus[] = [];

  for (const [rowId, activity] of activities) {
    const owner = ownerByRow.get(rowId);
    const validationStatus = validationActivityStatus(activity);
    if (owner && validationStatus) {
      sourceStatuses.push({
        rowId,
        columnId: owner.columnId,
        ...validationStatus,
        fresh: pulse?.rowId === rowId,
      });
    }

    for (const progress of latestProgressEntriesByActor(activity.entries)) {
      const status = progressEntryStatus(progress);
      const columnId = progress.actorColumnId || owner?.columnId;
      if (!status || !columnId) {
        continue;
      }
      sourceStatuses.push({
        rowId,
        columnId,
        ...status,
        fresh: pulse?.rowId === rowId && pulse.kind === status.state,
      });
    }

    if (activity.state === "NOT_SENT") {
      continue;
    }
    for (const relationship of view.relationships.filter((candidate) => candidate.predecessorId === rowId)) {
      const relationshipState = relationshipWorkflowState(activity, relationship);
      relationshipStatuses.push({
        relationshipId: relationship.id,
        state: relationshipState,
        animate:
          pulse?.rowId === rowId &&
          pulse.kind === "DELIVERED" &&
          (!pulse.relationshipId || pulse.relationshipId === relationship.id),
      });

      if (relationshipState !== "DELIVERED") {
        continue;
      }
      const successorOwner = ownerByRow.get(relationship.successorId);
      if (!successorOwner) {
        continue;
      }
      sourceStatuses.push({
        rowId: relationship.successorId,
        columnId: successorOwner.columnId,
        state: "REVIEW_PENDING",
        summary: "Review requested",
        detail: `A deliverable from ${lineLabel(view, rowId)} is waiting for review.`,
        acceptedCount: 0,
        receiverCount: 1,
        fresh: pulse?.rowId === rowId && pulse.kind === "DELIVERED",
      });
    }
  }

  return {
    cells: aggregateVisibleStatuses(sourceStatuses, matrix),
    relationships: relationshipStatuses,
  };
}

export function workflowStatusKey(rowId: string, columnId: string): string {
  return `${rowId}\n${columnId}`;
}

export function workflowStatusTooltip(status: MatrixCellWorkflowStatus): string {
  return status.detail ? `${status.summary}\n${status.detail}` : status.summary;
}

function validationActivityStatus(
  activity: TaskValidationActivity,
): Omit<SourceStatus, "rowId" | "columnId" | "fresh"> | undefined {
  if (activity.state === "CHANGES_REQUESTED") {
    return {
      state: "CHANGES_REQUESTED",
      summary: "Changes requested",
      detail: countDetail(activity.changesRequestedCount, "receiver requested changes", "receivers requested changes"),
      acceptedCount: activity.acceptedCount,
      receiverCount: activity.receiverCount,
    };
  }
  if (activity.state === "APPROVED") {
    return {
      state: "APPROVED",
      summary: "Accepted",
      detail: countDetail(activity.acceptedCount, "receiver accepted this deliverable", "receivers accepted this deliverable"),
      acceptedCount: activity.acceptedCount,
      receiverCount: activity.receiverCount,
    };
  }
  if (activity.state === "PENDING") {
    const partial = activity.acceptedCount > 0;
    return {
      state: partial ? "PARTIAL" : "DELIVERED",
      summary: partial ? "Partially accepted" : "Delivered",
      detail: partial
        ? `${activity.acceptedCount} of ${activity.receiverCount} receivers accepted; the remaining decisions are pending.`
        : countDetail(activity.receiverCount, "receiver decision is pending", "receiver decisions are pending"),
      acceptedCount: activity.acceptedCount,
      receiverCount: activity.receiverCount,
    };
  }

  return undefined;
}

function progressEntryStatus(
  progress: TaskActivityEntry,
): Omit<SourceStatus, "rowId" | "columnId" | "fresh"> | undefined {
  if (progress.status === "RED" || progress.status === "RED_CROSS") {
    return progressStatus("BLOCKED", "Blocked", progress);
  }
  if (progress.status === "YELLOW") {
    return progressStatus("AT_RISK", "Needs attention", progress);
  }
  if (progress.status === "GREEN" || progress.status === "BLUE") {
    return progressStatus("WORKING", progress.status === "GREEN" ? "On track" : "Work in progress", progress);
  }
  return undefined;
}

function progressStatus(
  state: MatrixWorkflowState,
  summary: string,
  entry: TaskActivityEntry,
): Omit<SourceStatus, "rowId" | "columnId" | "fresh"> {
  return {
    state,
    summary,
    detail: entry.message.trim() || "Latest task progress update.",
    acceptedCount: 0,
    receiverCount: 0,
  };
}

function latestProgressEntriesByActor(entries: readonly TaskActivityEntry[]): TaskActivityEntry[] {
  const result = new Map<string, TaskActivityEntry>();
  for (const entry of [...entries]
    .filter((candidate) => candidate.type === "PROGRESS")
    .sort((left, right) => dateValue(right.date) - dateValue(left.date))) {
    const actor = entry.actorColumnId ?? "";
    if (!result.has(actor)) {
      result.set(actor, entry);
    }
  }
  return [...result.values()];
}

function relationshipWorkflowState(
  activity: TaskValidationActivity,
  relationship: CommunigramProjectViewRelationship,
): MatrixRelationshipWorkflowStatus["state"] {
  const latestDecision = activity.entries
    .filter((entry) => entry.type === "DECISION" && entry.relationshipId === relationship.id)
    .sort((left, right) => dateValue(right.date) - dateValue(left.date))[0];
  if (latestDecision?.status === "CHANGES_REQUESTED") {
    return "CHANGES_REQUESTED";
  }
  if (latestDecision?.status === "APPROVED") {
    return "APPROVED";
  }
  return "DELIVERED";
}

function aggregateVisibleStatuses(
  statuses: readonly SourceStatus[],
  matrix: CommunigramMatrixProjection,
): MatrixCellWorkflowStatus[] {
  const grouped = new Map<string, SourceStatus[]>();
  for (const status of statuses) {
    const rowId = matrix.visibleRowFor(status.rowId);
    const columnId = matrix.visibleColumnFor(status.columnId);
    if (!matrix.markerFor(rowId, columnId)) {
      continue;
    }
    const key = workflowStatusKey(rowId, columnId);
    const visibleStatus = { ...status, rowId, columnId };
    grouped.set(key, [...(grouped.get(key) ?? []), visibleStatus]);
  }

  return [...grouped.values()].map((group) => {
    const ordered = [...group].sort((left, right) => statePriority[right.state] - statePriority[left.state]);
    const primary = ordered[0];
    const states = [...new Set(ordered.map((status) => status.state))];
    const sourceCount = group.length;
    return {
      rowId: primary.rowId,
      columnId: primary.columnId,
      state: primary.state,
      states,
      summary: sourceCount > 1 ? `${primary.summary} and ${sourceCount - 1} more status${sourceCount === 2 ? "" : "es"}` : primary.summary,
      detail: sourceCount > 1 ? `${sourceCount} underlying workflow signals are represented here.` : primary.detail,
      acceptedCount: group.reduce((sum, status) => sum + status.acceptedCount, 0),
      receiverCount: group.reduce((sum, status) => sum + status.receiverCount, 0),
      sourceCount,
      fresh: group.some((status) => status.fresh),
    };
  });
}

function sourceOwners(markers: readonly CommunigramProjectViewMarker[]): Map<string, CommunigramProjectViewMarker> {
  const result = new Map<string, CommunigramProjectViewMarker>();
  for (const marker of markers) {
    if (ownerKinds.has(marker.kind)) {
      result.set(marker.rowId, marker);
    }
  }
  return result;
}

function lineLabel(view: CommunigramProjectView, rowId: string): string {
  const line = view.lines.find((candidate) => candidate.id === rowId);
  if (!line) {
    return rowId;
  }
  return [line.shortName, line.name].filter((value) => value.trim()).join(" - ") || line.id;
}

function countDetail(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}.`;
}

function dateValue(value?: string): number {
  if (!value) {
    return 0;
  }
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}
