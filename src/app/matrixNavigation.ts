import type {
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewLine,
} from "../domain/communigramProjectView";

export type MatrixNavigationSide = "primary" | "secondary";
export type MatrixNavigationTargetType = "row" | "column";

export interface MatrixNavigationDocument {
  side: MatrixNavigationSide;
  view: CommunigramProjectView;
}

export interface MatrixNavigationResult {
  side: MatrixNavigationSide;
  type: MatrixNavigationTargetType;
  id: string;
  label: string;
  detail: string;
  score: number;
}

export function searchMatrixDocuments(
  documents: readonly MatrixNavigationDocument[],
  query: string,
  limit = 24,
): MatrixNavigationResult[] {
  const terms = normalizedTerms(query);
  if (!terms.length) return [];

  const results = documents.flatMap(({ side, view }) => [
    ...rowResults(view, side, terms),
    ...columnResults(view, side, terms),
  ]);
  return results
    .sort((left, right) => left.score - right.score || left.label.localeCompare(right.label))
    .slice(0, limit);
}

export function collapsibleRowIds(view: CommunigramProjectView): string[] {
  const parents = new Set(view.lines.map((line) => line.parentId).filter(Boolean));
  return [view.project.id, ...view.lines.filter((line) => line.type === "wbs").map((line) => line.id)]
    .filter((id, index, values) => parents.has(id) && values.indexOf(id) === index);
}

export function collapsibleColumnIds(view: CommunigramProjectView): string[] {
  const available = new Set(view.columns.map((column) => column.id));
  const parents = new Set(view.columns.map((column) => column.parentId).filter((id) => id && available.has(id)));
  return [...parents];
}

export function rowAncestorIds(view: CommunigramProjectView, rowId: string): string[] {
  const lines = new Map(view.lines.map((line) => [line.id, line]));
  const result: string[] = [];
  let parentId = lines.get(rowId)?.parentId;
  while (parentId) {
    result.push(parentId);
    if (parentId === view.project.id) break;
    parentId = lines.get(parentId)?.parentId;
  }
  return result;
}

export function columnAncestorIds(view: CommunigramProjectView, columnId: string): string[] {
  const columns = new Map(view.columns.map((column) => [column.id, column]));
  const result: string[] = [];
  let parentId = columns.get(columnId)?.parentId;
  while (parentId && columns.has(parentId)) {
    result.push(parentId);
    parentId = columns.get(parentId)?.parentId;
  }
  return result;
}

function rowResults(
  view: CommunigramProjectView,
  side: MatrixNavigationSide,
  terms: readonly string[],
): MatrixNavigationResult[] {
  const lines = new Map(view.lines.map((line) => [line.id, line]));
  const rows: Array<CommunigramProjectViewLine | undefined> = [undefined, ...view.lines];
  return rows.flatMap((line) => {
    const id = line?.id ?? view.project.id;
    const shortName = line?.shortName ?? view.project.shortName;
    const name = line?.name ?? view.project.name;
    const label = displayLabel(shortName, name, id);
    const rowType = line?.milestone
      ? "Decision gate"
      : line?.type === "wbs"
        ? "WBS / subproject"
        : line?.type === "task"
          ? "Task"
          : "Project";
    const path = line ? rowPath(view, lines, line) : view.project.name;
    const haystack = normalizedText([
      id,
      shortName,
      name,
      line?.deliverable,
      line?.requirement,
      line?.status,
      rowType,
      path,
    ]);
    const score = matchScore(terms, label, haystack);
    return score === undefined
      ? []
      : [{ side, type: "row" as const, id, label, detail: `${rowType} · ${path}`, score }];
  });
}

function columnResults(
  view: CommunigramProjectView,
  side: MatrixNavigationSide,
  terms: readonly string[],
): MatrixNavigationResult[] {
  const columns = new Map(view.columns.map((column) => [column.id, column]));
  return view.columns.flatMap((column) => {
    const path = columnPath(columns, column);
    const type = column.type === "role" ? "Role" : "Resource";
    const haystack = normalizedText([column.id, column.label, type, path]);
    const score = matchScore(terms, column.label, haystack);
    return score === undefined
      ? []
      : [{ side, type: "column" as const, id: column.id, label: column.label, detail: `${type} · ${path}`, score }];
  });
}

function rowPath(
  view: CommunigramProjectView,
  lines: ReadonlyMap<string, CommunigramProjectViewLine>,
  line: CommunigramProjectViewLine,
): string {
  const names: string[] = [];
  let parentId = line.parentId;
  while (parentId && parentId !== view.project.id) {
    const parent = lines.get(parentId);
    if (!parent) break;
    names.unshift(displayLabel(parent.shortName, parent.name, parent.id));
    parentId = parent.parentId;
  }
  names.unshift(view.project.shortName || view.project.name || view.project.id);
  return names.join(" / ");
}

function columnPath(
  columns: ReadonlyMap<string, CommunigramProjectViewColumn>,
  column: CommunigramProjectViewColumn,
): string {
  const names = [column.label];
  let parentId = column.parentId;
  while (parentId) {
    const parent = columns.get(parentId);
    if (!parent) break;
    names.unshift(parent.label);
    parentId = parent.parentId;
  }
  return names.join(" / ");
}

function displayLabel(shortName: string, name: string, fallback: string): string {
  const shortText = shortName.trim();
  const nameText = name.trim();
  if (!shortText) return nameText || fallback;
  return !nameText || shortText.toLocaleLowerCase() === nameText.toLocaleLowerCase()
    ? shortText
    : `${shortText} - ${nameText}`;
}

function normalizedTerms(value: string): string[] {
  return value
    .trim()
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function normalizedText(values: readonly unknown[]): string {
  return values.filter((value) => typeof value === "string" && value.trim()).join(" ").toLocaleLowerCase();
}

function matchScore(terms: readonly string[], label: string, haystack: string): number | undefined {
  if (!terms.every((term) => haystack.includes(term))) return undefined;
  const normalizedLabel = label.toLocaleLowerCase();
  const joined = terms.join(" ");
  if (normalizedLabel === joined) return 0;
  if (normalizedLabel.startsWith(joined)) return 1;
  if (normalizedLabel.includes(joined)) return 2;
  return 3;
}
