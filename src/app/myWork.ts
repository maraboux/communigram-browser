import type {
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewLine,
  CommunigramProjectViewMarker,
  CommunigramProjectViewRelationship,
} from "../domain/communigramProjectView";
import { normalizedTaskExecutionStatus } from "./taskExecution";

export const MY_WORK_PROJECT_ID = "my-work";

export type MyWorkInvolvement = "owner" | "participant" | "informed" | "before" | "after" | "related";
export type PersonalWorkState = "planned" | "active" | "stuck" | "done";

export function isMyWorkProjectId(id: string | undefined): boolean {
  return (id ?? "").trim() === MY_WORK_PROJECT_ID;
}

export function numericProjectId(value: string | undefined): string {
  const id = (value ?? "").trim();
  return /^project:\d+$/.test(id) ? id.slice("project:".length) : id;
}

export function projectIdForRow(view: CommunigramProjectView, rowId: string | undefined): string {
  if (!rowId) return "";
  if (!isMyWorkProjectId(view.project.id)) {
    return numericProjectId(view.project.id);
  }
  const lines = new Map(view.lines.map((line) => [line.id, line]));
  let current = lines.get(rowId);
  while (current) {
    if (current.projectId) return numericProjectId(current.projectId);
    if (current.type === "project") return numericProjectId(current.id);
    current = lines.get(current.parentId);
  }
  return "";
}

