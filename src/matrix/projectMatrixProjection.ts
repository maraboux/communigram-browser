import type {
  CommunigramMarkerKind,
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewMarker,
  CommunigramProjectViewRelationship,
} from "../domain/communigramProjectView";

export interface ProjectMatrixProjectionOptions {
  collapsedRowIds?: ReadonlySet<string>;
  collapsedColumnIds?: ReadonlySet<string>;
}

export interface ProjectedMatrixRow {
  id: string;
  parentId: string;
  shortName: string;
  name: string;
  type: "project" | "wbs" | "task";
  milestone: boolean;
  sequenceNumber: number;
  sourceIndex: number;
  depth: number;
  expandable: boolean;
  collapsed: boolean;
  involvement?: "owner" | "participant" | "informed" | "before" | "after" | "related";
  workState?: "planned" | "active" | "stuck" | "done";
}

export interface ProjectedMatrixColumn extends CommunigramProjectViewColumn {
  depth: number;
  expandable: boolean;
  collapsed: boolean;
}

export interface RelationshipEndpoints {
  predecessorRowId: string;
  predecessorColumnId: string;
  successorRowId: string;
  successorColumnId: string;
}

interface ColumnProjection {
  visibleColumns: ProjectedMatrixColumn[];
  visibleColumnBySourceColumn: Map<string, string>;
  visibleColumnFor(columnId: string): string;
}

export class CommunigramMatrixProjection {
  readonly rows: readonly ProjectedMatrixRow[];
  readonly columns: readonly ProjectedMatrixColumn[];
  readonly relationships: readonly CommunigramProjectViewRelationship[];

  private readonly markersByRow: ReadonlyMap<string, readonly CommunigramProjectViewMarker[]>;
  private readonly ownerMarkersByRow: ReadonlyMap<string, CommunigramProjectViewMarker>;
  private readonly visibleRowBySourceRow: ReadonlyMap<string, string>;
  private readonly visibleColumnBySourceColumn: ReadonlyMap<string, string>;

  constructor(
    rows: ProjectedMatrixRow[],
    columns: ProjectedMatrixColumn[],
    relationships: CommunigramProjectViewRelationship[],
    markersByRow: Map<string, CommunigramProjectViewMarker[]>,
    ownerMarkersByRow: Map<string, CommunigramProjectViewMarker>,
    visibleRowBySourceRow: Map<string, string>,
    visibleColumnBySourceColumn: Map<string, string>,
  ) {
    this.rows = rows;
    this.columns = columns;
    this.relationships = relationships;
    this.markersByRow = markersByRow;
    this.ownerMarkersByRow = ownerMarkersByRow;
    this.visibleRowBySourceRow = visibleRowBySourceRow;
    this.visibleColumnBySourceColumn = visibleColumnBySourceColumn;
  }

  markersForRow(rowId: string): readonly CommunigramProjectViewMarker[] {
    return this.markersByRow.get(rowId) ?? [];
  }

  markerFor(rowId: string, columnId: string): CommunigramProjectViewMarker | undefined {
    return this.markersForRow(rowId).find((marker) => marker.columnId === columnId);
  }

  ownerMarkerForRow(rowId: string): CommunigramProjectViewMarker | undefined {
    return this.ownerMarkersByRow.get(rowId);
  }

  visibleRowFor(rowId: string): string {
    return this.visibleRowBySourceRow.get(rowId) ?? rowId;
  }

  visibleColumnFor(columnId: string): string {
    return this.visibleColumnBySourceColumn.get(columnId) ?? columnId;
  }

  relationshipEndpoints(
    relationship: CommunigramProjectViewRelationship,
  ): RelationshipEndpoints | undefined {
    const predecessorRowId = this.visibleRowFor(relationship.predecessorId);
    const successorRowId = this.visibleRowFor(relationship.successorId);

    if (predecessorRowId === successorRowId) {
      return undefined;
    }

    const predecessor = this.ownerMarkerForRow(predecessorRowId);
    const successor = this.ownerMarkerForRow(successorRowId);

    if (!predecessor || !successor) {
      return undefined;
    }

    return {
      predecessorRowId,
      predecessorColumnId: predecessor.columnId,
      successorRowId,
      successorColumnId: successor.columnId,
    };
  }
}

