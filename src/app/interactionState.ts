import type { CommunigramMarkerKind } from "../domain/communigramProjectView";

export type ToolMode =
  | "select"
  | "owner"
  | "participant"
  | "informed"
  | "relationship"
  | "wbs"
  | "task"
  | "milestone";

export type MatrixSelection =
  | { type: "none" }
  | { type: "row"; rowId: string }
  | { type: "column"; columnId: string }
  | { type: "cell"; rowId: string; columnId: string }
  | { type: "marker"; rowId: string; columnId: string }
  | { type: "relationship"; relationshipId: string };

export type MatrixHit =
  | { type: "row"; rowId: string }
  | { type: "column"; columnId: string }
  | { type: "cell"; rowId: string; columnId: string }
  | { type: "marker"; rowId: string; columnId: string }
  | { type: "relationship"; relationshipId: string };

export type InteractionCommand =
  | { type: "setMarker"; rowId: string; columnId: string; kind: CommunigramMarkerKind }
  | { type: "createRelationship"; predecessorId: string; successorId: string }
  | { type: "createLine"; lineType: "wbs" | "task" | "milestone"; parentId: string };

export interface InteractionState {
  toolMode: ToolMode;
  selection: MatrixSelection;
  pendingRelationshipSourceId?: string;
  command?: InteractionCommand;
}

export function initialInteractionState(): InteractionState {
  return {
    toolMode: "select",
    selection: { type: "none" },
  };
}

export function applyMatrixHit(state: InteractionState, hit: MatrixHit): InteractionState {
  const next: InteractionState = { ...state, command: undefined };

  if (state.toolMode === "select") {
    return { ...next, selection: selectionForHit(hit), pendingRelationshipSourceId: undefined };
  }

  if (state.toolMode === "relationship") {
    const rowId = rowIdForRelationshipHit(hit);
    if (!rowId) {
      return { ...next, selection: selectionForHit(hit) };
    }
    if (!state.pendingRelationshipSourceId || state.pendingRelationshipSourceId === rowId) {
      return {
        ...next,
        selection: { type: "row", rowId },
        pendingRelationshipSourceId: rowId,
      };
    }
    return {
      ...next,
      selection: { type: "row", rowId },
      pendingRelationshipSourceId: undefined,
      command: {
        type: "createRelationship",
        predecessorId: state.pendingRelationshipSourceId,
        successorId: rowId,
      },
    };
  }

  const markerKind = markerKindForTool(state.toolMode);
  if (markerKind && (hit.type === "cell" || hit.type === "marker")) {
    return {
      ...next,
      selection: { type: "cell", rowId: hit.rowId, columnId: hit.columnId },
      pendingRelationshipSourceId: undefined,
      command: { type: "setMarker", rowId: hit.rowId, columnId: hit.columnId, kind: markerKind },
    };
  }

  const lineType = lineTypeForTool(state.toolMode);
  if (lineType && hit.type === "row") {
    return {
      ...next,
      selection: { type: "row", rowId: hit.rowId },
      pendingRelationshipSourceId: undefined,
      command: { type: "createLine", lineType, parentId: hit.rowId },
    };
  }

  return { ...next, selection: selectionForHit(hit) };
}

export function applyRelationshipDrag(
  state: InteractionState,
  predecessorId: string,
  successorId: string,
): InteractionState {
  const next: InteractionState = {
    ...state,
    command: undefined,
    pendingRelationshipSourceId: undefined,
    selection: { type: "none" },
  };

  if (predecessorId === successorId) {
    return next;
  }

  return {
    ...next,
    command: {
      type: "createRelationship",
      predecessorId,
      successorId,
    },
  };
}

function selectionForHit(hit: MatrixHit): MatrixSelection {
  switch (hit.type) {
    case "row":
      return { type: "row", rowId: hit.rowId };
    case "column":
      return { type: "column", columnId: hit.columnId };
    case "cell":
      return { type: "cell", rowId: hit.rowId, columnId: hit.columnId };
    case "marker":
      return { type: "marker", rowId: hit.rowId, columnId: hit.columnId };
    case "relationship":
      return { type: "relationship", relationshipId: hit.relationshipId };
  }
}

function rowIdForRelationshipHit(hit: MatrixHit): string | undefined {
  return hit.type === "row" || hit.type === "cell" || hit.type === "marker" ? hit.rowId : undefined;
}

function markerKindForTool(toolMode: ToolMode): CommunigramMarkerKind | undefined {
  switch (toolMode) {
    case "owner":
      return "RESPONSIBLE";
    case "participant":
      return "PARTICIPANT";
    case "informed":
      return "INFORMED";
    default:
      return undefined;
  }
}

function lineTypeForTool(toolMode: ToolMode): "wbs" | "task" | "milestone" | undefined {
  switch (toolMode) {
    case "wbs":
      return "wbs";
    case "task":
      return "task";
    case "milestone":
      return "milestone";
    default:
      return undefined;
  }
}
