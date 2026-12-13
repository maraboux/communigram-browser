import type { CommunigramProjectView, CommunigramProjectViewLine } from "../domain/communigramProjectView";
import type { CommunigramMatrixProjection, ProjectedMatrixRow } from "../matrix/projectMatrixProjection";

export interface GanttRow {
  id: string;
  parentId: string;
  shortName: string;
  name: string;
  type: "project" | "wbs" | "task";
  depth: number;
  collapsed: boolean;
  milestone: boolean;
  critical: boolean;
  start: number;
  finish: number;
  duration: number;
  progress?: number;
  baselineStart?: number;
  baselineFinish?: number;
  baselineDuration?: number;
}

export interface GanttDependency {
  id: string;
  predecessorId: string;
  successorId: string;
}

export interface GanttModel {
  rows: readonly GanttRow[];
  dependencies: readonly GanttDependency[];
  totalDuration: number;
  origin?: string;
  dataDateDay?: number;
}

interface SourcePlanningRow {
  id: string;
  parentId: string;
  shortName: string;
  name: string;
  type: "project" | "wbs" | "task";
  milestone: boolean;
  critical: boolean;
  duration: number;
  serverRange?: ServerScheduleRange;
  baselineRange?: ServerScheduleRange;
  progress?: number;
  sequenceNumber: number;
  sourceIndex: number;
}

interface ScheduledRange {
  start: number;
  finish: number;
}