export function myWorkProjectIds(view: CommunigramProjectView): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const line of view.lines) {
    const id = projectIdForRow(view, line.id);
    if (!id || isMyWorkProjectId(id) || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

export function combineMyWorkViews(
  views: readonly CommunigramProjectView[],
  currentUserColumnId?: string,
): CommunigramProjectView {
  const lines: CommunigramProjectViewLine[] = [];
  const markers: CommunigramProjectViewMarker[] = [];
  const relationships: CommunigramProjectViewRelationship[] = [];
  const columns = new Map<string, CommunigramProjectViewColumn>();
  const availableColumns = new Map<string, CommunigramProjectViewColumn>();
  const userColumnId = currentUserColumnId ?? views.find((view) => view.currentUserColumnId)?.currentUserColumnId;

  views.forEach((view, index) => {
    const numericId = numericProjectId(view.project.id);
    lines.push(projectLine(view, numericId, index));
    for (const line of view.lines) {
      lines.push({
        ...line,
        projectId: numericId,
        involvement: involvementForLine(view, line.id, userColumnId),
      });
    }
    view.markers.forEach((marker) => markers.push(marker));
    view.relationships.forEach((relationship) => relationships.push(relationship));
    view.columns.forEach((column) => columns.set(column.id, column));
    (view.availableColumns ?? view.columns).forEach((column) => availableColumns.set(column.id, column));
  });

  const combined: CommunigramProjectView = {
    project: {
      id: MY_WORK_PROJECT_ID,
      shortName: "MY",
      name: "My work",
      status: "ACTIVE",
      trafficLight: "",
      deliverable: "Your deliverables, plus what you receive and what you hand off.",
      requirement: "",
    },
    currentUserColumnId: userColumnId,
    lines,
    columns: [...columns.values()],
    availableColumns: [...availableColumns.values()],
    markers,
    relationships,
    relationshipCount: relationships.length,
    capabilities: {
      source: "my-communigram",
      superUser: false,
      schedule: false,
      manageRelationships: true,
      manageBaselines: false,
      lines: {
        [MY_WORK_PROJECT_ID]: {
          editFields: [],
          editOwner: false,
          editParticipants: false,
          createWbs: false,
          createTask: false,
          createMilestone: false,
          delete: false,
          move: false,
          copy: false,
          convertToWbs: false,
          manageRelationships: true,
        },
      },
    },
  };
  return personalCommunigram(combined);
}

export function personalCommunigram(view: CommunigramProjectView): CommunigramProjectView {
  const userColumnId = view.currentUserColumnId;
  if (!userColumnId || !isMyWorkProjectId(view.project.id)) {
    return view;
  }

  const allowedProjects = participatingActiveProjectIds(view, userColumnId);
  const dataDate = view.project.dataDate;
  const linesById = new Map(view.lines.map((line) => [line.id, line]));
  const mine = new Set<string>();
  for (const line of view.lines) {
    if (line.type !== "task") continue;
    if (!allowedProjects.has(projectKey(view, line))) continue;
    if (!isCorePersonalTask(view, line, userColumnId)) continue;
    if (personalWorkState(line, dataDate) === "done") continue;
    mine.add(line.id);
  }

  const before = new Set<string>();
  const after = new Set<string>();
  for (const relationship of view.relationships) {
    if (mine.has(relationship.successorId) && !mine.has(relationship.predecessorId)) {
      const predecessor = linesById.get(relationship.predecessorId);
      if (predecessor && allowedProjects.has(projectKey(view, predecessor))) {
        before.add(relationship.predecessorId);
      }
    }
    if (mine.has(relationship.predecessorId) && !mine.has(relationship.successorId)) {
      const successor = linesById.get(relationship.successorId);
      if (successor && allowedProjects.has(projectKey(view, successor))) {
        after.add(relationship.successorId);
      }
    }
  }

  const visible = new Set<string>([...mine, ...before, ...after]);
  for (const id of [...visible]) {
    let current = linesById.get(id);
    while (current?.parentId) {
      const parent = linesById.get(current.parentId);
      if (!parent || !allowedProjects.has(projectKey(view, parent))) break;
      visible.add(parent.id);
      current = parent;
    }
  }

  const visibleProjectKeys = new Set<string>();
  for (const id of visible) {
    const line = linesById.get(id);
    if (!line) continue;
    const key = projectKey(view, line);
    if (allowedProjects.has(key)) visibleProjectKeys.add(key);
  }

  const lines = view.lines
    .filter((line) => {
      const key = projectKey(view, line);
      if (!allowedProjects.has(key)) return false;
      if (line.type === "project") return visibleProjectKeys.has(key);
      return visible.has(line.id);
    })
    .map((line) => ({
      ...line,
      involvement: personalRole(line, mine, before, after, involvementForLine(view, line.id, userColumnId)),
      workState: line.type === "task" ? personalWorkState(line, dataDate) : undefined,
    }));

  const visibleIds = new Set(lines.map((line) => line.id));
  const relationships = view.relationships.filter(
    (relationship) => visibleIds.has(relationship.predecessorId) && visibleIds.has(relationship.successorId),
  );
  const markers = view.markers.filter(
    (marker) => visibleIds.has(marker.rowId) || marker.rowId === view.project.id,
  );
  const usedColumns = new Set(markers.map((marker) => marker.columnId));
  if (userColumnId) usedColumns.add(userColumnId);
  const columnsById = new Map(view.columns.map((column) => [column.id, column]));
  const columnIds = new Set<string>();
  for (const columnId of usedColumns) {
    let current: string | undefined = columnId;
    while (current && columnsById.has(current) && columnIds.add(current)) {
      current = columnsById.get(current)?.parentId;
    }
  }
  const columns = view.columns.filter((column) => columnIds.has(column.id));

  return {
    ...view,
    project: {
      ...view.project,
      deliverable: "Your deliverables, plus what you receive and what you hand off.",
    },
    lines,
    columns,
    markers,
    relationships,
    relationshipCount: relationships.length,
  };
}

function personalRole(
  line: CommunigramProjectViewLine,
  mine: ReadonlySet<string>,
  before: ReadonlySet<string>,
  after: ReadonlySet<string>,
  involvement: MyWorkInvolvement,
): MyWorkInvolvement {
  if (line.type === "project" || line.type === "wbs") {
    return involvement === "owner" ? "owner" : "related";
  }
  if (mine.has(line.id)) return involvement;
  if (before.has(line.id) && after.has(line.id)) return "related";
  if (before.has(line.id)) return "before";
  if (after.has(line.id)) return "after";
  return "related";
}

function projectLine(view: CommunigramProjectView, numericId: string, sequence: number): CommunigramProjectViewLine {
  return {
    type: "project",
    id: view.project.id,
    parentId: "",
    projectId: numericId,
    shortName: view.project.shortName,
    name: view.project.name,
    status: String(view.project.status ?? ""),
    trafficLight: view.project.trafficLight ?? "",
    deliverable: view.project.deliverable ?? "",
    requirement: view.project.requirement ?? "",
    duration: 0,
    critical: false,
    milestone: false,
    sequenceNumber: sequence + 1,
    involvement: "related",
  };
}

function participatingActiveProjectIds(view: CommunigramProjectView, userColumnId: string): Set<string> {
  const active = new Set<string>();
  for (const line of view.lines) {
    if (line.type !== "project" || !isActiveProjectStatus(line.status)) continue;
    const id = projectKey(view, line);
    if (id) active.add(id);
  }

  const participating = new Set<string>();
  for (const marker of view.markers) {
    if (marker.columnId !== userColumnId) continue;
    if (involvementFromMarker(marker.kind) === "related") continue;
    const projectId = projectIdForRow(view, marker.rowId);
    if (projectId && active.has(projectId)) participating.add(projectId);
  }
  return participating;
}

function isActiveProjectStatus(status: string | undefined): boolean {
  const value = (status ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  return value === "ACTIVE" || value === "IN_PROGRESS";
}

function projectKey(view: CommunigramProjectView, line: CommunigramProjectViewLine): string {
  if (line.projectId) return numericProjectId(line.projectId);
  if (line.type === "project") return numericProjectId(line.id);
  return projectIdForRow(view, line.id);
}

function isCorePersonalTask(
  view: CommunigramProjectView,
  line: CommunigramProjectViewLine,
  userColumnId: string,
): boolean {
  const involvement = involvementForLine(view, line.id, userColumnId);
  if (involvement === "owner" || involvement === "participant") return true;
  return involvement === "informed" && personalWorkState(line, view.project.dataDate) !== "planned";
}

export function personalWorkState(
  line: Pick<
    CommunigramProjectViewLine,
    "type" | "status" | "trafficLight" | "actualStartDate" | "actualFinishDate" | "expectedFinishDate" | "plannedFinishDate" | "finishDate"
  >,
  dataDate?: string,
): PersonalWorkState {
  if (line.type === "project" || line.type === "wbs") return "planned";
  const status = normalizedTaskExecutionStatus(line.status);
  if (status === "COMPLETED" || Boolean(line.actualFinishDate)) return "done";
  const light = (line.trafficLight ?? "").trim().toUpperCase().replace(/\s+/g, "_");
  if (light === "RED" || light === "RED_CROSS" || light.includes("BLOCK")) return "stuck";
  if (isOverdue(line, dataDate)) return "stuck";
  if (status === "STARTED" || Boolean(line.actualStartDate)) return "active";
  return "planned";
}

function isOverdue(
  line: Pick<CommunigramProjectViewLine, "expectedFinishDate" | "plannedFinishDate" | "finishDate">,
  dataDate?: string,
): boolean {
  if (!dataDate) return false;
  const finish = line.expectedFinishDate || line.plannedFinishDate || line.finishDate;
  if (!finish) return false;
  const finishDay = Date.parse(finish);
  const dataDay = Date.parse(dataDate);
  if (!Number.isFinite(finishDay) || !Number.isFinite(dataDay)) return false;
  return finishDay < dataDay;
}

export function involvementForLine(
  view: CommunigramProjectView,
  rowId: string,
  currentUserColumnId = view.currentUserColumnId,
): MyWorkInvolvement {
  if (!currentUserColumnId) return "related";
  let involvement: MyWorkInvolvement = "related";
  for (const marker of view.markers) {
    if (marker.rowId !== rowId || marker.columnId !== currentUserColumnId) continue;
    const next = involvementFromMarker(marker.kind);
    if (rank(next) > rank(involvement)) involvement = next;
  }
  return involvement;
}

function involvementFromMarker(kind: string): MyWorkInvolvement {
  if (kind === "RESPONSIBLE" || kind === "WBS_OWNER" || kind === "MILESTONE_OWNER") return "owner";
  if (kind === "PARTICIPANT") return "participant";
  if (kind === "INFORMED") return "informed";
  return "related";
}

function rank(involvement: MyWorkInvolvement): number {
  if (involvement === "owner") return 4;
  if (involvement === "participant") return 3;
  if (involvement === "informed") return 2;
  return 1;
}

const OWNER_MARKER_KINDS = new Set(["RESPONSIBLE", "WBS_OWNER", "MILESTONE_OWNER"]);

export function personalExpandedColumnIds(view: CommunigramProjectView): Set<string> {
  const keep = new Set<string>();
  if (view.currentUserColumnId) keep.add(view.currentUserColumnId);
  for (const line of view.lines) {
    if (line.type !== "task") continue;
    if (line.involvement !== "before" && line.involvement !== "after" && line.involvement !== "related") continue;
    for (const marker of view.markers) {
      if (marker.rowId === line.id && OWNER_MARKER_KINDS.has(marker.kind)) {
        keep.add(marker.columnId);
      }
    }
  }
  const columnsById = new Map(view.columns.map((column) => [column.id, column]));
  for (const columnId of [...keep]) {
    let parentId = columnsById.get(columnId)?.parentId;
    while (parentId) {
      keep.add(parentId);
      parentId = columnsById.get(parentId)?.parentId;
    }
  }
  return keep;
}

export function personalCollapsedColumnIds(view: CommunigramProjectView): string[] {
  const keep = personalExpandedColumnIds(view);
  const childIds = new Set(view.columns.map((column) => column.parentId).filter(Boolean));
  return view.columns.filter((column) => childIds.has(column.id) && !keep.has(column.id)).map((column) => column.id);
}

export function personalRowCaption(row: {
  id: string;
  type: string;
  milestone?: boolean;
  collapsed?: boolean;
  involvement?: MyWorkInvolvement;
  workState?: PersonalWorkState;
}): string {
  if (row.id === MY_WORK_PROJECT_ID) {
    return "You, plus what you receive and hand off";
  }
  const role =
    row.involvement === "before"
      ? "You receive this"
      : row.involvement === "after"
        ? "You deliver to this"
        : row.involvement === "owner"
          ? row.milestone
            ? "You own this gate"
            : "You own this"
          : row.involvement === "participant"
            ? "You take part"
            : row.involvement === "informed"
              ? "You are informed"
              : row.involvement === "related" && (row.type === "task" || row.milestone)
                ? "In your flow"
                : row.type === "project"
                  ? row.collapsed
                    ? "Collapsed project"
                    : "Project"
                  : row.type === "wbs"
                    ? row.collapsed
                      ? "Collapsed WBS / subproject"
                      : "WBS / subproject"
                    : row.milestone
                      ? "Decision gate"
                      : "Task";
  if (row.type !== "task") return role;
  if (row.workState === "stuck") return `Stuck · ${role}`;
  if (row.workState === "planned") return `Planned · ${role}`;
  if (row.workState === "done") return `Done · ${role}`;
  if (row.workState === "active") return `In progress · ${role}`;
  return role;
}