export function projectCommunigramMatrix(
  view: CommunigramProjectView,
  options: ProjectMatrixProjectionOptions = {},
): CommunigramMatrixProjection {
  const collapsedRowIds = options.collapsedRowIds ?? new Set<string>();
  const collapsedColumnIds = options.collapsedColumnIds ?? new Set<string>();
  const projectRow: ProjectedMatrixRow = {
    id: view.project.id,
    parentId: "",
    shortName: view.project.shortName,
    name: view.project.name,
    type: "project",
    milestone: false,
    sequenceNumber: 0,
    sourceIndex: -1,
    depth: 0,
    expandable: false,
    collapsed: false,
  };

  const rowsById = new Map<string, ProjectedMatrixRow>();
  rowsById.set(projectRow.id, projectRow);

  view.lines.forEach((line, sourceIndex) => {
    rowsById.set(line.id, {
      id: line.id,
      parentId: line.parentId,
      shortName: line.shortName,
      name: line.name,
      type: line.type,
      milestone: line.milestone,
      sequenceNumber: line.sequenceNumber,
      involvement: line.involvement,
      workState: line.workState,
      sourceIndex,
      depth: 0,
      expandable: false,
      collapsed: false,
    });
  });

  const childrenByParent = new Map<string, ProjectedMatrixRow[]>();
  const knownRowIds = new Set(rowsById.keys());
  for (const row of rowsById.values()) {
    if (row.id === projectRow.id) {
      continue;
    }
    const parentId = row.parentId.trim() === "" || !knownRowIds.has(row.parentId)
      ? projectRow.id
      : row.parentId;
    appendToMap(childrenByParent, parentId, row);
  }
  for (const children of childrenByParent.values()) {
    children.sort(compareRows);
  }

  const sourceMarkersByRow = new Map<string, CommunigramProjectViewMarker[]>();
  for (const marker of view.markers) {
    appendToMap(sourceMarkersByRow, marker.rowId, marker);
  }

  const rows: ProjectedMatrixRow[] = [];
  const visibleRowBySourceRow = new Map<string, string>();
  appendRow(projectRow, childrenByParent, collapsedRowIds, rows, visibleRowBySourceRow, new Set(), 0);

  const columnProjection = visibleColumns(view.columns, collapsedColumnIds);
  const renderedMarkers = new Map<string, Map<string, CommunigramProjectViewMarker>>();

  for (const row of rows) {
    for (const marker of sourceMarkersByRow.get(row.id) ?? []) {
      const directKind =
        collapsedRowIds.has(row.id) && marker.kind === "WBS_OWNER" ? "RESPONSIBLE" : marker.kind;
      const visibleColumnId = columnProjection.visibleColumnFor(marker.columnId);
      mergeMarker(
        renderedMarkers,
        row.id,
        visibleColumnId,
        collapsedColumnKind(directKind, marker.columnId, visibleColumnId),
      );
    }
  }

  for (const [sourceRowId, visibleRowId] of visibleRowBySourceRow) {
    if (sourceRowId === visibleRowId) {
      continue;
    }
    for (const marker of sourceMarkersByRow.get(sourceRowId) ?? []) {
      const visibleColumnId = columnProjection.visibleColumnFor(marker.columnId);
      mergeMarker(
        renderedMarkers,
        visibleRowId,
        visibleColumnId,
        collapsedColumnKind(inheritedKind(marker.kind), marker.columnId, visibleColumnId),
      );
    }
  }

  const markersByRow = new Map<string, CommunigramProjectViewMarker[]>();
  const ownerMarkersByRow = new Map<string, CommunigramProjectViewMarker>();

  for (const [rowId, markersByColumn] of renderedMarkers) {
    const rowMarkers = [...markersByColumn.values()];
    markersByRow.set(rowId, rowMarkers);
    for (const marker of rowMarkers) {
      if (isOwnerMarker(marker)) {
        ownerMarkersByRow.set(marker.rowId, marker);
      }
    }
  }

  return new CommunigramMatrixProjection(
    rows,
    columnProjection.visibleColumns,
    view.relationships,
    markersByRow,
    ownerMarkersByRow,
    visibleRowBySourceRow,
    columnProjection.visibleColumnBySourceColumn,
  );
}

