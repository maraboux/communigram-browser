import type {
  CommunigramEditableLineField,
  CommunigramLineCapabilities,
  CommunigramProjectView,
  CommunigramProjectViewRelationship,
} from "../domain/communigramProjectView";

const permissiveCapabilities: CommunigramLineCapabilities = {
  editFields: [
    "shortName",
    "name",
    "deliverable",
    "requirement",
    "duration",
    "taskType",
    "projectStatus",
    "accessGroupId",
    "defaultCalendarId",
    "defaultDurationType",
    "automaticWorkStatusReset",
    "dataDate",
    "mustFinishDate",
    "plannedStartDate",
    "plannedFinishDate",
    "constraintType",
    "constraintDate",
    "status",
    "expectedFinishDate",
    "remainingDuration",
    "atCompleteDuration",
    "trafficLight",
  ],
  editOwner: true,
  editParticipants: true,
  createWbs: true,
  createTask: true,
  createMilestone: true,
  delete: true,
  move: true,
  copy: true,
  convertToWbs: true,
  manageRelationships: true,
};

export function lineCapabilities(view: CommunigramProjectView, rowId: string): CommunigramLineCapabilities {
  return view.capabilities?.lines[rowId] ?? permissiveCapabilities;
}

export function canEditLineField(
  view: CommunigramProjectView,
  rowId: string,
  field: CommunigramEditableLineField,
): boolean {
  return lineCapabilities(view, rowId).editFields.includes(field);
}

export function canChangeMarker(
  view: CommunigramProjectView,
  rowId: string,
  kind: "owner" | "participant",
): boolean {
  const capabilities = lineCapabilities(view, rowId);
  return kind === "owner" ? capabilities.editOwner : capabilities.editParticipants;
}

export function canCreateLine(
  view: CommunigramProjectView,
  parentId: string,
  type: "wbs" | "task" | "milestone",
): boolean {
  const capabilities = lineCapabilities(view, parentId);
  return type === "wbs"
    ? capabilities.createWbs
    : type === "milestone"
      ? capabilities.createMilestone
      : capabilities.createTask;
}

export function canManageRelationship(
  view: CommunigramProjectView,
  relationship?: Pick<CommunigramProjectViewRelationship, "predecessorId" | "successorId">,
): boolean {
  if (!view.capabilities) {
    return true;
  }
  if (view.capabilities.manageRelationships) {
    return true;
  }
  return Boolean(
    relationship &&
      (lineCapabilities(view, relationship.predecessorId).manageRelationships ||
        lineCapabilities(view, relationship.successorId).manageRelationships),
  );
}

export function canScheduleProject(view: CommunigramProjectView): boolean {
  return view.capabilities?.schedule ?? true;
}
