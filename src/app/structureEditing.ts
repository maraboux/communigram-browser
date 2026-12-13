import type { MoveLineRequest } from "../api/communigramApi";
import type { CommunigramProjectView, CommunigramProjectViewLine } from "../domain/communigramProjectView";

export interface RowStructureOperations {
  moveUp?: MoveLineRequest;
  moveDown?: MoveLineRequest;
  indent?: MoveLineRequest;
  outdent?: MoveLineRequest;
}

export function rowStructureOperations(view: CommunigramProjectView, rowId: string): RowStructureOperations {
  const line = view.lines.find((candidate) => candidate.id === rowId);
  if (!line) {
    return {};
  }

  const siblings = orderedChildren(view, line.parentId);
  const index = siblings.findIndex((candidate) => candidate.id === rowId);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : undefined;
  const parent = view.lines.find((candidate) => candidate.id === line.parentId);

  return {
    ...(previous
      ? {
          moveUp: {
            parentId: line.parentId,
            ...(index > 1 ? { previousSiblingId: siblings[index - 2].id } : {}),
          },
        }
      : {}),
    ...(next ? { moveDown: { parentId: line.parentId, previousSiblingId: next.id } } : {}),
    ...(previous?.type === "wbs"
      ? {
          indent: {
            parentId: previous.id,
            ...previousSibling(orderedChildren(view, previous.id)),
          },
        }
      : {}),
    ...(parent?.type === "wbs"
      ? { outdent: { parentId: parent.parentId, previousSiblingId: parent.id } }
      : {}),
  };
}

export function pasteTargetRequest(view: CommunigramProjectView, parentId: string): MoveLineRequest {
  return {
    parentId,
    ...previousSibling(orderedChildren(view, parentId)),
  };
}

export function canContainRows(view: CommunigramProjectView, rowId: string): boolean {
  return rowId === view.project.id || view.lines.some((line) => line.id === rowId && line.type === "wbs");
}

function orderedChildren(view: CommunigramProjectView, parentId: string): CommunigramProjectViewLine[] {
  return view.lines
    .map((line, sourceIndex) => ({ line, sourceIndex }))
    .filter(({ line }) => line.parentId === parentId)
    .sort((left, right) => left.line.sequenceNumber - right.line.sequenceNumber || left.sourceIndex - right.sourceIndex)
    .map(({ line }) => line);
}

function previousSibling(lines: readonly CommunigramProjectViewLine[]): Pick<MoveLineRequest, "previousSiblingId"> | object {
  const last = lines.at(-1);
  return last ? { previousSiblingId: last.id } : {};
}
