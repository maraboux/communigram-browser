import type { CommunigramProjectView, CommunigramProjectViewLine } from "../domain/communigramProjectView";
import type { TaskActivityEntry, TaskValidationActivity } from "../domain/taskValidation";
import type { MatrixNavigationSide } from "./matrixNavigation";

export type ActivityCenterTab = "action" | "recent" | "inbox";

export type ActivityCenterItemKind =
  | "decision"
  | "changes"
  | "blocked"
  | "attention"
  | "overdue"
  | "gate"
  | "request"
  | "approved"
  | "progress"
  | "message";

export interface ActivityCenterSource {
  side: MatrixNavigationSide;
  view: CommunigramProjectView;
  activities: ReadonlyMap<string, TaskValidationActivity>;
}

export interface ActivityCenterItem {
  id: string;
  side: MatrixNavigationSide;
  projectId: string;
  projectLabel: string;
  rowId: string;
  rowLabel: string;
  tab: ActivityCenterTab;
  kind: ActivityCenterItemKind;
  title: string;
  detail: string;
  date?: string;
  priority: number;
  editorSection: "planning" | "validation";
  relationshipId?: string;
  successorLabel?: string;
  canRequestValidation?: boolean;
}

export type HandoffAction = "accept" | "request-changes" | "send-validation";

export function handoffActionsFor(item: {
  kind: string;
  relationshipId?: string;
  canRequestValidation?: boolean;
}): HandoffAction[] {
  if (item.kind === "decision" && item.relationshipId) {
    return ["accept", "request-changes"];
  }
  if ((item.kind === "changes" || item.kind === "request") && item.canRequestValidation) {
    return ["send-validation"];
  }
  return [];
}

export function receiverRelationshipId(
  view: CommunigramProjectView,
  predecessorRowId: string,
): string | undefined {
  const userColumnId = view.currentUserColumnId;
  if (!userColumnId) return undefined;
  const owned = new Set(
    view.markers
      .filter(
        (marker) =>
          marker.columnId === userColumnId &&
          (marker.kind === "RESPONSIBLE" || marker.kind === "MILESTONE_OWNER"),
      )
      .map((marker) => marker.rowId),
  );
  return view.relationships.find(
    (relationship) => relationship.predecessorId === predecessorRowId && owned.has(relationship.successorId),
  )?.id;
}