function appendRow(
  row: ProjectedMatrixRow,
  childrenByParent: ReadonlyMap<string, readonly ProjectedMatrixRow[]>,
  collapsedRowIds: ReadonlySet<string>,
  rows: ProjectedMatrixRow[],
  visibleRowBySourceRow: Map<string, string>,
  visited: Set<string>,
  depth: number,
): void {
  if (visited.has(row.id)) {
    return;
  }
  visited.add(row.id);

  const children = childrenByParent.get(row.id) ?? [];
  const expandable = children.length > 0;
  const collapsed = expandable && collapsedRowIds.has(row.id);
  rows.push({ ...row, depth, expandable, collapsed });
  visibleRowBySourceRow.set(row.id, row.id);

  if (collapsed) {
    assignDescendantsToVisibleRow(row.id, row.id, childrenByParent, visibleRowBySourceRow, visited);
    return;
  }

  for (const child of children) {
    appendRow(child, childrenByParent, collapsedRowIds, rows, visibleRowBySourceRow, visited, depth + 1);
  }
}

function assignDescendantsToVisibleRow(
  rowId: string,
  visibleRowId: string,
  childrenByParent: ReadonlyMap<string, readonly ProjectedMatrixRow[]>,
  visibleRowBySourceRow: Map<string, string>,
  visited: Set<string>,
): void {
  for (const child of childrenByParent.get(rowId) ?? []) {
    if (visited.has(child.id)) {
      continue;
    }
    visited.add(child.id);
    visibleRowBySourceRow.set(child.id, visibleRowId);
    assignDescendantsToVisibleRow(child.id, visibleRowId, childrenByParent, visibleRowBySourceRow, visited);
  }
}

function visibleColumns(
  sourceColumns: readonly CommunigramProjectViewColumn[],
  collapsedColumnIds: ReadonlySet<string>,
): ColumnProjection {
  const columnsById = new Map<string, CommunigramProjectViewColumn>();
  const sourceIndexById = new Map<string, number>();

  sourceColumns.forEach((column, sourceIndex) => {
    if (!columnsById.has(column.id)) {
      columnsById.set(column.id, column);
      sourceIndexById.set(column.id, sourceIndex);
    }
  });

  const childrenByParent = new Map<string, CommunigramProjectViewColumn[]>();
  const knownColumnIds = new Set(columnsById.keys());
  for (const column of columnsById.values()) {
    const parentId = column.parentId.trim() === "" || !knownColumnIds.has(column.parentId)
      ? ""
      : column.parentId;
    appendToMap(childrenByParent, parentId, column);
  }
  for (const children of childrenByParent.values()) {
    children.sort((left, right) => compareColumns(left, right, sourceIndexById));
  }

  const visible: ProjectedMatrixColumn[] = [];
  const visibleColumnBySourceColumn = new Map<string, string>();
  const visited = new Set<string>();

  for (const column of childrenByParent.get("") ?? []) {
    appendColumn(
      column,
      childrenByParent,
      collapsedColumnIds,
      visible,
      visibleColumnBySourceColumn,
      visited,
      0,
    );
  }

  for (const column of columnsById.values()) {
    if (!visited.has(column.id)) {
      appendColumn(
        column,
        childrenByParent,
        collapsedColumnIds,
        visible,
        visibleColumnBySourceColumn,
        visited,
        0,
      );
    }
  }

  return {
    visibleColumns: visible,
    visibleColumnBySourceColumn,
    visibleColumnFor(columnId: string) {
      return visibleColumnBySourceColumn.get(columnId) ?? columnId;
    },
  };
}

