import type {
  CommunigramProjectView,
  CommunigramProjectViewColumn,
} from "../domain/communigramProjectView";

export function assignmentColumns(view: CommunigramProjectView): CommunigramProjectViewColumn[] {
  const columns = new Map<string, CommunigramProjectViewColumn>();
  for (const column of view.availableColumns ?? []) {
    columns.set(column.id, column);
  }
  for (const column of view.columns) {
    columns.set(column.id, column);
  }
  return [...columns.values()];
}

export function matchingAssignmentColumns(
  view: CommunigramProjectView,
  rowId: string,
  query: string,
  limit = 12,
): CommunigramProjectViewColumn[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const assignedColumnIds = new Set(
    view.markers.filter((marker) => marker.rowId === rowId).map((marker) => marker.columnId),
  );
  const columns = assignmentColumns(view).filter((column) => {
    if (!normalizedQuery) {
      return true;
    }
    return `${column.label} ${column.id} ${column.type}`.toLocaleLowerCase().includes(normalizedQuery);
  });

  columns.sort((left, right) => {
    const assignmentOrder = Number(assignedColumnIds.has(right.id)) - Number(assignedColumnIds.has(left.id));
    return assignmentOrder || left.label.localeCompare(right.label, undefined, { sensitivity: "base" });
  });
  return columns.slice(0, Math.max(0, limit));
}

export function assignmentColumnPath(
  column: CommunigramProjectViewColumn,
  columns: readonly CommunigramProjectViewColumn[],
): string {
  const byId = new Map(columns.map((candidate) => [candidate.id, candidate]));
  const path: string[] = [];
  const visited = new Set<string>([column.id]);
  let parentId = column.parentId;
  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = byId.get(parentId);
    if (!parent) {
      break;
    }
    path.unshift(parent.label);
    parentId = parent.parentId;
  }
  return path.join(" / ");
}
