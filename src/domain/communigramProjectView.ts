export type CommunigramLineType = "project" | "wbs" | "task";
export type CommunigramColumnType = "resource" | "role";

export type CommunigramMarkerKind =
  | "PARTICIPANT"
  | "RESPONSIBLE"
  | "WBS_OWNER"
  | "INFORMED"
  | "MILESTONE_OWNER";

export type CommunigramConstraintType =
  | "CS_NULL"
  | "CS_ALAP"
  | "CS_FO"
  | "CS_FOA"
  | "CS_FOB"
  | "CS_MANDFIN"
  | "CS_MANDSTART"
  | "CS_SO"
  | "CS_SOA"
  | "CS_SOB";

export type CommunigramTaskRiskLevel = "LOW" | "NORMAL" | "HIGH";
export type CommunigramTaskNecessityLevel = "LOW" | "NORMAL" | "HIGH";
export type CommunigramTaskLevelingPriority = "LOWEST" | "LOW" | "NORMAL" | "HIGH" | "TOP";
export type CommunigramTaskDurationType = "FD_FDAU" | "FD_FDAUPT" | "FD_FU" | "FD_FUPT";
export type CommunigramTaskType = "STANDARD" | "FINISH_MILESTONE";
export type CommunigramProjectStatus = "ACTIVE" | "PLANNED" | "INACTIVE" | "WHAT_IF" | "ARCHIVED";

export interface CommunigramProjectDetails {
  id: string;
  shortName: string;
  name: string;
  status?: CommunigramProjectStatus | string;
  trafficLight?: string;
  deliverable?: string;
  requirement?: string;
  defaultCalendarId?: string;
  defaultDurationType?: CommunigramTaskDurationType;
  automaticWorkStatusReset?: boolean;
  accessGroupId?: string;
  dataDate?: string;
  mustFinishDate?: string;
}

export interface CommunigramAccessGroup {
  id: string;
  name: string;
  parentId: string;
  sequenceNumber: number;
}

export interface CommunigramWorkCalendar {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface CommunigramProjectViewLine {
  type: CommunigramLineType;
  id: string;
  parentId: string;
  shortName: string;
  name: string;
  status: string;
  trafficLight: string;
  deliverable: string;
  requirement: string;
  duration: number;
  durationType?: CommunigramTaskDurationType;
  taskType?: CommunigramTaskType;
  risk?: string;
  riskLevel?: CommunigramTaskRiskLevel;
  riskWeight?: number;
  necessity?: string;
  necessityLevel?: CommunigramTaskNecessityLevel;
  necessityWeight?: number;
  levelingPriority?: CommunigramTaskLevelingPriority;
  calendarId?: string;
  initiatorColumnId?: string;
  accessGroupId?: string;
  plannedStartDate?: string;
  plannedFinishDate?: string;
  startDate?: string;
  finishDate?: string;
  baselineStartDate?: string;
  baselineFinishDate?: string;
  actualStartDate?: string;
  actualFinishDate?: string;
  expectedFinishDate?: string;
  earlyStartDate?: string;
  earlyFinishDate?: string;
  remainingEarlyStartDate?: string;
  remainingEarlyFinishDate?: string;
  remainingDuration?: number;
  atCompleteDuration?: number;
  totalFloat?: number;
  freeFloat?: number;
  constraintDate?: string;
  constraintType?: CommunigramConstraintType;
  critical: boolean;
  milestone: boolean;
  sequenceNumber: number;
  projectId?: string;
  involvement?: "owner" | "participant" | "informed" | "before" | "after" | "related";
  workState?: "planned" | "active" | "stuck" | "done";
}

export interface CommunigramProjectViewColumn {
  id: string;
  type: CommunigramColumnType;
  label: string;
  parentId: string;
  sequenceNumber: number;
}

export interface CommunigramProjectViewMarker {
  rowId: string;
  columnId: string;
  kind: CommunigramMarkerKind;
  participantId?: string;
  plannedUnits?: number;
  plannedUnitsPerTime?: number;
  actualUnits?: number;
  remainingUnits?: number;
}

export interface CommunigramProjectViewRelationship {
  id: string;
  predecessorId: string;
  successorId: string;
}

export interface CommunigramProjectBaseline {
  id: string;
  label: string;
  dataDate?: string;
}

export type CommunigramEditableLineField =
  | "shortName"
  | "name"
  | "deliverable"
  | "requirement"
  | "duration"
  | "durationType"
  | "taskType"
  | "projectStatus"
  | "accessGroupId"
  | "defaultCalendarId"
  | "defaultDurationType"
  | "automaticWorkStatusReset"
  | "dataDate"
  | "mustFinishDate"
  | "plannedStartDate"
  | "plannedFinishDate"
  | "constraintType"
  | "constraintDate"
  | "riskLevel"
  | "necessityLevel"
  | "levelingPriority"
  | "calendarId"
  | "initiatorColumnId"
  | "status"
  | "expectedFinishDate"
  | "remainingDuration"
  | "atCompleteDuration"
  | "trafficLight";

export interface CommunigramLineCapabilities {
  editFields: CommunigramEditableLineField[];
  editOwner: boolean;
  editParticipants: boolean;
  createWbs: boolean;
  createTask: boolean;
  createMilestone: boolean;
  delete: boolean;
  move: boolean;
  copy: boolean;
  convertToWbs: boolean;
  manageRelationships: boolean;
}

export interface CommunigramProjectCapabilities {
  source: "legacy-project-profile";
  superUser: boolean;
  schedule: boolean;
  manageBaselines?: boolean;
  manageRelationships: boolean;
  approveTimesheets?: boolean;
  lines: Record<string, CommunigramLineCapabilities>;
}

export interface CommunigramProjectView {
  project: CommunigramProjectDetails;
  currentUserColumnId?: string;
  lines: CommunigramProjectViewLine[];
  columns: CommunigramProjectViewColumn[];
  availableColumns?: CommunigramProjectViewColumn[];
  accessGroups?: CommunigramAccessGroup[];
  calendars?: CommunigramWorkCalendar[];
  markers: CommunigramProjectViewMarker[];
  relationships: CommunigramProjectViewRelationship[];
  baselines?: CommunigramProjectBaseline[];
  activeBaselineId?: string;
  requirementCount?: number;
  documentCount?: number;
  relationshipCount?: number;
  capabilities?: CommunigramProjectCapabilities;
}
