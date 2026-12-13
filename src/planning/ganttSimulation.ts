import type { CommunigramProjectView, CommunigramProjectViewLine } from "../domain/communigramProjectView";
import type { GanttModel, GanttRow } from "./ganttModel";

export interface GanttSimulationResult {
  model: GanttModel;
  requestedStarts: ReadonlyMap<string, number>;
  movedRowIds: ReadonlySet<string>;
  movedTaskIds: readonly string[];
  finishDelta: number;
}

export interface GanttSimulationUpdate {
  rowId: string;
  plannedStartDate: string;
  plannedFinishDate: string;
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const EPSILON = 0.001;

export function createGanttSimulation(reference: GanttModel): GanttSimulationResult {
  return simulateGanttStarts(reference, new Map());
}

export function moveGanttSimulationTask(
  reference: GanttModel,
  simulation: GanttSimulationResult,
  rowId: string,
  start: number,
): GanttSimulationResult {
  const row = reference.rows.find((candidate) => candidate.id === rowId);
  if (!row || row.type !== "task") {
    return simulation;
  }
  const requestedStarts = new Map(simulation.requestedStarts);
  const normalizedStart = Math.round(start);
  if (nearlyEqual(normalizedStart, row.start)) {
    requestedStarts.delete(rowId);
  } else {
    requestedStarts.set(rowId, normalizedStart);
  }
  return simulateGanttStarts(reference, requestedStarts);
}

export function ganttSimulationUpdates(
  view: CommunigramProjectView,
  reference: GanttModel,
  simulation: GanttSimulationResult,
): GanttSimulationUpdate[] {
  const origin = scheduleOrigin(view.lines, reference.rows);
  if (origin === undefined) {
    return [];
  }
  const simulatedRows = new Map(simulation.model.rows.map((row) => [row.id, row]));
  const lines = new Map(view.lines.map((line) => [line.id, line]));
  return simulation.movedTaskIds.flatMap((rowId) => {
    const row = simulatedRows.get(rowId);
    const line = lines.get(rowId);
    if (!row || !line || line.type !== "task") {
      return [];
    }
    return [{
      rowId,
      plannedStartDate: dateAtDay(origin, row.start),
      plannedFinishDate: dateAtDay(origin, row.finish),
    }];
  });
}

function simulateGanttStarts(
  reference: GanttModel,
  requestedStarts: ReadonlyMap<string, number>,
): GanttSimulationResult {
  const referenceById = new Map(reference.rows.map((row) => [row.id, row]));
  const simulatedById = new Map<string, GanttRow>();
  for (const row of reference.rows) {
    const requestedStart = row.type === "task" ? requestedStarts.get(row.id) : undefined;
    const start = requestedStart ?? row.start;
    simulatedById.set(row.id, {
      ...row,
      start,
      finish: start + row.duration,
    });
  }

  propagateFinishToStartDependencies(reference, referenceById, simulatedById);
  aggregateParentRanges(reference.rows, simulatedById);

  const rows = reference.rows.map((row) => simulatedById.get(row.id) ?? row);
  const movedRowIds = new Set(
    rows
      .filter((row) => {
        const original = referenceById.get(row.id);
        return Boolean(original && (!nearlyEqual(row.start, original.start) || !nearlyEqual(row.finish, original.finish)));
      })
      .map((row) => row.id),
  );
  const movedTaskIds = rows.filter((row) => row.type === "task" && movedRowIds.has(row.id)).map((row) => row.id);
  const model: GanttModel = {
    rows,
    dependencies: reference.dependencies,
    totalDuration: Math.max(1, ...rows.flatMap((row) => [row.finish, row.baselineFinish ?? row.finish])),
  };

  return {
    model,
    requestedStarts: new Map(requestedStarts),
    movedRowIds,
    movedTaskIds,
    finishDelta: projectFinish(model) - projectFinish(reference),
  };
}

function propagateFinishToStartDependencies(
  reference: GanttModel,
  referenceById: ReadonlyMap<string, GanttRow>,
  simulatedById: Map<string, GanttRow>,
): void {
  const passLimit = Math.max(1, reference.rows.length + reference.dependencies.length);
  for (let pass = 0; pass < passLimit; pass += 1) {
    let changed = false;
    for (const dependency of reference.dependencies) {
      const referencePredecessor = referenceById.get(dependency.predecessorId);
      const referenceSuccessor = referenceById.get(dependency.successorId);
      const predecessor = simulatedById.get(dependency.predecessorId);
      const successor = simulatedById.get(dependency.successorId);
      if (!referencePredecessor || !referenceSuccessor || !predecessor || !successor) {
        continue;
      }
      const originalLag = Math.max(0, referenceSuccessor.start - referencePredecessor.finish);
      const minimumStart = predecessor.finish + originalLag;
      if (successor.start + EPSILON >= minimumStart) {
        continue;
      }
      simulatedById.set(successor.id, {
        ...successor,
        start: minimumStart,
        finish: minimumStart + successor.duration,
      });
      changed = true;
    }
    if (!changed) {
      return;
    }
  }
}

function aggregateParentRanges(rows: readonly GanttRow[], simulatedById: Map<string, GanttRow>): void {
  const childrenByParent = new Map<string, GanttRow[]>();
  for (const row of rows) {
    const children = childrenByParent.get(row.parentId) ?? [];
    children.push(row);
    childrenByParent.set(row.parentId, children);
  }
  const visited = new Set<string>();
  const visit = (rowId: string): GanttRow | undefined => {
    if (visited.has(rowId)) {
      return simulatedById.get(rowId);
    }
    visited.add(rowId);
    const row = simulatedById.get(rowId);
    if (!row) {
      return undefined;
    }
    const children = (childrenByParent.get(rowId) ?? []).map((child) => visit(child.id)).filter(isGanttRow);
    if (!children.length) {
      return row;
    }
    const start = Math.min(...children.map((child) => child.start));
    const finish = Math.max(...children.map((child) => child.finish));
    const aggregate = { ...row, start, finish, duration: Math.max(0, finish - start) };
    simulatedById.set(rowId, aggregate);
    return aggregate;
  };
  for (const row of [...rows].reverse()) {
    visit(row.id);
  }
}

function scheduleOrigin(lines: readonly CommunigramProjectViewLine[], rows: readonly GanttRow[]): number | undefined {
  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const candidates = lines.flatMap((line) => {
    const row = rowsById.get(line.id);
    const start = parsedDate(line.startDate ?? line.plannedStartDate ?? line.earlyStartDate ?? line.remainingEarlyStartDate);
    return row && start ? [start.getTime() - row.start * DAY_IN_MS] : [];
  });
  return candidates.length ? Math.min(...candidates) : undefined;
}

function parsedDate(value: string | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

function dateAtDay(origin: number, day: number): string {
  return new Date(origin + day * DAY_IN_MS).toISOString().slice(0, 10);
}

function projectFinish(model: GanttModel): number {
  return model.rows.find((row) => row.type === "project")?.finish ?? model.totalDuration;
}

function nearlyEqual(left: number, right: number): boolean {
  return Math.abs(left - right) < EPSILON;
}

function isGanttRow(value: GanttRow | undefined): value is GanttRow {
  return Boolean(value);
}