export interface ProjectActivityCenter {
  action: ActivityCenterItem[];
  recent: ActivityCenterItem[];
  actionCount: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildProjectActivityCenter(
  sources: readonly ActivityCenterSource[],
  now = new Date(),
): ProjectActivityCenter {
  const action: ActivityCenterItem[] = [];
  const recent: ActivityCenterItem[] = [];

  for (const source of sources) {
    action.push(...sourceActionItems(source, now));
    recent.push(...sourceRecentItems(source));
  }

  action.sort(compareActivityItems);
  recent.sort(compareRecentItems);
  return {
    action,
    recent: recent.slice(0, 40),
    actionCount: action.length,
  };
}

function sourceActionItems(source: ActivityCenterSource, now: Date): ActivityCenterItem[] {
  const rows = sourceRows(source.view);
  const issues = new Map<string, ActivityCenterItem>();
  const decisions: ActivityCenterItem[] = [];
  const referenceDate = parsedDate(source.view.project.dataDate) ?? now;

  for (const [rowId, activity] of source.activities) {
    const row = rows.get(rowId);
    if (!row) continue;

    for (const receiver of activity.receiverActions ?? []) {
      if (!receiver.canRespond || receiver.status !== "PENDING") continue;
      decisions.push(
        activityItem(source, row, {
          id: `decision:${receiver.relationshipId}`,
          tab: "action",
          kind: "decision",
          title: "Decision waiting for you",
          detail: receiver.successorLabel
            ? `Review the deliverable for ${receiver.successorLabel}.`
            : "Review the delivered work and record your decision.",
          date: activity.latestRequestedAt,
          priority: 110,
          editorSection: "validation",
          relationshipId: receiver.relationshipId,
          successorLabel: receiver.successorLabel,
        }),
      );
    }

    if (activity.state === "CHANGES_REQUESTED") {
      upsertIssue(
        issues,
        activityItem(source, row, {
          id: "changes",
          tab: "action",
          kind: "changes",
          title: "Changes requested",
          detail: countDetail(
            activity.changesRequestedCount,
            "receiver requested a revision.",
            "receivers requested revisions.",
          ),
          date: latestActivityDate(activity.entries),
          priority: 100,
          editorSection: "validation",
          canRequestValidation: activity.canRequestValidation,
        }),
      );
    }

    const progress = latestProgressEntry(activity.entries);
    if (progress?.status === "RED" || progress?.status === "RED_CROSS") {
      upsertIssue(
        issues,
        activityItem(source, row, {
          id: "blocked",
          tab: "action",
          kind: "blocked",
          title: progress.status === "RED_CROSS" ? "Work cancelled" : "Work is blocked",
          detail: progress.message.trim() || "The latest work update reports a blocker.",
          date: progress.date,
          priority: 90,
          editorSection: "validation",
        }),
      );
    } else if (progress?.status === "YELLOW") {
      upsertIssue(
        issues,
        activityItem(source, row, {
          id: "attention",
          tab: "action",
          kind: "attention",
          title: "Needs attention",
          detail: progress.message.trim() || "The latest work update reports a risk.",
          date: progress.date,
          priority: 70,
          editorSection: "validation",
        }),
      );
    }

    if (activity.canRequestValidation && activity.state === "NOT_SENT") {
      decisions.push(
        activityItem(source, row, {
          id: "send",
          tab: "action",
          kind: "request",
          title: "Deliverable ready to send",
          detail: activity.receiverCount
            ? `Send this deliverable to ${activity.receiverCount} receiver${activity.receiverCount === 1 ? "" : "s"}.`
            : "Request validation when this work is ready.",
          date: latestActivityDate(activity.entries),
          priority: 85,
          editorSection: "validation",
          canRequestValidation: true,
        }),
      );
    }
  }

  for (const row of rows.values()) {
    if (row.type !== "task" || completedLine(row)) continue;
    const finishDate = parsedDate(
      row.expectedFinishDate ?? row.plannedFinishDate ?? row.finishDate ?? row.earlyFinishDate,
    );
    if (!finishDate) continue;

    const daysUntilFinish = dayDifference(referenceDate, finishDate);
    if (daysUntilFinish < 0) {
      upsertIssue(
        issues,
        activityItem(source, row, {
          id: "overdue",
          tab: "action",
          kind: "overdue",
          title: row.milestone ? "Decision gate is overdue" : "Planned finish has passed",
          detail: `${Math.abs(daysUntilFinish)} day${Math.abs(daysUntilFinish) === 1 ? "" : "s"} beyond the current data date.`,
          date: isoDate(finishDate),
          priority: 80,
          editorSection: "planning",
        }),
      );
    } else if (row.milestone && daysUntilFinish <= 7) {
      upsertIssue(
        issues,
        activityItem(source, row, {
          id: "gate",
          tab: "action",
          kind: "gate",
          title: daysUntilFinish === 0 ? "Decision gate is due" : "Decision gate approaching",
          detail:
            daysUntilFinish === 0
              ? "The gate is scheduled for the current data date."
              : `The gate is scheduled in ${daysUntilFinish} day${daysUntilFinish === 1 ? "" : "s"}.`,
          date: isoDate(finishDate),
          priority: 60,
          editorSection: "planning",
        }),
      );
    }
  }

  return [...decisions, ...issues.values()];
}

function sourceRecentItems(source: ActivityCenterSource): ActivityCenterItem[] {
  const rows = sourceRows(source.view);
  const result: ActivityCenterItem[] = [];
  for (const [rowId, activity] of source.activities) {
    const row = rows.get(rowId);
    if (!row) continue;
    for (const entry of activity.entries) {
      result.push(recentActivityItem(source, row, entry));
    }
  }
  return result;
}

function recentActivityItem(
  source: ActivityCenterSource,
  row: CommunigramProjectViewLine,
  entry: TaskActivityEntry,
): ActivityCenterItem {
  const presentation = recentEntryPresentation(entry);
  return activityItem(source, row, {
    id: `entry:${entry.id}`,
    tab: "recent",
    kind: presentation.kind,
    title: presentation.title,
    detail: entry.message.trim() || presentation.detail,
    date: entry.date,
    priority: presentation.priority,
    editorSection: "validation",
  });
}

function recentEntryPresentation(entry: TaskActivityEntry): {
  kind: ActivityCenterItemKind;
  title: string;
  detail: string;
  priority: number;
} {
  if (entry.type === "REQUEST") {
    return { kind: "request", title: "Deliverable sent", detail: "Sent to receivers for review.", priority: 50 };
  }
  if (entry.type === "DECISION" && entry.status === "APPROVED") {
    return { kind: "approved", title: "Deliverable accepted", detail: "A receiver accepted the work.", priority: 45 };
  }
  if (entry.type === "DECISION" && entry.status === "CHANGES_REQUESTED") {
    return { kind: "changes", title: "Changes requested", detail: "A receiver requested a revision.", priority: 80 };
  }
  if (entry.type === "PROGRESS") {
    if (entry.status === "RED" || entry.status === "RED_CROSS") {
      return { kind: "blocked", title: entry.status === "RED_CROSS" ? "Work cancelled" : "Work blocked", detail: "Progress status changed.", priority: 75 };
    }
    if (entry.status === "YELLOW") {
      return { kind: "attention", title: "Needs attention", detail: "Progress status changed.", priority: 65 };
    }
    return { kind: "progress", title: entry.status === "GREEN" ? "Work on track" : "Progress updated", detail: "Progress status changed.", priority: 35 };
  }
  return { kind: "message", title: "Activity updated", detail: "New task activity.", priority: 20 };
}

function activityItem(
  source: ActivityCenterSource,
  row: CommunigramProjectViewLine,
  item: Omit<ActivityCenterItem, "side" | "projectId" | "projectLabel" | "rowId" | "rowLabel">,
): ActivityCenterItem {
  return {
    ...item,
    id: `${source.side}:${source.view.project.id}:${row.id}:${item.id}`,
    side: source.side,
    projectId: row.projectId || source.view.project.id,
    projectLabel: projectLabel(source.view),
    rowId: row.id,
    rowLabel: lineLabel(row),
  };
}

function sourceRows(view: CommunigramProjectView): Map<string, CommunigramProjectViewLine> {
  return new Map(view.lines.map((line) => [line.id, line]));
}

function latestProgressEntry(entries: readonly TaskActivityEntry[]): TaskActivityEntry | undefined {
  return entries
    .filter((entry) => entry.type === "PROGRESS")
    .sort((left, right) => dateValue(right.date) - dateValue(left.date))[0];
}

function latestActivityDate(entries: readonly TaskActivityEntry[]): string | undefined {
  return entries
    .filter((entry) => entry.date)
    .sort((left, right) => dateValue(right.date) - dateValue(left.date))[0]?.date;
}

function upsertIssue(issues: Map<string, ActivityCenterItem>, item: ActivityCenterItem): void {
  const key = `${item.side}:${item.projectId}:${item.rowId}`;
  const current = issues.get(key);
  if (!current || item.priority > current.priority) {
    issues.set(key, item);
  }
}

function compareActivityItems(left: ActivityCenterItem, right: ActivityCenterItem): number {
  return (
    right.priority - left.priority ||
    dateValue(right.date) - dateValue(left.date) ||
    left.rowLabel.localeCompare(right.rowLabel)
  );
}

function compareRecentItems(left: ActivityCenterItem, right: ActivityCenterItem): number {
  return dateValue(right.date) - dateValue(left.date) || right.priority - left.priority;
}

function completedLine(line: CommunigramProjectViewLine): boolean {
  if (line.actualFinishDate) return true;
  const status = line.status.trim().toUpperCase().replace(/[^A-Z]/g, "");
  return status.includes("COMPLETE") || status.includes("CANCEL") || status.includes("ARCHIV");
}

function lineLabel(line: CommunigramProjectViewLine): string {
  const shortName = line.shortName.trim();
  const name = line.name.trim();
  if (shortName && name && shortName.toLocaleLowerCase() !== name.toLocaleLowerCase()) {
    return `${shortName} - ${name}`;
  }
  return shortName || name || line.id;
}

function projectLabel(view: CommunigramProjectView): string {
  return view.project.shortName.trim() || view.project.name.trim() || view.project.id;
}

function countDetail(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function parsedDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed : undefined;
}

function dayDifference(from: Date, to: Date): number {
  return Math.round((utcDay(to) - utcDay(from)) / DAY_MS);
}

function utcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function dateValue(value: string | undefined): number {
  return parsedDate(value)?.getTime() ?? 0;
}