interface ServerScheduleRange {
  start: Date;
  finish: Date;
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function buildGanttModel(
  view: CommunigramProjectView,
  matrix: CommunigramMatrixProjection,
): GanttModel {
  const source = sourceRows(view);
  const childrenByParent = sourceChildren(source, view.project.id);
  const scheduleOrigin = earliestRangeStart([...source.values()].map((row) => row.serverRange));
  const scheduled = scheduleRows(source, childrenByParent, view.relationships, view.project.id, scheduleOrigin);
  const baselines = baselineRows(source, childrenByParent, view.project.id, scheduleOrigin);
  const visibleRowIds = new Set(matrix.rows.map((row) => row.id));

  const rows = matrix.rows.map((row) => ganttRow(row, source.get(row.id), scheduled.get(row.id), baselines.get(row.id)));
  const dependencies = view.relationships
    .map((relationship) => ({
      id: relationship.id,
      predecessorId: matrix.visibleRowFor(relationship.predecessorId),
      successorId: matrix.visibleRowFor(relationship.successorId),
    }))
    .filter(
      (dependency, index, all) =>
        dependency.predecessorId !== dependency.successorId &&
        visibleRowIds.has(dependency.predecessorId) &&
        visibleRowIds.has(dependency.successorId) &&
        all.findIndex((candidate) => dependencyKey(candidate) === dependencyKey(dependency)) === index,
    );

  const origin = scheduleOrigin?.toISOString();
  const dataDate = parsedDate(view.project.dataDate);
  return {
    rows,
    dependencies,
    totalDuration: Math.max(1, ...rows.flatMap((row) => [row.finish, row.baselineFinish ?? row.finish])),
    origin,
    dataDateDay: origin && dataDate ? daysBetween(scheduleOrigin!, dataDate) : undefined,
  };
}

function sourceRows(view: CommunigramProjectView): Map<string, SourcePlanningRow> {
  const rows = new Map<string, SourcePlanningRow>();
  rows.set(view.project.id, {
    id: view.project.id,
    parentId: "",
    shortName: view.project.shortName,
    name: view.project.name,
    type: "project",
    milestone: false,
    critical: false,
    duration: 0,
    sequenceNumber: 0,
    sourceIndex: -1,
  });

  view.lines.forEach((line, sourceIndex) => {
    rows.set(line.id, sourceRowFromLine(line, sourceIndex));
  });
  return rows;
}

function sourceRowFromLine(line: CommunigramProjectViewLine, sourceIndex: number): SourcePlanningRow {
  return {
    id: line.id,
    parentId: line.parentId,
    shortName: line.shortName,
    name: line.name,
    type: line.type,
    milestone: line.milestone,
    critical: line.critical,
    duration: normalizedDuration(line),
    serverRange: serverScheduleRange(line),
    baselineRange: baselineScheduleRange(line),
    progress: lineProgress(line),
    sequenceNumber: line.sequenceNumber,
    sourceIndex,
  };
}

function sourceChildren(
  rows: ReadonlyMap<string, SourcePlanningRow>,
  projectId: string,
): Map<string, SourcePlanningRow[]> {
  const childrenByParent = new Map<string, SourcePlanningRow[]>();
  const knownIds = new Set(rows.keys());
  for (const row of rows.values()) {
    if (row.id === projectId) {
      continue;
    }
    const parentId = row.parentId.trim() && knownIds.has(row.parentId) ? row.parentId : projectId;
    const children = childrenByParent.get(parentId) ?? [];
    children.push(row);
    childrenByParent.set(parentId, children);
  }
  for (const children of childrenByParent.values()) {
    children.sort(compareSourceRows);
  }
  return childrenByParent;
}

function scheduleRows(
  rows: ReadonlyMap<string, SourcePlanningRow>,
  childrenByParent: ReadonlyMap<string, readonly SourcePlanningRow[]>,
  relationships: CommunigramProjectView["relationships"],
  projectId: string,
  scheduleOrigin?: Date,
): Map<string, ScheduledRange> {
  const leafOrder: SourcePlanningRow[] = [];
  appendLeafRows(projectId, rows, childrenByParent, leafOrder, new Set());

  const leafSchedule = new Map<string, ScheduledRange>();
  if (leafOrder.some((leaf) => leaf.serverRange)) {
    scheduleRowsFromServerRanges(leafOrder, leafSchedule, scheduleOrigin);
    const scheduled = new Map<string, ScheduledRange>(leafSchedule);
    scheduleParentSpans(projectId, rows, childrenByParent, scheduled);
    return scheduled;
  }

  let cursor = 0;
  for (const leaf of leafOrder) {
    const start = cursor;
    const finish = start + leaf.duration;
    leafSchedule.set(leaf.id, { start, finish });
    cursor = finish;
  }

  relaxFinishToStartDependencies(leafOrder, leafSchedule, relationships);

  const scheduled = new Map<string, ScheduledRange>(leafSchedule);
  scheduleParentSpans(projectId, rows, childrenByParent, scheduled);
  return scheduled;
}

function scheduleRowsFromServerRanges(
  leafOrder: readonly SourcePlanningRow[],
  leafSchedule: Map<string, ScheduledRange>,
  scheduleOrigin?: Date,
): void {
  const datedLeaves = leafOrder.filter((leaf) => leaf.serverRange);
  const baseStart = scheduleOrigin ?? new Date(Math.min(...datedLeaves.map((leaf) => leaf.serverRange!.start.getTime())));
  let cursor = 0;

  for (const leaf of leafOrder) {
    const serverRange = leaf.serverRange;
    if (serverRange) {
      const start = daysBetween(baseStart, serverRange.start);
      const finish = Math.max(start, daysBetween(baseStart, serverRange.finish));
      leafSchedule.set(leaf.id, { start, finish });
      cursor = Math.max(cursor, finish);
      continue;
    }

    const start = cursor;
    const finish = start + leaf.duration;
    leafSchedule.set(leaf.id, { start, finish });
    cursor = finish;
  }
}

function baselineRows(
  rows: ReadonlyMap<string, SourcePlanningRow>,
  childrenByParent: ReadonlyMap<string, readonly SourcePlanningRow[]>,
  projectId: string,
  scheduleOrigin?: Date,
): Map<string, ScheduledRange> {
  const ranges = [...rows.values()].map((row) => row.baselineRange).filter((range): range is ServerScheduleRange => Boolean(range));
  if (!ranges.length) {
    return new Map();
  }
  const origin = scheduleOrigin ?? earliestRangeStart(ranges)!;
  const scheduled = new Map<string, ScheduledRange>();
  for (const row of rows.values()) {
    if (row.baselineRange) {
      const start = daysBetween(origin, row.baselineRange.start);
      const finish = Math.max(start, daysBetween(origin, row.baselineRange.finish));
      scheduled.set(row.id, { start, finish });
    }
  }
  scheduleBaselineParentSpans(projectId, childrenByParent, scheduled);
  return scheduled;
}

function scheduleBaselineParentSpans(
  rowId: string,
  childrenByParent: ReadonlyMap<string, readonly SourcePlanningRow[]>,
  scheduled: Map<string, ScheduledRange>,
): ScheduledRange | undefined {
  const childRanges = (childrenByParent.get(rowId) ?? [])
    .map((child) => scheduleBaselineParentSpans(child.id, childrenByParent, scheduled))
    .filter((range): range is ScheduledRange => Boolean(range));
  if (childRanges.length) {
    const range = {
      start: Math.min(...childRanges.map((child) => child.start)),
      finish: Math.max(...childRanges.map((child) => child.finish)),
    };
    scheduled.set(rowId, range);
    return range;
  }
  return scheduled.get(rowId);
}

function appendLeafRows(
  rowId: string,
  rows: ReadonlyMap<string, SourcePlanningRow>,
  childrenByParent: ReadonlyMap<string, readonly SourcePlanningRow[]>,
  leafOrder: SourcePlanningRow[],
  visited: Set<string>,
): void {
  if (visited.has(rowId)) {
    return;
  }
  visited.add(rowId);

  const row = rows.get(rowId);
  const children = childrenByParent.get(rowId) ?? [];
  if (!row) {
    return;
  }
  if (children.length === 0) {
    leafOrder.push(row);
    return;
  }
  for (const child of children) {
    appendLeafRows(child.id, rows, childrenByParent, leafOrder, visited);
  }
}

function relaxFinishToStartDependencies(
  leafOrder: readonly SourcePlanningRow[],
  leafSchedule: Map<string, ScheduledRange>,
  relationships: CommunigramProjectView["relationships"],
): void {
  const leafIndexById = new Map(leafOrder.map((row, index) => [row.id, index]));
  const passLimit = Math.max(1, leafOrder.length + relationships.length);

  for (let pass = 0; pass < passLimit; pass += 1) {
    let changed = false;
    for (const relationship of relationships) {
      const predecessor = leafSchedule.get(relationship.predecessorId);
      const successor = leafSchedule.get(relationship.successorId);
      const successorIndex = leafIndexById.get(relationship.successorId);
      if (!predecessor || !successor || successorIndex === undefined || successor.start >= predecessor.finish) {
        continue;
      }
      shiftLeavesFrom(leafOrder, leafSchedule, successorIndex, predecessor.finish - successor.start);
      changed = true;
    }
    if (!changed) {
      return;
    }
  }
}

function shiftLeavesFrom(
  leafOrder: readonly SourcePlanningRow[],
  leafSchedule: Map<string, ScheduledRange>,
  startIndex: number,
  offset: number,
): void {
  for (let index = startIndex; index < leafOrder.length; index += 1) {
    const leaf = leafOrder[index];
    const range = leafSchedule.get(leaf.id);
    if (range) {
      leafSchedule.set(leaf.id, {
        start: range.start + offset,
        finish: range.finish + offset,
      });
    }
  }
}

function scheduleParentSpans(
  rowId: string,
  rows: ReadonlyMap<string, SourcePlanningRow>,
  childrenByParent: ReadonlyMap<string, readonly SourcePlanningRow[]>,
  scheduled: Map<string, ScheduledRange>,
): ScheduledRange {
  const row = rows.get(rowId);
  const children = childrenByParent.get(rowId) ?? [];

  if (!row) {
    return { start: 0, finish: 0 };
  }
  if (children.length === 0) {
    const existing = scheduled.get(rowId) ?? { start: 0, finish: row.duration };
    scheduled.set(rowId, existing);
    return existing;
  }

  const childRanges = children.map((child) => scheduleParentSpans(child.id, rows, childrenByParent, scheduled));
  const start = Math.min(...childRanges.map((range) => range.start));
  const finish = Math.max(...childRanges.map((range) => range.finish));
  const range = {
    start: Number.isFinite(start) ? start : 0,
    finish: Number.isFinite(finish) ? finish : 0,
  };
  scheduled.set(rowId, range);
  return range;
}

function ganttRow(
  row: ProjectedMatrixRow,
  source: SourcePlanningRow | undefined,
  schedule: ScheduledRange | undefined,
  baseline: ScheduledRange | undefined,
): GanttRow {
  const start = schedule?.start ?? 0;
  const finish = schedule?.finish ?? start + (source?.duration ?? 0);
  return {
    id: row.id,
    parentId: row.parentId,
    shortName: row.shortName,
    name: row.name,
    type: row.type,
    depth: row.depth,
    collapsed: row.collapsed,
    milestone: row.milestone,
    critical: source?.critical ?? false,
    start,
    finish,
    duration: Math.max(0, finish - start),
    progress: source?.progress,
    baselineStart: baseline?.start,
    baselineFinish: baseline?.finish,
    baselineDuration: baseline ? Math.max(0, baseline.finish - baseline.start) : undefined,
  };
}

function lineProgress(line: CommunigramProjectViewLine): number | undefined {
  if (line.milestone) {
    return undefined;
  }
  if (line.actualFinishDate || /^(completed|finished|done)$/i.test(line.status ?? "")) {
    return 1;
  }
  const remaining = line.remainingDuration;
  const complete = line.atCompleteDuration ?? line.duration;
  if (typeof remaining === "number" && Number.isFinite(remaining) && complete > 0) {
    return Math.max(0, Math.min(1, 1 - remaining / complete));
  }
  return undefined;
}

function normalizedDuration(line: CommunigramProjectViewLine): number {
  if (line.milestone) {
    return 0;
  }
  return Number.isFinite(line.duration) && line.duration > 0 ? line.duration : 1;
}

function serverScheduleRange(line: CommunigramProjectViewLine): ServerScheduleRange | undefined {
  const start = parsedDate(line.startDate ?? line.plannedStartDate ?? line.earlyStartDate ?? line.remainingEarlyStartDate);
  const finish = parsedDate(line.finishDate ?? line.plannedFinishDate ?? line.earlyFinishDate ?? line.remainingEarlyFinishDate);
  if (!start || !finish) {
    return undefined;
  }
  return { start, finish };
}

function baselineScheduleRange(line: CommunigramProjectViewLine): ServerScheduleRange | undefined {
  const start = parsedDate(line.baselineStartDate);
  const finish = parsedDate(line.baselineFinishDate);
  return start && finish ? { start, finish } : undefined;
}

function earliestRangeStart(ranges: readonly (ServerScheduleRange | undefined)[]): Date | undefined {
  const starts = ranges.filter((range): range is ServerScheduleRange => Boolean(range)).map((range) => range.start.getTime());
  return starts.length ? new Date(Math.min(...starts)) : undefined;
}

function parsedDate(value: string | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

function daysBetween(start: Date, finish: Date): number {
  return (finish.getTime() - start.getTime()) / DAY_IN_MS;
}

function compareSourceRows(left: SourcePlanningRow, right: SourcePlanningRow): number {
  return left.sequenceNumber - right.sequenceNumber || left.sourceIndex - right.sourceIndex;
}

function dependencyKey(dependency: GanttDependency): string {
  return `${dependency.predecessorId}->${dependency.successorId}`;
}
