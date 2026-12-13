import type {
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewLine,
} from "../domain/communigramProjectView";

export type MatrixRowScope = "all" | "my-work" | "critical" | "gates" | "attention";

export interface MatrixViewOptions {
  rowScope: MatrixRowScope;
  hiddenColumnIds: ReadonlySet<string>;
}

export interface StoredMatrixViewPreferences {
  rowScope: MatrixRowScope;
  hiddenColumnIds: string[];
  collapsedRowIds: string[];
  collapsedColumnIds: string[];
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const rowScopes = new Set<MatrixRowScope>(["all", "my-work", "critical", "gates", "attention"]);

export function matrixView(
  source: CommunigramProjectView,
  options: MatrixViewOptions,
): CommunigramProjectView {
  const visibleRowIds = scopedRowIds(source, options.rowScope);
  const visibleColumnIds = unhiddenColumnIds(source.columns, options.hiddenColumnIds);
  return {
    ...source,
    lines: source.lines.filter((line) => visibleRowIds.has(line.id)),
    columns: source.columns.filter((column) => visibleColumnIds.has(column.id)),
    markers: source.markers.filter((marker) =>
      (marker.rowId === source.project.id || visibleRowIds.has(marker.rowId)) && visibleColumnIds.has(marker.columnId)
    ),
    relationships: source.relationships.filter((relationship) =>
      visibleRowIds.has(relationship.predecessorId) && visibleRowIds.has(relationship.successorId)
    ),
  };
}

export function scopedRowIds(view: CommunigramProjectView, scope: MatrixRowScope): Set<string> {
  if (scope === "all") return new Set(view.lines.map((line) => line.id));

  const ownColumnIds = scope === "my-work" ? columnFamilyIds(view, view.currentUserColumnId) : new Set<string>();
  const directlyMatching = view.lines.filter((line) => rowMatchesScope(view, line, scope, ownColumnIds));
  const lines = new Map(view.lines.map((line) => [line.id, line]));
  const result = new Set(directlyMatching.map((line) => line.id));
  directlyMatching.forEach((line) => {
    let parentId = line.parentId;
    while (parentId && parentId !== view.project.id) {
      result.add(parentId);
      parentId = lines.get(parentId)?.parentId ?? "";
    }
  });
  return result;
}

export function unhiddenColumnIds(
  columns: readonly CommunigramProjectViewColumn[],
  hiddenColumnIds: ReadonlySet<string>,
): Set<string> {
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  return new Set(columns.filter((column) => !columnOrAncestorHidden(column, columnsById, hiddenColumnIds)).map((column) => column.id));
}

export function columnAncestorChain(
  columns: readonly CommunigramProjectViewColumn[],
  columnId: string,
): string[] {
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  const result: string[] = [];
  let parentId = columnsById.get(columnId)?.parentId;
  while (parentId && columnsById.has(parentId)) {
    result.push(parentId);
    parentId = columnsById.get(parentId)?.parentId;
  }
  return result;
}

export function onlyColumnFamilyIds(view: CommunigramProjectView, columnId: string | undefined): Set<string> {
  if (!columnId) return new Set(view.columns.map((column) => column.id));
  const family = columnFamilyIds(view, columnId);
  columnAncestorChain(view.columns, columnId).forEach((id) => family.add(id));
  return family;
}

export function columnDepth(columns: readonly CommunigramProjectViewColumn[], columnId: string): number {
  return columnAncestorChain(columns, columnId).length;
}

export function readMatrixViewPreferences(
  storage: StorageLike,
  projectId: string,
): StoredMatrixViewPreferences {
  const fallback = defaultMatrixViewPreferences();
  try {
    const raw = storage.getItem(storageKey(projectId));
    if (!raw) return fallback;
    const value = JSON.parse(raw) as Partial<StoredMatrixViewPreferences>;
    return {
      rowScope: rowScopes.has(value.rowScope as MatrixRowScope) ? value.rowScope as MatrixRowScope : "all",
      hiddenColumnIds: stringArray(value.hiddenColumnIds),
      collapsedRowIds: stringArray(value.collapsedRowIds),
      collapsedColumnIds: stringArray(value.collapsedColumnIds),
    };
  } catch {
    return fallback;
  }
}

export function writeMatrixViewPreferences(
  storage: StorageLike,
  projectId: string,
  preferences: StoredMatrixViewPreferences,
): void {
  try {
    storage.setItem(storageKey(projectId), JSON.stringify(preferences));
  } catch {
    // The matrix remains usable when storage is unavailable or full.
  }
}

function rowMatchesScope(
  view: CommunigramProjectView,
  line: CommunigramProjectViewLine,
  scope: MatrixRowScope,
  ownColumnIds: ReadonlySet<string>,
): boolean {
  switch (scope) {
    case "my-work":
      return ownColumnIds.has(line.initiatorColumnId ?? "") || view.markers.some((marker) =>
        marker.rowId === line.id && ownColumnIds.has(marker.columnId)
      );
    case "critical":
      return line.critical;
    case "gates":
      return line.milestone;
    case "attention":
      return needsAttention(line);
    default:
      return true;
  }
}

function needsAttention(line: CommunigramProjectViewLine): boolean {
  const signal = `${line.trafficLight} ${line.status}`.trim().toLocaleLowerCase();
  return ["yellow", "amber", "orange", "red", "attention", "blocked", "late", "delay", "at risk", "problem"]
    .some((value) => signal.includes(value));
}

function columnFamilyIds(view: CommunigramProjectView, columnId: string | undefined): Set<string> {
  if (!columnId) return new Set();
  const result = new Set([columnId]);
  let changed = true;
  while (changed) {
    changed = false;
    view.columns.forEach((column) => {
      if (result.has(column.parentId) && !result.has(column.id)) {
        result.add(column.id);
        changed = true;
      }
    });
  }
  return result;
}

function columnOrAncestorHidden(
  column: CommunigramProjectViewColumn,
  columnsById: ReadonlyMap<string, CommunigramProjectViewColumn>,
  hiddenColumnIds: ReadonlySet<string>,
): boolean {
  if (hiddenColumnIds.has(column.id)) return true;
  let parentId = column.parentId;
  while (parentId && columnsById.has(parentId)) {
    if (hiddenColumnIds.has(parentId)) return true;
    parentId = columnsById.get(parentId)?.parentId ?? "";
  }
  return false;
}

function defaultMatrixViewPreferences(): StoredMatrixViewPreferences {
  return { rowScope: "all", hiddenColumnIds: [], collapsedRowIds: [], collapsedColumnIds: [] };
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function storageKey(projectId: string): string {
  return `communigram.matrix-view.${projectId}`;
}
