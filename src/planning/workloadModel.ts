import type {
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewMarker,
} from "../domain/communigramProjectView";
import type { GanttModel, GanttRow } from "./ganttModel";

export interface WorkloadContribution {
  rowId: string;
  label: string;
  allocation: number;
  plannedUnits: number;
  actualUnits: number;
}

export interface WorkloadBucket {
  day: number;
  load: number;
  contributors: readonly WorkloadContribution[];
}

export interface ResourceWorkloadModel {
  columnId: string;
  label: string;
  includedColumnIds: ReadonlySet<string>;
  capacity: number;
  totalDuration: number;
  buckets: readonly WorkloadBucket[];
  peakLoad: number;
  overloadedDays: number;
  plannedUnits: number;
  actualUnits: number;
  origin?: string;
  dataDateDay?: number;
}

const HOURS_PER_DAY = 8;

export function buildResourceWorkloadModel(
  view: CommunigramProjectView,
  gantt: GanttModel,
  columnId: string,
): ResourceWorkloadModel {
  const columns = view.availableColumns ?? view.columns;
  const selectedColumn = columns.find((column) => column.id === columnId && column.type === "resource");
  const includedColumnIds = resourceBranchIds(columns, columnId);
  const capacity = resourceBranchCapacity(columns, includedColumnIds);
  const rowById = new Map(gantt.rows.map((row) => [row.id, row]));
  const markers = view.markers.filter(
    (marker) =>
      includedColumnIds.has(marker.columnId) &&
      marker.kind !== "INFORMED" &&
      rowById.get(marker.rowId)?.type === "task",
  );
  const buckets = Array.from({ length: Math.max(1, Math.ceil(gantt.totalDuration)) }, (_, day) => ({
    day,
    load: 0,
    contributors: [] as WorkloadContribution[],
  }));

  let plannedUnits = 0;
  let actualUnits = 0;
  for (const marker of markers) {
    const row = rowById.get(marker.rowId);
    if (!row || row.milestone || row.duration <= 0) {
      continue;
    }
    const allocation = markerAllocation(marker, row);
    plannedUnits += finiteNonNegative(marker.plannedUnits);
    actualUnits += finiteNonNegative(marker.actualUnits);
    if (allocation <= 0) {
      continue;
    }
    const firstDay = Math.max(0, Math.floor(row.start));
    const lastDay = Math.min(buckets.length, Math.max(firstDay + 1, Math.ceil(row.finish)));
    const contribution: WorkloadContribution = {
      rowId: row.id,
      label: row.shortName || row.name || row.id,
      allocation,
      plannedUnits: finiteNonNegative(marker.plannedUnits),
      actualUnits: finiteNonNegative(marker.actualUnits),
    };
    for (let day = firstDay; day < lastDay; day += 1) {
      const bucket = buckets[day];
      bucket.load += allocation;
      bucket.contributors.push(contribution);
    }
  }

  const peakLoad = Math.max(0, ...buckets.map((bucket) => bucket.load));
  return {
    columnId,
    label: selectedColumn?.label ?? columnId,
    includedColumnIds,
    capacity,
    totalDuration: Math.max(1, gantt.totalDuration),
    buckets,
    peakLoad,
    overloadedDays: buckets.filter((bucket) => bucket.load > capacity + 0.001).length,
    plannedUnits,
    actualUnits,
    origin: gantt.origin,
    dataDateDay: gantt.dataDateDay,
  };
}

export function workloadResourceColumns(view: CommunigramProjectView): CommunigramProjectViewColumn[] {
  return (view.availableColumns ?? view.columns)
    .filter((column) => column.type === "resource")
    .sort((left, right) => left.sequenceNumber - right.sequenceNumber || left.label.localeCompare(right.label));
}

function resourceBranchIds(columns: readonly CommunigramProjectViewColumn[], columnId: string): Set<string> {
  const resources = columns.filter((column) => column.type === "resource");
  const childrenByParent = new Map<string, CommunigramProjectViewColumn[]>();
  for (const column of resources) {
    const children = childrenByParent.get(column.parentId) ?? [];
    children.push(column);
    childrenByParent.set(column.parentId, children);
  }
  const result = new Set<string>();
  const pending = [columnId];
  while (pending.length) {
    const id = pending.pop()!;
    if (result.has(id)) {
      continue;
    }
    result.add(id);
    for (const child of childrenByParent.get(id) ?? []) {
      pending.push(child.id);
    }
  }
  return result;
}

function resourceBranchCapacity(
  columns: readonly CommunigramProjectViewColumn[],
  includedColumnIds: ReadonlySet<string>,
): number {
  const childParents = new Set(
    columns
      .filter((column) => column.type === "resource" && includedColumnIds.has(column.id) && includedColumnIds.has(column.parentId))
      .map((column) => column.parentId),
  );
  const leaves = [...includedColumnIds].filter((id) => !childParents.has(id));
  return Math.max(1, leaves.length) * 100;
}

function markerAllocation(marker: CommunigramProjectViewMarker, row: GanttRow): number {
  const rate = finiteNonNegative(marker.plannedUnitsPerTime);
  if (rate > 0) {
    return rate * 100;
  }
  const units = finiteNonNegative(marker.plannedUnits);
  return row.duration > 0 ? (units / (row.duration * HOURS_PER_DAY)) * 100 : 0;
}

function finiteNonNegative(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
}
