import type {
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewMarker,
} from "../domain/communigramProjectView";
import type { GanttModel, GanttRow } from "./ganttModel";

export interface ResourceAssignmentBar {
  rowId: string;
  label: string;
  kind: string;
  owner: boolean;
  critical: boolean;
  milestone: boolean;
  start: number;
  finish: number;
  duration: number;
  allocation: number;
  track: number;
}

export interface ResourceLane {
  columnId: string;
  label: string;
  parentId: string;
  assignments: readonly ResourceAssignmentBar[];
  peakLoad: number;
  capacity: number;
  tracks: number;
}

export interface ResourceViewModel {
  lanes: readonly ResourceLane[];
  totalDuration: number;
  origin?: string;
  dataDateDay?: number;
}

const HOURS_PER_DAY = 8;

export function buildResourceViewModel(view: CommunigramProjectView, gantt: GanttModel): ResourceViewModel {
  const columns = (view.availableColumns ?? view.columns).filter((column) => column.type === "resource");
  const rowById = new Map(gantt.rows.map((row) => [row.id, row]));
  const lanes = columns
    .map((column) => resourceLane(view, column, rowById))
    .filter((lane) => lane.assignments.length > 0)
    .sort((left, right) => left.label.localeCompare(right.label));
  return {
    lanes,
    totalDuration: Math.max(1, gantt.totalDuration),
    origin: gantt.origin,
    dataDateDay: gantt.dataDateDay,
  };
}

function resourceLane(
  view: CommunigramProjectView,
  column: CommunigramProjectViewColumn,
  rowById: ReadonlyMap<string, GanttRow>,
): ResourceLane {
  const assignments: ResourceAssignmentBar[] = [];
  for (const marker of view.markers) {
    if (marker.columnId !== column.id || marker.kind === "INFORMED") {
      continue;
    }
    const row = rowById.get(marker.rowId);
    if (!row || row.type !== "task") {
      continue;
    }
    assignments.push({
      rowId: row.id,
      label: row.shortName || row.name || row.id,
      kind: marker.kind,
      owner: marker.kind === "RESPONSIBLE" || marker.kind === "MILESTONE_OWNER",
      critical: row.critical,
      milestone: row.milestone,
      start: row.start,
      finish: row.finish,
      duration: row.duration,
      allocation: markerAllocation(marker, row) || 100,
      track: 0,
    });
  }
  assignments.sort((left, right) => left.start - right.start || left.finish - right.finish);
  const tracks = packTracks(assignments);
  const peakLoad = assignments.reduce((peak, assignment) => {
    if (assignment.milestone || assignment.duration <= 0) {
      return peak;
    }
    const overlapping = assignments
      .filter(
        (candidate) =>
          !candidate.milestone &&
          candidate.duration > 0 &&
          candidate.start < assignment.finish &&
          candidate.finish > assignment.start,
      )
      .reduce((sum, candidate) => sum + candidate.allocation, 0);
    return Math.max(peak, overlapping);
  }, 0);
  return {
    columnId: column.id,
    label: column.label,
    parentId: column.parentId,
    assignments,
    peakLoad,
    capacity: 100,
    tracks,
  };
}

function packTracks(assignments: ResourceAssignmentBar[]): number {
  const ends: number[] = [];
  for (const assignment of assignments) {
    let track = ends.findIndex((end) => end <= assignment.start + 0.001);
    if (track < 0) {
      track = ends.length;
      ends.push(assignment.finish);
    } else {
      ends[track] = assignment.finish;
    }
    assignment.track = track;
  }
  return Math.max(1, ends.length);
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
