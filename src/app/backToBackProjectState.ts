import type { CommunigramProjectSummary } from "../api/communigramApi";

export type BackToBackRelationshipSide = "primary" | "secondary";

export interface BackToBackProjectIds {
  primaryProjectId: string;
  secondaryProjectId?: string;
}

export function resolveBackToBackProjectIds(
  projects: readonly CommunigramProjectSummary[],
  preferredPrimaryProjectId: string | undefined,
  preferredSecondaryProjectId?: string,
): BackToBackProjectIds {
  const primaryProjectId =
    preferredPrimaryProjectId && projects.some((project) => project.id === preferredPrimaryProjectId)
      ? preferredPrimaryProjectId
      : projects[0]?.id ?? preferredPrimaryProjectId ?? "";
  const secondaryProjectId =
    preferredSecondaryProjectId &&
    preferredSecondaryProjectId !== primaryProjectId &&
    projects.some((project) => project.id === preferredSecondaryProjectId)
      ? preferredSecondaryProjectId
      : projects.find((project) => project.id !== primaryProjectId)?.id;

  return { primaryProjectId, secondaryProjectId };
}

export function relationshipSelectionId(side: BackToBackRelationshipSide, relationshipId: string): string {
  return side === "secondary" ? `secondary:${relationshipId}` : relationshipId;
}

export function parseRelationshipSelectionId(selectionId: string): {
  relationshipId: string;
  side: BackToBackRelationshipSide;
} {
  return selectionId.startsWith("secondary:")
    ? { relationshipId: selectionId.slice("secondary:".length), side: "secondary" }
    : { relationshipId: selectionId, side: "primary" };
}

export interface BackToBackRelationshipDragContext {
  sourceSide?: BackToBackRelationshipSide;
  targetSide?: BackToBackRelationshipSide;
}

export type BackToBackRelationshipDragTarget =
  | { type: "primary" }
  | { type: "secondary" }
  | { sourceSide: BackToBackRelationshipSide; targetSide: BackToBackRelationshipSide; type: "cross" }
  | { type: "unknown" };

export function resolveBackToBackRelationshipDrag(
  primaryRowIds: ReadonlySet<string>,
  secondaryRowIds: ReadonlySet<string>,
  predecessorRowId: string,
  successorRowId: string,
  context: BackToBackRelationshipDragContext = {},
): BackToBackRelationshipDragTarget {
  const sourceSide = context.sourceSide ?? inferSide(predecessorRowId, primaryRowIds, secondaryRowIds);
  const targetSide = context.targetSide ?? inferSide(successorRowId, primaryRowIds, secondaryRowIds);

  if (!sourceSide || !targetSide) {
    return { type: "unknown" };
  }
  if (sourceSide !== targetSide) {
    return { sourceSide, targetSide, type: "cross" };
  }
  return { type: sourceSide };
}

function inferSide(
  rowId: string,
  primaryRowIds: ReadonlySet<string>,
  secondaryRowIds: ReadonlySet<string>,
): BackToBackRelationshipSide | undefined {
  const primary = primaryRowIds.has(rowId);
  const secondary = secondaryRowIds.has(rowId);
  if (primary === secondary) {
    return undefined;
  }
  return primary ? "primary" : "secondary";
}