function appendColumn(
  column: CommunigramProjectViewColumn,
  childrenByParent: ReadonlyMap<string, readonly CommunigramProjectViewColumn[]>,
  collapsedColumnIds: ReadonlySet<string>,
  visible: ProjectedMatrixColumn[],
  visibleColumnBySourceColumn: Map<string, string>,
  visited: Set<string>,
  depth: number,
): void {
  if (visited.has(column.id)) {
    return;
  }
  visited.add(column.id);

  const children = childrenByParent.get(column.id) ?? [];
  const expandable = children.length > 0;
  const collapsed = expandable && collapsedColumnIds.has(column.id);
  visible.push({ ...column, depth, expandable, collapsed });
  visibleColumnBySourceColumn.set(column.id, column.id);

  if (collapsed) {
    assignDescendantsToVisibleColumn(
      column.id,
      column.id,
      childrenByParent,
      visibleColumnBySourceColumn,
      visited,
    );
    return;
  }

  for (const child of children) {
    appendColumn(child, childrenByParent, collapsedColumnIds, visible, visibleColumnBySourceColumn, visited, depth + 1);
  }
}

function assignDescendantsToVisibleColumn(
  columnId: string,
  visibleColumnId: string,
  childrenByParent: ReadonlyMap<string, readonly CommunigramProjectViewColumn[]>,
  visibleColumnBySourceColumn: Map<string, string>,
  visited: Set<string>,
): void {
  for (const child of childrenByParent.get(columnId) ?? []) {
    if (visited.has(child.id)) {
      continue;
    }
    visited.add(child.id);
    visibleColumnBySourceColumn.set(child.id, visibleColumnId);
    assignDescendantsToVisibleColumn(
      child.id,
      visibleColumnId,
      childrenByParent,
      visibleColumnBySourceColumn,
      visited,
    );
  }
}

function mergeMarker(
  markers: Map<string, Map<string, CommunigramProjectViewMarker>>,
  rowId: string,
  columnId: string,
  kind: CommunigramMarkerKind,
): void {
  const rowMarkers = getOrCreate(markers, rowId, () => new Map<string, CommunigramProjectViewMarker>());
  const existing = rowMarkers.get(columnId);
  if (!existing || markerRank(kind) > markerRank(existing.kind)) {
    rowMarkers.set(columnId, { rowId, columnId, kind });
  }
}

function inheritedKind(kind: CommunigramMarkerKind): CommunigramMarkerKind {
  return kind === "INFORMED" ? "INFORMED" : "PARTICIPANT";
}

function collapsedColumnKind(
  kind: CommunigramMarkerKind,
  sourceColumnId: string,
  visibleColumnId: string,
): CommunigramMarkerKind {
  if (sourceColumnId !== visibleColumnId && isOwnerMarkerKind(kind)) {
    return "RESPONSIBLE";
  }
  return kind;
}

function isOwnerMarker(marker: CommunigramProjectViewMarker): boolean {
  return isOwnerMarkerKind(marker.kind);
}

function isOwnerMarkerKind(kind: CommunigramMarkerKind): boolean {
  return kind === "RESPONSIBLE" || kind === "MILESTONE_OWNER" || kind === "WBS_OWNER";
}

function markerRank(kind: CommunigramMarkerKind): number {
  switch (kind) {
    case "RESPONSIBLE":
      return 4;
    case "MILESTONE_OWNER":
    case "WBS_OWNER":
      return 3;
    case "PARTICIPANT":
      return 2;
    case "INFORMED":
      return 1;
    default:
      return 0;
  }
}

function compareRows(left: ProjectedMatrixRow, right: ProjectedMatrixRow): number {
  return left.sequenceNumber - right.sequenceNumber || left.sourceIndex - right.sourceIndex;
}

function compareColumns(
  left: CommunigramProjectViewColumn,
  right: CommunigramProjectViewColumn,
  sourceIndexById: ReadonlyMap<string, number>,
): number {
  return (
    left.sequenceNumber - right.sequenceNumber ||
    (sourceIndexById.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
      (sourceIndexById.get(right.id) ?? Number.MAX_SAFE_INTEGER) ||
    left.label.localeCompare(right.label) ||
    left.id.localeCompare(right.id)
  );
}

function appendToMap<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  getOrCreate(map, key, () => []).push(value);
}

function getOrCreate<K, V>(map: Map<K, V>, key: K, makeValue: () => V): V {
  const existing = map.get(key);
  if (existing) {
    return existing;
  }
  const created = makeValue();
  map.set(key, created);
  return created;
}
