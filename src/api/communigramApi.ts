import { sampleProjectView } from "../fixtures/sampleProjectView";
import { combineMyWorkViews, isMyWorkProjectId, MY_WORK_PROJECT_ID } from "../app/myWork";
import type {
  CommunigramMarkerKind,
  CommunigramProjectStatus,
  CommunigramProjectView,
  CommunigramProjectViewLine,
  CommunigramTaskDurationType,
  CommunigramTaskType,
} from "../domain/communigramProjectView";
import type { BackToBackCrossLink } from "../matrix/dualProjectMatrix";
import type {
  TaskValidationActivity,
  TaskValidationDecision,
  TaskProgressStatus,
  TaskProgressWriteResult,
  TaskValidationWriteResult,
} from "../domain/taskValidation";
import type {
  TaskArtifacts,
  TaskArtifactWriteResult,
  TaskDocumentClassificationRequest,
  TaskDocumentWriteRequest,
  TaskRequirementWriteRequest,
} from "../domain/taskArtifacts";
import type {
  CreateTaskTimesheetEntryRequest,
  TaskTimesheet,
  TaskTimesheetWriteResult,
  UpdateTaskTimesheetEntryRequest,
} from "../domain/taskTimesheet";
import type {
  ProjectTimesheetDecision,
  ProjectTimesheetReview,
  ProjectTimesheetReviewEntry,
  ProjectTimesheetReviewWriteResult,
} from "../domain/projectTimesheetReview";

export interface CommunigramProjectSummary {
  id: string;
  shortName: string;
  name: string;
}

export interface CommunigramSessionHeaders {
  sessionId: string;
  userId: string;
  username: string;
  database: string;
  clientBaseUrl: string;
}

export interface SicpariSeedResult {
  productProjectId: string;
  productionProjectId: string;
  productProjectRowId?: string;
  productionProjectRowId?: string;
  crossLinks: BackToBackCrossLink[];
}

export interface CreateProjectRequest {
  shortName: string;
  name: string;
  templateId?: string;
}

export interface CopyProjectRequest {
  shortName: string;
  name: string;
}

export interface DeleteProjectResult {
  deleted: string;
  projects: CommunigramProjectSummary[];
}

export interface EnterpriseActor {
  id: string;
  type: "resource" | "role";
  shortName: string;
  label: string;
  parentId: string;
  sequenceNumber: number;
  calendarId?: string;
}

export interface EnterpriseProjectProfile {
  id: string;
  name: string;
  isDefault: boolean;
  isSuperUser: boolean;
}

export interface EnterpriseGroupMember {
  userId: string;
  userName: string;
  profileId: string;
  profileName: string;
}

export interface EnterpriseUserMembership {
  groupId: string;
  groupName: string;
  profileId: string;
  profileName: string;
}

export interface EnterpriseAccessGroup {
  id: string;
  name: string;
  parentId: string;
  sequenceNumber: number;
  members?: EnterpriseGroupMember[];
}

export interface CalendarHours {
  mon: string;
  tue: string;
  wed: string;
  thu: string;
  fri: string;
  sat: string;
  sun: string;
}

export interface EnterpriseCalendar {
  id: string;
  name: string;
  isDefault: boolean;
  hours?: CalendarHours;
}

export interface EnterpriseUser {
  id: string;
  name: string;
  email: string;
  resourceId: string;
  resourceLabel: string;
  memberships?: EnterpriseUserMembership[];
}

export interface EnterpriseTrees {
  resources: EnterpriseActor[];
  roles: EnterpriseActor[];
  accessGroups: EnterpriseAccessGroup[];
  calendars: EnterpriseCalendar[];
  users: EnterpriseUser[];
  projectProfiles?: EnterpriseProjectProfile[];
}

export interface CreateEnterpriseActorRequest {
  shortName?: string;
  name: string;
  parentId?: string;
  resourceId?: string;
  calendarId?: string;
  hours?: CalendarHours;
}

export interface UpdateEnterpriseActorRequest {
  shortName?: string;
  name?: string;
  parentId?: string;
  calendarId?: string;
}

export interface EnterpriseWriteResult {
  trees: EnterpriseTrees;
  created?: EnterpriseActor | EnterpriseAccessGroup | EnterpriseCalendar | EnterpriseUser;
}

export interface StoredBrowserFile {
  name: string;
  blob: Blob;
}

export interface InboxItem {
  id: string;
  kind: string;
  folder?: "messages" | "alerts" | "mail" | string;
  projectId: string;
  projectLabel: string;
  rowId: string;
  rowLabel?: string;
  title: string;
  detail: string;
  date?: string;
  priority: number;
  section: "planning" | "validation" | string;
  unread?: boolean;
  from?: string;
  to?: string;
  canReply?: boolean;
  canTrash?: boolean;
  relationshipId?: string;
  successorLabel?: string;
  canRespond?: boolean;
  canRequestValidation?: boolean;
}

export interface InboxMailItem {
  id: string;
  from: string;
  to: string;
  subject: string;
  date?: string;
  snippet?: string;
  body?: string;
  unread?: boolean;
  folder?: "mail";
  kind?: "mail";
}

export interface InboxPayload {
  items: InboxItem[];
  mail?: InboxMailItem[];
  count: number;
  unreadCount?: number;
  mailCount?: number;
}

export interface RelationshipCreateResult {
  id: string;
}

export interface CreateLineRequest {
  type: "wbs" | "task" | "milestone";
  parentId: string;
  previousSiblingId?: string;
  shortName?: string;
  name?: string;
}

export interface MoveLineRequest {
  parentId: string;
  previousSiblingId?: string;
}

export interface UpdateMarkerWorkloadRequest {
  plannedUnits?: number;
  plannedUnitsPerTime?: number;
  actualUnits?: number;
}

export interface ProjectScheduleBoundariesRequest {
  dataDate: string;
  mustFinishDate?: string;
}

export interface UpdateTaskExecutionRequest {
  status?: "NOT_STARTED" | "STARTED" | "COMPLETED";
  expectedFinishDate?: string;
  remainingDuration?: number;
  atCompleteDuration?: number;
}

export interface CopyLineRequest extends MoveLineRequest {}

export type UpdateLineRequest = Partial<
  Pick<
    CommunigramProjectViewLine,
    | "shortName"
    | "name"
    | "deliverable"
    | "requirement"
    | "duration"
    | "durationType"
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
    | "trafficLight"
  >
>;

export interface CommunigramProjectDataAdapter {
  loadProjects(): Promise<CommunigramProjectSummary[]>;
  createProject(request: CreateProjectRequest): Promise<CommunigramProjectSummary>;
  copyProject(projectId: string, request: CopyProjectRequest): Promise<CommunigramProjectSummary>;
  deleteProject(projectId: string): Promise<DeleteProjectResult>;
  loadEnterprise(): Promise<EnterpriseTrees>;
  createResource(request: CreateEnterpriseActorRequest): Promise<EnterpriseWriteResult>;
  updateResource(id: string, request: UpdateEnterpriseActorRequest): Promise<EnterpriseTrees>;
  deleteResource(id: string): Promise<EnterpriseTrees>;
  createRole(request: CreateEnterpriseActorRequest): Promise<EnterpriseWriteResult>;
  updateRole(id: string, request: UpdateEnterpriseActorRequest): Promise<EnterpriseTrees>;
  deleteRole(id: string): Promise<EnterpriseTrees>;
  createAccessGroup(request: { name: string; parentId?: string }): Promise<EnterpriseWriteResult>;
  updateAccessGroup(id: string, request: { name?: string; parentId?: string }): Promise<EnterpriseTrees>;
  deleteAccessGroup(id: string): Promise<EnterpriseTrees>;
  addAccessGroupMember(groupId: string, request: { userId: string; profileId?: string }): Promise<EnterpriseTrees>;
  updateAccessGroupMember(groupId: string, userId: string, request: { profileId: string }): Promise<EnterpriseTrees>;
  removeAccessGroupMember(groupId: string, userId: string): Promise<EnterpriseTrees>;
  createCalendar(request: { name: string }): Promise<EnterpriseWriteResult>;
  updateCalendar(id: string, request: { name?: string; hours?: CalendarHours }): Promise<EnterpriseTrees>;
  deleteCalendar(id: string, replacementId?: string): Promise<EnterpriseTrees>;
  createUser(request: { name: string; resourceId?: string }): Promise<EnterpriseWriteResult>;
  linkUserResource(userId: string, resourceId: string): Promise<EnterpriseTrees>;
  loadInbox(): Promise<InboxPayload>;
  sendInboxMessage?(request: {
    projectId: string;
    rowId: string;
    recipientIds: string[];
    body: string;
    parentId?: string;
  }): Promise<InboxPayload>;
  sendInboxMail?(request: { to: string; subject: string; body: string }): Promise<InboxPayload>;
  updateInboxItem?(id: string, request: { read?: boolean; trash?: boolean }): Promise<InboxPayload>;
  loadInboxMail?(id: string): Promise<InboxMailItem>;
  fetchStoredFile?(fileId: string): Promise<StoredBrowserFile>;
  fetchDocument?(location: string): Promise<StoredBrowserFile>;
  loadProjectView(projectId: string, baselineId?: string): Promise<CommunigramProjectView>;
  createBaseline(projectId: string, label: string): Promise<CommunigramProjectView>;
  deleteBaseline(projectId: string, baselineId: string): Promise<CommunigramProjectView>;
  createLine(projectId: string, request: CreateLineRequest): Promise<CommunigramProjectView>;
  updateLine(projectId: string, lineId: string, request: UpdateLineRequest): Promise<CommunigramProjectView>;
  updateTaskExecution(
    projectId: string,
    lineId: string,
    request: UpdateTaskExecutionRequest,
  ): Promise<CommunigramProjectView>;
  updateTaskType(projectId: string, lineId: string, taskType: CommunigramTaskType): Promise<CommunigramProjectView>;
  updateProjectStatus(
    projectId: string,
    lineId: string,
    projectStatus: CommunigramProjectStatus,
  ): Promise<CommunigramProjectView>;
  updateProjectAccessGroup(projectId: string, lineId: string, accessGroupId: string): Promise<CommunigramProjectView>;
  updateProjectCalendar(projectId: string, calendarId: string): Promise<CommunigramProjectView>;
  updateProjectDefaultDurationType(
    projectId: string,
    durationType: CommunigramTaskDurationType,
  ): Promise<CommunigramProjectView>;
  updateProjectAutomaticWorkStatusReset(projectId: string, enabled: boolean): Promise<CommunigramProjectView>;
  updateProjectScheduleBoundaries(
    projectId: string,
    request: ProjectScheduleBoundariesRequest,
  ): Promise<CommunigramProjectView>;
  moveLine(projectId: string, lineId: string, request: MoveLineRequest): Promise<CommunigramProjectView>;
  copyLine(projectId: string, lineId: string, request: CopyLineRequest): Promise<CommunigramProjectView>;
  convertTaskToWbs(projectId: string, lineId: string): Promise<CommunigramProjectView>;
  deleteLine(projectId: string, lineId: string): Promise<CommunigramProjectView>;
  setMarker(
    projectId: string,
    rowId: string,
    columnId: string,
    kind: CommunigramMarkerKind,
  ): Promise<CommunigramProjectView>;
  deleteMarker(projectId: string, rowId: string, columnId: string): Promise<CommunigramProjectView>;
  updateMarkerWorkload(
    projectId: string,
    rowId: string,
    columnId: string,
    request: UpdateMarkerWorkloadRequest,
  ): Promise<CommunigramProjectView>;
  loadTaskTimesheet(projectId: string, lineId: string): Promise<TaskTimesheet>;
  createTaskTimesheetEntry(
    projectId: string,
    lineId: string,
    request: CreateTaskTimesheetEntryRequest,
  ): Promise<TaskTimesheetWriteResult>;
  updateTaskTimesheetEntry(
    projectId: string,
    lineId: string,
    entryId: string,
    request: UpdateTaskTimesheetEntryRequest,
  ): Promise<TaskTimesheetWriteResult>;
  deleteTaskTimesheetEntry(projectId: string, lineId: string, entryId: string): Promise<TaskTimesheetWriteResult>;
  submitTaskTimesheet(projectId: string, lineId: string): Promise<TaskTimesheetWriteResult>;
  loadProjectTimesheetReview(projectId: string): Promise<ProjectTimesheetReview>;
  decideProjectTimesheetEntry(
    projectId: string,
    entryId: string,
    decision: ProjectTimesheetDecision,
  ): Promise<ProjectTimesheetReviewWriteResult>;
  createRelationship(projectId: string, predecessorId: string, successorId: string): Promise<CommunigramProjectView>;
  deleteRelationship(projectId: string, relationshipId: string): Promise<CommunigramProjectView>;
  scheduleProject(projectId: string): Promise<CommunigramProjectView>;
  loadProjectActivities(projectId: string): Promise<TaskValidationActivity[]>;
  loadTaskActivity(projectId: string, lineId: string): Promise<TaskValidationActivity>;
  requestTaskValidation(projectId: string, lineId: string, comment: string): Promise<TaskValidationWriteResult>;
  respondToTaskValidation(
    projectId: string,
    lineId: string,
    relationshipId: string,
    decision: TaskValidationDecision,
    comment: string,
  ): Promise<TaskValidationWriteResult>;
  updateTaskProgress(
    projectId: string,
    lineId: string,
    columnId: string,
    status: TaskProgressStatus,
    comment: string,
  ): Promise<TaskProgressWriteResult>;
  loadTaskArtifacts(projectId: string, lineId: string): Promise<TaskArtifacts>;
  createTaskRequirement(
    projectId: string,
    lineId: string,
    request: TaskRequirementWriteRequest,
  ): Promise<TaskArtifactWriteResult>;
  updateTaskRequirement(
    projectId: string,
    lineId: string,
    requirementId: string,
    request: TaskRequirementWriteRequest,
  ): Promise<TaskArtifactWriteResult>;
  deleteTaskRequirement(projectId: string, lineId: string, requirementId: string): Promise<TaskArtifactWriteResult>;
  createTaskDocument(
    projectId: string,
    lineId: string,
    request: TaskDocumentWriteRequest,
  ): Promise<TaskArtifactWriteResult>;
  updateTaskDocument(
    projectId: string,
    lineId: string,
    assignmentId: string,
    request: TaskDocumentClassificationRequest,
  ): Promise<TaskArtifactWriteResult>;
  deleteTaskDocument(projectId: string, lineId: string, assignmentId: string): Promise<TaskArtifactWriteResult>;
  seedSicpari?(): Promise<SicpariSeedResult>;
  createCrossProjectRelationship?(predecessorId: string, successorId: string): Promise<RelationshipCreateResult>;
  deleteCrossProjectRelationship?(relationshipId: string): Promise<void>;
}

type RenewSession = (session: CommunigramSessionHeaders) => Promise<CommunigramSessionHeaders>;

export class CommunigramBrowserApi implements CommunigramProjectDataAdapter {
  private readonly baseUrl: string;
  private session: CommunigramSessionHeaders;
  private readonly fetchImpl: typeof fetch;
  private readonly renewSession?: RenewSession;
  private readonly onSessionRenewed?: (session: CommunigramSessionHeaders) => void;

  constructor(options: {
    baseUrl: string;
    session: CommunigramSessionHeaders;
    fetch?: typeof fetch;
    renewSession?: RenewSession;
    onSessionRenewed?: (session: CommunigramSessionHeaders) => void;
  }) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.session = options.session;
    this.fetchImpl = options.fetch ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
    this.renewSession = options.renewSession;
    this.onSessionRenewed = options.onSessionRenewed;
  }

  loadProjects(): Promise<CommunigramProjectSummary[]> {
    return this.request("GET", "/projects");
  }

  createProject(request: CreateProjectRequest): Promise<CommunigramProjectSummary> {
    return this.request("POST", "/projects", request);
  }

  copyProject(projectId: string, request: CopyProjectRequest): Promise<CommunigramProjectSummary> {
    return this.request("POST", `/projects/${segment(projectId)}/copy`, request);
  }

  deleteProject(projectId: string): Promise<DeleteProjectResult> {
    return this.request("DELETE", `/projects/${segment(projectId)}`);
  }

  loadEnterprise(): Promise<EnterpriseTrees> {
    return this.request("GET", "/enterprise");
  }

  createResource(request: CreateEnterpriseActorRequest): Promise<EnterpriseWriteResult> {
    return this.request("POST", "/resources", request);
  }

  updateResource(id: string, request: UpdateEnterpriseActorRequest): Promise<EnterpriseTrees> {
    return this.request("PATCH", `/resources/${segment(id)}`, request);
  }

  deleteResource(id: string): Promise<EnterpriseTrees> {
    return this.request("DELETE", `/resources/${segment(id)}`);
  }

  createRole(request: CreateEnterpriseActorRequest): Promise<EnterpriseWriteResult> {
    return this.request("POST", "/roles", request);
  }

  updateRole(id: string, request: UpdateEnterpriseActorRequest): Promise<EnterpriseTrees> {
    return this.request("PATCH", `/roles/${segment(id)}`, request);
  }

  deleteRole(id: string): Promise<EnterpriseTrees> {
    return this.request("DELETE", `/roles/${segment(id)}`);
  }

  createAccessGroup(request: { name: string; parentId?: string }): Promise<EnterpriseWriteResult> {
    return this.request("POST", "/access-groups", request);
  }

  updateAccessGroup(id: string, request: { name?: string; parentId?: string }): Promise<EnterpriseTrees> {
    return this.request("PATCH", `/access-groups/${segment(id)}`, request);
  }

  deleteAccessGroup(id: string): Promise<EnterpriseTrees> {
    return this.request("DELETE", `/access-groups/${segment(id)}`);
  }

  addAccessGroupMember(groupId: string, request: { userId: string; profileId?: string }): Promise<EnterpriseTrees> {
    return this.request("POST", `/access-groups/${segment(groupId)}/members`, request);
  }

  updateAccessGroupMember(
    groupId: string,
    userId: string,
    request: { profileId: string },
  ): Promise<EnterpriseTrees> {
    return this.request("PATCH", `/access-groups/${segment(groupId)}/members/${segment(userId)}`, request);
  }

  removeAccessGroupMember(groupId: string, userId: string): Promise<EnterpriseTrees> {
    return this.request("DELETE", `/access-groups/${segment(groupId)}/members/${segment(userId)}`);
  }

  createCalendar(request: { name: string }): Promise<EnterpriseWriteResult> {
    return this.request("POST", "/calendars", request);
  }

  updateCalendar(id: string, request: { name: string }): Promise<EnterpriseTrees> {
    return this.request("PATCH", `/calendars/${segment(id)}`, request);
  }

  deleteCalendar(id: string, replacementId?: string): Promise<EnterpriseTrees> {
    const query = replacementId ? `?replacementId=${segment(replacementId)}` : "";
    return this.request("DELETE", `/calendars/${segment(id)}${query}`);
  }

  loadInbox(): Promise<InboxPayload> {
    return this.request("GET", "/inbox");
  }

  sendInboxMessage(request: {
    projectId: string;
    rowId: string;
    recipientIds: string[];
    body: string;
    parentId?: string;
  }): Promise<InboxPayload> {
    return this.request("POST", "/inbox/messages", request);
  }

  sendInboxMail(request: { to: string; subject: string; body: string }): Promise<InboxPayload> {
    return this.request("POST", "/inbox/mail", request);
  }

  updateInboxItem(id: string, request: { read?: boolean; trash?: boolean }): Promise<InboxPayload> {
    return this.request("PATCH", `/inbox/${segment(id)}`, request);
  }

  loadInboxMail(id: string): Promise<InboxMailItem> {
    return this.request("GET", `/inbox/mail/${segment(id)}`);
  }

  createUser(request: { name: string; resourceId?: string }): Promise<EnterpriseWriteResult> {
    return this.request("POST", "/users", request);
  }

  linkUserResource(userId: string, resourceId: string): Promise<EnterpriseTrees> {
    return this.request("PATCH", `/users/${segment(userId)}`, { resourceId });
  }

  fetchDocument(location: string): Promise<StoredBrowserFile> {
    return this.fetchStoredFileByPath(`/files?location=${segment(location)}`);
  }

  async fetchStoredFile(fileId: string): Promise<StoredBrowserFile> {
    return this.fetchStoredFileByPath(`/files/${segment(fileId)}`);
  }

  private async fetchStoredFileByPath(path: string): Promise<StoredBrowserFile> {
    const response = await this.requestResponse("GET", path);
    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") ?? "";
    const match = disposition.match(/filename="([^"]+)"/i);
    return { name: match?.[1] ?? "document", blob };
  }

  loadProjectView(projectId: string, baselineId?: string): Promise<CommunigramProjectView> {
    const query = baselineId === undefined ? "" : `?baselineId=${segment(baselineId)}`;
    return this.request("GET", `/projects/${segment(projectId)}/view${query}`);
  }

  createBaseline(projectId: string, label: string): Promise<CommunigramProjectView> {
    return this.request("POST", `/projects/${segment(projectId)}/baselines`, { label });
  }

  deleteBaseline(projectId: string, baselineId: string): Promise<CommunigramProjectView> {
    return this.request("DELETE", `/projects/${segment(projectId)}/baselines/${segment(baselineId)}`);
  }

  createLine(projectId: string, request: CreateLineRequest): Promise<CommunigramProjectView> {
    return this.request("POST", `/projects/${segment(projectId)}/lines`, request);
  }

  updateLine(projectId: string, lineId: string, request: UpdateLineRequest): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/lines/${segment(lineId)}`, request);
  }

  updateTaskExecution(
    projectId: string,
    lineId: string,
    request: UpdateTaskExecutionRequest,
  ): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/lines/${segment(lineId)}/execution`, request);
  }

  updateTaskType(projectId: string, lineId: string, taskType: CommunigramTaskType): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/lines/${segment(lineId)}/task-type`, { taskType });
  }

  updateProjectStatus(
    projectId: string,
    lineId: string,
    projectStatus: CommunigramProjectStatus,
  ): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/lines/${segment(lineId)}/project-status`, {
      projectStatus,
    });
  }

  updateProjectAccessGroup(projectId: string, lineId: string, accessGroupId: string): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/lines/${segment(lineId)}/access-group`, {
      accessGroupId,
    });
  }

  updateProjectCalendar(projectId: string, calendarId: string): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/default-calendar`, { calendarId });
  }

  updateProjectDefaultDurationType(
    projectId: string,
    durationType: CommunigramTaskDurationType,
  ): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/default-duration-type`, { durationType });
  }

  updateProjectAutomaticWorkStatusReset(projectId: string, enabled: boolean): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/automatic-work-status-reset`, { enabled });
  }

  updateProjectScheduleBoundaries(
    projectId: string,
    request: ProjectScheduleBoundariesRequest,
  ): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/schedule-boundaries`, request);
  }

  moveLine(projectId: string, lineId: string, request: MoveLineRequest): Promise<CommunigramProjectView> {
    return this.request("PATCH", `/projects/${segment(projectId)}/lines/${segment(lineId)}/position`, request);
  }

  copyLine(projectId: string, lineId: string, request: CopyLineRequest): Promise<CommunigramProjectView> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/copy`, request);
  }

  convertTaskToWbs(projectId: string, lineId: string): Promise<CommunigramProjectView> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/convert-to-wbs`);
  }

  deleteLine(projectId: string, lineId: string): Promise<CommunigramProjectView> {
    return this.request("DELETE", `/projects/${segment(projectId)}/lines/${segment(lineId)}`);
  }

  setMarker(
    projectId: string,
    rowId: string,
    columnId: string,
    kind: CommunigramMarkerKind,
  ): Promise<CommunigramProjectView> {
    return this.request("PUT", `/projects/${segment(projectId)}/markers/${segment(rowId)}/${segment(columnId)}`, { kind });
  }

  deleteMarker(projectId: string, rowId: string, columnId: string): Promise<CommunigramProjectView> {
    return this.request("DELETE", `/projects/${segment(projectId)}/markers/${segment(rowId)}/${segment(columnId)}`);
  }

  updateMarkerWorkload(
    projectId: string,
    rowId: string,
    columnId: string,
    request: UpdateMarkerWorkloadRequest,
  ): Promise<CommunigramProjectView> {
    return this.request(
      "PATCH",
      `/projects/${segment(projectId)}/markers/${segment(rowId)}/${segment(columnId)}/workload`,
      request,
    );
  }

  loadTaskTimesheet(projectId: string, lineId: string): Promise<TaskTimesheet> {
    return this.request("GET", `/projects/${segment(projectId)}/lines/${segment(lineId)}/timesheets`);
  }

  createTaskTimesheetEntry(
    projectId: string,
    lineId: string,
    request: CreateTaskTimesheetEntryRequest,
  ): Promise<TaskTimesheetWriteResult> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/timesheets`, request);
  }

  updateTaskTimesheetEntry(
    projectId: string,
    lineId: string,
    entryId: string,
    request: UpdateTaskTimesheetEntryRequest,
  ): Promise<TaskTimesheetWriteResult> {
    return this.request(
      "PATCH",
      `/projects/${segment(projectId)}/lines/${segment(lineId)}/timesheets/${segment(entryId)}`,
      request,
    );
  }

  deleteTaskTimesheetEntry(
    projectId: string,
    lineId: string,
    entryId: string,
  ): Promise<TaskTimesheetWriteResult> {
    return this.request(
      "DELETE",
      `/projects/${segment(projectId)}/lines/${segment(lineId)}/timesheets/${segment(entryId)}`,
    );
  }

  submitTaskTimesheet(projectId: string, lineId: string): Promise<TaskTimesheetWriteResult> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/timesheets/submit`);
  }

  loadProjectTimesheetReview(projectId: string): Promise<ProjectTimesheetReview> {
    return this.request("GET", `/projects/${segment(projectId)}/timesheet-approvals`);
  }

  decideProjectTimesheetEntry(
    projectId: string,
    entryId: string,
    decision: ProjectTimesheetDecision,
  ): Promise<ProjectTimesheetReviewWriteResult> {
    return this.request(
      "POST",
      `/projects/${segment(projectId)}/timesheet-approvals/${segment(entryId)}/decision`,
      { decision },
    );
  }

  createRelationship(projectId: string, predecessorId: string, successorId: string): Promise<CommunigramProjectView> {
    return this.request("POST", `/projects/${segment(projectId)}/relationships`, { predecessorId, successorId });
  }

  deleteRelationship(projectId: string, relationshipId: string): Promise<CommunigramProjectView> {
    return this.request("DELETE", `/projects/${segment(projectId)}/relationships/${segment(relationshipId)}`);
  }

  scheduleProject(projectId: string): Promise<CommunigramProjectView> {
    return this.request("POST", `/projects/${segment(projectId)}/schedule`);
  }

  loadProjectActivities(projectId: string): Promise<TaskValidationActivity[]> {
    return this.request("GET", `/projects/${segment(projectId)}/activities`);
  }

  loadTaskActivity(projectId: string, lineId: string): Promise<TaskValidationActivity> {
    return this.request("GET", `/projects/${segment(projectId)}/lines/${segment(lineId)}/activity`);
  }

  requestTaskValidation(projectId: string, lineId: string, comment: string): Promise<TaskValidationWriteResult> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/validation-requests`, { comment });
  }

  respondToTaskValidation(
    projectId: string,
    lineId: string,
    relationshipId: string,
    decision: TaskValidationDecision,
    comment: string,
  ): Promise<TaskValidationWriteResult> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/validation-decisions`, {
      relationshipId,
      decision,
      comment,
    });
  }

  updateTaskProgress(
    projectId: string,
    lineId: string,
    columnId: string,
    status: TaskProgressStatus,
    comment: string,
  ): Promise<TaskProgressWriteResult> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/progress`, {
      columnId,
      status,
      comment,
    });
  }

  loadTaskArtifacts(projectId: string, lineId: string): Promise<TaskArtifacts> {
    return this.request("GET", `/projects/${segment(projectId)}/lines/${segment(lineId)}/artifacts`);
  }

  createTaskRequirement(
    projectId: string,
    lineId: string,
    request: TaskRequirementWriteRequest,
  ): Promise<TaskArtifactWriteResult> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/requirements`, request);
  }

  updateTaskRequirement(
    projectId: string,
    lineId: string,
    requirementId: string,
    request: TaskRequirementWriteRequest,
  ): Promise<TaskArtifactWriteResult> {
    return this.request(
      "PATCH",
      `/projects/${segment(projectId)}/lines/${segment(lineId)}/requirements/${segment(requirementId)}`,
      request,
    );
  }

  deleteTaskRequirement(projectId: string, lineId: string, requirementId: string): Promise<TaskArtifactWriteResult> {
    return this.request(
      "DELETE",
      `/projects/${segment(projectId)}/lines/${segment(lineId)}/requirements/${segment(requirementId)}`,
    );
  }

  createTaskDocument(
    projectId: string,
    lineId: string,
    request: TaskDocumentWriteRequest,
  ): Promise<TaskArtifactWriteResult> {
    return this.request("POST", `/projects/${segment(projectId)}/lines/${segment(lineId)}/documents`, request);
  }

  updateTaskDocument(
    projectId: string,
    lineId: string,
    assignmentId: string,
    request: TaskDocumentClassificationRequest,
  ): Promise<TaskArtifactWriteResult> {
    return this.request(
      "PATCH",
      `/projects/${segment(projectId)}/lines/${segment(lineId)}/documents/${segment(assignmentId)}`,
      request,
    );
  }

  deleteTaskDocument(projectId: string, lineId: string, assignmentId: string): Promise<TaskArtifactWriteResult> {
    return this.request(
      "DELETE",
      `/projects/${segment(projectId)}/lines/${segment(lineId)}/documents/${segment(assignmentId)}`,
    );
  }

  seedSicpari(): Promise<SicpariSeedResult> {
    return this.request("POST", "/sicpari/seed");
  }

  createCrossProjectRelationship(predecessorId: string, successorId: string): Promise<RelationshipCreateResult> {
    return this.request("POST", "/relationships", { predecessorId, successorId });
  }

  async deleteCrossProjectRelationship(relationshipId: string): Promise<void> {
    await this.request("DELETE", `/relationships/${segment(relationshipId)}`);
  }

  private async request<T>(method: string, path: string, body?: unknown, retrySession = true): Promise<T> {
    const response = await this.requestResponse(method, path, body, retrySession);
    return response.json() as Promise<T>;
  }

  private async requestResponse(
    method: string,
    path: string,
    body?: unknown,
    retrySession = true,
  ): Promise<Response> {
    try {
      const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        ...(method === "GET" ? {} : { method }),
        headers: {
          ...sessionHeaders(this.session),
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      if (!response.ok) {
        throw new Error(await errorMessage(response));
      }
      return response;
    } catch (error) {
      const message = messageFromUnknown(error);
      if (retrySession && this.renewSession && isRecoverableLiveSessionError(message)) {
        this.session = await this.renewSession(this.session);
        this.onSessionRenewed?.(this.session);
        return this.requestResponse(method, path, body, false);
      }
      throw new Error(friendlyApiErrorMessage(message));
    }
  }
}

export function createMockCommunigramApi(
  initialView: CommunigramProjectView | readonly CommunigramProjectView[] = sampleProjectView,
): CommunigramProjectDataAdapter {
  const initialViews = Array.isArray(initialView) ? initialView : [initialView];
  const views = new Map(initialViews.map((view) => [view.project.id, cloneView(view)]));
  const validationActivities = new Map<string, TaskValidationActivity>();
  const artifactsByTask = new Map<string, TaskArtifacts>();
  const timesheetsByTask = new Map<string, TaskTimesheet>();
  const baselineSnapshots = new Map<string, Map<string, CommunigramProjectView>>();
  const fallbackProjectId = initialViews[0]?.project.id ?? sampleProjectView.project.id;
  let enterprise = mockEnterpriseFromViews(initialViews);

  return {
    async loadProjects() {
      return [...views.values()].map((view) => ({
        id: view.project.id,
        shortName: view.project.shortName,
        name: view.project.name,
      }));
    },
    async createProject(request) {
      const source = cloneView(mockViewFor(request.templateId || fallbackProjectId));
      const id = `mock-project-${Date.now()}`;
      const next: CommunigramProjectView = {
        ...source,
        project: { ...source.project, id, shortName: request.shortName, name: request.name },
        lines: source.lines.map((line) =>
          line.type === "project"
            ? { ...line, id, shortName: request.shortName, name: request.name }
            : line,
        ),
        availableColumns: cloneEnterpriseColumns(enterprise),
      };
      views.set(id, next);
      return { id, shortName: request.shortName, name: request.name };
    },
    async copyProject(projectId, request) {
      return this.createProject({ ...request, templateId: projectId });
    },
    async deleteProject(projectId) {
      if (views.size <= 1) {
        throw new Error("The last project cannot be deleted.");
      }
      views.delete(projectId);
      const remaining = [...views.values()].map((view) => ({
        id: view.project.id,
        shortName: view.project.shortName,
        name: view.project.name,
      }));
      return { deleted: projectId, projects: remaining };
    },
    async loadEnterprise() {
      return cloneEnterprise(enterprise);
    },
    async createResource(request) {
      const created = mockEnterpriseActor("resource", request, enterprise.resources);
      enterprise = { ...enterprise, resources: [...enterprise.resources, created] };
      syncMockAvailableColumns();
      return { trees: cloneEnterprise(enterprise), created };
    },
    async updateResource(id, request) {
      enterprise = {
        ...enterprise,
        resources: enterprise.resources.map((item) =>
          item.id === id ? applyEnterpriseActorUpdate(item, request) : item,
        ),
      };
      syncMockAvailableColumns();
      return cloneEnterprise(enterprise);
    },
    async deleteResource(id) {
      enterprise = { ...enterprise, resources: enterprise.resources.filter((item) => item.id !== id) };
      syncMockAvailableColumns();
      return cloneEnterprise(enterprise);
    },
    async createRole(request) {
      const created = mockEnterpriseActor("role", request, enterprise.roles);
      enterprise = { ...enterprise, roles: [...enterprise.roles, created] };
      syncMockAvailableColumns();
      return { trees: cloneEnterprise(enterprise), created };
    },
    async updateRole(id, request) {
      enterprise = {
        ...enterprise,
        roles: enterprise.roles.map((item) => (item.id === id ? applyEnterpriseActorUpdate(item, request) : item)),
      };
      syncMockAvailableColumns();
      return cloneEnterprise(enterprise);
    },
    async deleteRole(id) {
      enterprise = { ...enterprise, roles: enterprise.roles.filter((item) => item.id !== id) };
      syncMockAvailableColumns();
      return cloneEnterprise(enterprise);
    },
    async createAccessGroup(request) {
      const created: EnterpriseAccessGroup = {
        id: `mock-obs-${Date.now()}`,
        name: request.name,
        parentId: request.parentId ?? "",
        sequenceNumber: 10,
        members: [],
      };
      enterprise = { ...enterprise, accessGroups: [...enterprise.accessGroups, created] };
      return { trees: cloneEnterprise(enterprise), created };
    },
    async createCalendar(request) {
      const created: EnterpriseCalendar = {
        id: `mock-calendar-${Date.now()}`,
        name: request.name,
        isDefault: false,
      };
      enterprise = { ...enterprise, calendars: [...enterprise.calendars, created] };
      for (const [projectId, view] of views) {
        views.set(projectId, { ...view, calendars: [...(view.calendars ?? []), created] });
      }
      return { trees: cloneEnterprise(enterprise), created };
    },
    async updateAccessGroup(id, request) {
      enterprise = {
        ...enterprise,
        accessGroups: enterprise.accessGroups.map((item) =>
          item.id === id
            ? { ...item, name: request.name ?? item.name, parentId: request.parentId ?? item.parentId }
            : item,
        ),
      };
      return cloneEnterprise(enterprise);
    },
    async deleteAccessGroup(id) {
      enterprise = { ...enterprise, accessGroups: enterprise.accessGroups.filter((item) => item.id !== id) };
      return cloneEnterprise(enterprise);
    },
    async addAccessGroupMember(groupId, request) {
      enterprise = applyMockMembership(enterprise, groupId, request.userId, request.profileId, "add");
      return cloneEnterprise(enterprise);
    },
    async updateAccessGroupMember(groupId, userId, request) {
      enterprise = applyMockMembership(enterprise, groupId, userId, request.profileId, "update");
      return cloneEnterprise(enterprise);
    },
    async removeAccessGroupMember(groupId, userId) {
      enterprise = applyMockMembership(enterprise, groupId, userId, undefined, "remove");
      return cloneEnterprise(enterprise);
    },
    async updateCalendar(id, request) {
      enterprise = {
        ...enterprise,
        calendars: enterprise.calendars.map((item) =>
          item.id === id ? { ...item, name: request.name ?? item.name, hours: request.hours ?? item.hours } : item,
        ),
      };
      return cloneEnterprise(enterprise);
    },
    async deleteCalendar(id) {
      enterprise = { ...enterprise, calendars: enterprise.calendars.filter((item) => item.id !== id) };
      return cloneEnterprise(enterprise);
    },
    async loadInbox() {
      const items: InboxItem[] = [];
      for (const view of views.values()) {
        items.push({
          id: `mock-inbox:${view.project.id}`,
          kind: "request",
          folder: "alerts",
          projectId: view.project.id,
          projectLabel: `${view.project.shortName} - ${view.project.name}`,
          rowId: view.lines.find((line) => line.type === "task")?.id ?? view.project.id,
          title: "Open this project",
          detail: "Mock inbox lists one item per loaded project.",
          date: new Date().toISOString(),
          priority: 40,
          section: "details",
          unread: true,
        });
      }
      return { items, mail: [], count: items.length, unreadCount: items.length, mailCount: 0 };
    },
    async sendInboxMessage(request) {
      const payload = await this.loadInbox();
      payload.items = [
        {
          id: `mock-msg:${Date.now()}`,
          kind: "message",
          folder: "messages",
          projectId: request.projectId,
          projectLabel: request.projectId,
          rowId: request.rowId,
          title: "Message",
          detail: request.body,
          date: new Date().toISOString(),
          priority: 90,
          section: "details",
          unread: false,
          canReply: true,
        },
        ...payload.items,
      ];
      payload.count = payload.items.length;
      return payload;
    },
    async sendInboxMail(request) {
      const payload = await this.loadInbox();
      payload.mail = [
        {
          id: `mock-mail:${Date.now()}`,
          from: "you",
          to: request.to,
          subject: request.subject,
          snippet: request.body,
          date: new Date().toISOString(),
          unread: false,
          folder: "mail",
          kind: "mail",
        },
        ...(payload.mail ?? []),
      ];
      payload.mailCount = payload.mail.length;
      payload.count = payload.items.length + payload.mail.length;
      return payload;
    },
    async updateInboxItem(id, request) {
      const payload = await this.loadInbox();
      payload.items = payload.items
        .filter((item) => !(request.trash && item.id === id))
        .map((item) => (item.id === id && request.read ? { ...item, unread: false } : item));
      payload.count = payload.items.length + (payload.mail?.length ?? 0);
      return payload;
    },
    async loadInboxMail(id) {
      return { id, from: "mock", to: "you", subject: "Mock mail", body: "Mock mail body.", folder: "mail", kind: "mail" };
    },
    async createUser(request) {
      const created: EnterpriseUser = {
        id: `mock-user-${Date.now()}`,
        name: request.name,
        email: "",
        resourceId: request.resourceId ?? "",
        resourceLabel: enterprise.resources.find((item) => item.id === request.resourceId)?.label ?? "",
        memberships: [],
      };
      enterprise = { ...enterprise, users: [...enterprise.users, created] };
      return { trees: cloneEnterprise(enterprise), created };
    },
    async linkUserResource(userId, resourceId) {
      enterprise = {
        ...enterprise,
        users: enterprise.users.map((user) =>
          user.id === userId
            ? {
                ...user,
                resourceId,
                resourceLabel: enterprise.resources.find((item) => item.id === resourceId)?.label ?? "",
              }
            : user,
        ),
      };
      return cloneEnterprise(enterprise);
    },
    async fetchDocument(location) {
      return { name: location, blob: new Blob(["mock-file"], { type: "text/plain" }) };
    },
    async fetchStoredFile(fileId) {
      return { name: fileId, blob: new Blob(["mock-file"], { type: "text/plain" }) };
    },
    async loadProjectView(projectId, baselineId) {
      return mockViewWithBaseline(projectId, baselineId);
    },
    async createBaseline(projectId, label) {
      const view = mockViewFor(projectId);
      const id = `mock-baseline-${Date.now()}`;
      const snapshots = baselineSnapshots.get(projectId) ?? new Map<string, CommunigramProjectView>();
      snapshots.set(id, cloneView(view));
      baselineSnapshots.set(projectId, snapshots);
      const next = {
        ...view,
        baselines: [
          ...(view.baselines ?? []),
          { id, label, dataDate: new Date().toISOString() },
        ],
        activeBaselineId: id,
      };
      views.set(projectId, next);
      return mockViewWithBaseline(projectId, id);
    },
    async deleteBaseline(projectId, baselineId) {
      const view = mockViewFor(projectId);
      baselineSnapshots.get(projectId)?.delete(baselineId);
      const next = {
        ...view,
        baselines: (view.baselines ?? []).filter((baseline) => baseline.id !== baselineId),
        activeBaselineId: undefined,
      };
      views.set(projectId, next);
      return mockViewWithBaseline(projectId, "none");
    },
    async createLine(projectId, request) {
      const view = mockViewFor(projectId);
      const sequenceNumber = nextSequenceNumber(request.parentId, view.lines);
      const id = `mock-${request.type}-${Date.now()}`;
      return setMockView(projectId, {
        ...view,
        lines: [
          ...view.lines,
          {
            type: request.type === "wbs" ? "wbs" : "task",
            id,
            parentId: request.parentId,
            shortName: request.shortName ?? defaultShortName(request.type),
            name: request.name ?? defaultName(request.type),
            status: "Open",
            trafficLight: "",
            deliverable: "",
            requirement: "",
            duration: request.type === "milestone" ? 0 : 1,
            critical: false,
            milestone: request.type === "milestone",
            sequenceNumber,
          },
        ],
      });
    },
    async updateLine(projectId, lineId, request) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        lines: view.lines.map((line) => (line.id === lineId ? { ...line, ...request } : line)),
      });
    },
    async updateTaskExecution(projectId, lineId, request) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        lines: view.lines.map((line) => (line.id === lineId ? { ...line, ...request } : line)),
      });
    },
    async updateTaskType(projectId, lineId, taskType) {
      const view = mockViewFor(projectId);
      const milestone = taskType === "FINISH_MILESTONE";
      return setMockView(projectId, {
        ...view,
        lines: view.lines.map((line) =>
          line.id === lineId
            ? { ...line, taskType, milestone, duration: milestone ? 0 : Math.max(1, line.duration) }
            : line,
        ),
        markers: view.markers
          .filter(
            (marker) =>
              marker.rowId !== lineId ||
              !milestone ||
              marker.kind === "RESPONSIBLE" ||
              marker.kind === "MILESTONE_OWNER",
          )
          .map((marker) =>
            marker.rowId !== lineId
              ? marker
              : {
                  ...marker,
                  kind: milestone
                    ? marker.kind === "RESPONSIBLE"
                      ? ("MILESTONE_OWNER" as const)
                      : marker.kind
                    : marker.kind === "MILESTONE_OWNER"
                      ? ("RESPONSIBLE" as const)
                      : marker.kind,
                },
          ),
      });
    },
    async updateProjectStatus(projectId, lineId, projectStatus) {
      const view = mockViewFor(projectId);
      if (lineId === view.project.id) {
        return setMockView(projectId, {
          ...view,
          project: { ...view.project, status: projectStatus },
          lines: view.lines.map((line) =>
            line.type === "wbs" ? { ...line, status: projectStatus } : line,
          ),
        });
      }
      const descendantIds = new Set<string>([lineId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const line of view.lines) {
          if (line.type === "wbs" && descendantIds.has(line.parentId) && !descendantIds.has(line.id)) {
            descendantIds.add(line.id);
            changed = true;
          }
        }
      }
      return setMockView(projectId, {
        ...view,
        lines: view.lines.map((line) =>
          line.type === "wbs" && descendantIds.has(line.id) ? { ...line, status: projectStatus } : line,
        ),
      });
    },
    async updateProjectAccessGroup(projectId, lineId, accessGroupId) {
      const view = mockViewFor(projectId);
      if (lineId === view.project.id) {
        return setMockView(projectId, {
          ...view,
          project: { ...view.project, accessGroupId },
          lines: view.lines.map((line) =>
            line.type === "wbs" ? { ...line, accessGroupId } : line,
          ),
        });
      }
      const descendantIds = new Set<string>([lineId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const line of view.lines) {
          if (line.type === "wbs" && descendantIds.has(line.parentId) && !descendantIds.has(line.id)) {
            descendantIds.add(line.id);
            changed = true;
          }
        }
      }
      return setMockView(projectId, {
        ...view,
        lines: view.lines.map((line) =>
          line.type === "wbs" && descendantIds.has(line.id) ? { ...line, accessGroupId } : line,
        ),
      });
    },
    async updateProjectCalendar(projectId, calendarId) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        project: { ...view.project, defaultCalendarId: calendarId },
      });
    },
    async updateProjectDefaultDurationType(projectId, durationType) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        project: { ...view.project, defaultDurationType: durationType },
      });
    },
    async updateProjectAutomaticWorkStatusReset(projectId, enabled) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        project: { ...view.project, automaticWorkStatusReset: enabled },
      });
    },
    async updateProjectScheduleBoundaries(projectId, request) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        project: {
          ...view.project,
          dataDate: mockPlanningDate(request.dataDate, 8),
          mustFinishDate: request.mustFinishDate ? mockPlanningDate(request.mustFinishDate, 17) : undefined,
        },
      });
    },
    async moveLine(projectId, lineId, request) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, moveMockLine(view, lineId, request));
    },
    async copyLine(projectId, lineId, request) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, copyMockLine(view, lineId, request));
    },
    async convertTaskToWbs(projectId, lineId) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, convertMockTaskToWbs(view, lineId));
    },
    async deleteLine(projectId, lineId) {
      const view = mockViewFor(projectId);
      const descendants = descendantLineIds(lineId, view.lines);
      descendants.add(lineId);
      return setMockView(projectId, {
        ...view,
        lines: view.lines.filter((line) => !descendants.has(line.id)),
        markers: view.markers.filter((marker) => !descendants.has(marker.rowId)),
        relationships: view.relationships.filter(
          (relationship) => !descendants.has(relationship.predecessorId) && !descendants.has(relationship.successorId),
        ),
      });
    },
    async setMarker(projectId, rowId, columnId, kind) {
      const view = mockViewFor(projectId);
      const line = view.lines.find((candidate) => candidate.id === rowId);
      const ownerKind = kind === "RESPONSIBLE" || kind === "WBS_OWNER" || kind === "MILESTONE_OWNER";
      const previousOwner = ownerKind
        ? view.markers.find(
            (marker) =>
              marker.rowId === rowId &&
              (marker.kind === "RESPONSIBLE" || marker.kind === "WBS_OWNER" || marker.kind === "MILESTONE_OWNER"),
          )
        : undefined;
      const demotedOwner = ownerKind && line?.type === "task" && previousOwner?.columnId !== columnId ? previousOwner : undefined;
      return setMockView(projectId, {
        ...view,
        markers: [
          ...view.markers
            .filter((marker) => marker.rowId !== rowId || marker.columnId !== columnId)
            .map((marker) =>
              demotedOwner && marker.rowId === rowId && marker.columnId === demotedOwner.columnId
                ? { ...marker, kind: "PARTICIPANT" as const }
                : marker,
            ),
          { rowId, columnId, kind },
        ],
      });
    },
    async deleteMarker(projectId, rowId, columnId) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        markers: view.markers.filter((marker) => marker.rowId !== rowId || marker.columnId !== columnId),
      });
    },
    async updateMarkerWorkload(projectId, rowId, columnId, request) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        markers: view.markers.map((marker) => {
          if (marker.rowId !== rowId || marker.columnId !== columnId) {
            return marker;
          }
          const plannedUnits = request.plannedUnits ?? marker.plannedUnits ?? 0;
          const actualUnits = request.actualUnits ?? marker.actualUnits ?? 0;
          return {
            ...marker,
            ...request,
            plannedUnits,
            actualUnits,
            remainingUnits: Math.max(0, plannedUnits - actualUnits),
          };
        }),
      });
    },
    async loadTaskTimesheet(projectId, lineId) {
      const view = mockViewFor(projectId);
      const key = validationKey(projectId, lineId);
      const timesheet =
        timesheetsByTask.get(key) ??
        ({
          rowId: lineId,
          columnId: view.currentUserColumnId ?? "resource-alice",
          canLogTime: true,
          entries: [],
        } satisfies TaskTimesheet);
      timesheetsByTask.set(key, timesheet);
      return cloneTimesheet(timesheet);
    },
    async createTaskTimesheetEntry(projectId, lineId, request) {
      const key = validationKey(projectId, lineId);
      const timesheet = await this.loadTaskTimesheet(projectId, lineId);
      timesheet.entries = [
        { id: `mock-time-${Date.now()}`, date: request.date, amount: request.amount, status: "DRAFT" },
        ...timesheet.entries,
      ];
      timesheetsByTask.set(key, timesheet);
      return { view: cloneView(mockViewFor(projectId)), timesheet: cloneTimesheet(timesheet) };
    },
    async updateTaskTimesheetEntry(projectId, lineId, entryId, request) {
      const key = validationKey(projectId, lineId);
      const timesheet = await this.loadTaskTimesheet(projectId, lineId);
      timesheet.entries = timesheet.entries.map((entry) =>
        entry.id === entryId ? { ...entry, amount: request.amount, status: "DRAFT" } : entry,
      );
      timesheetsByTask.set(key, timesheet);
      return { view: cloneView(mockViewFor(projectId)), timesheet: cloneTimesheet(timesheet) };
    },
    async deleteTaskTimesheetEntry(projectId, lineId, entryId) {
      const key = validationKey(projectId, lineId);
      const timesheet = await this.loadTaskTimesheet(projectId, lineId);
      timesheet.entries = timesheet.entries.filter((entry) => entry.id !== entryId);
      timesheetsByTask.set(key, timesheet);
      return { view: cloneView(mockViewFor(projectId)), timesheet: cloneTimesheet(timesheet) };
    },
    async submitTaskTimesheet(projectId, lineId) {
      const key = validationKey(projectId, lineId);
      const timesheet = await this.loadTaskTimesheet(projectId, lineId);
      timesheet.entries = timesheet.entries.map((entry) =>
        entry.status === "DRAFT" ? { ...entry, status: "SUBMITTED" } : entry,
      );
      timesheetsByTask.set(key, timesheet);
      return { view: cloneView(mockViewFor(projectId)), timesheet: cloneTimesheet(timesheet) };
    },
    async loadProjectTimesheetReview(projectId) {
      const view = mockViewFor(projectId);
      const entries: ProjectTimesheetReviewEntry[] = [];
      for (const [key, timesheet] of timesheetsByTask) {
        const [entryProjectId, lineId] = key.split("\n");
        if (entryProjectId !== projectId || !lineId) continue;
        const line = view.lines.find((candidate) => candidate.id === lineId);
        const column = view.columns.find((candidate) => candidate.id === timesheet.columnId);
        for (const entry of timesheet.entries) {
          if (entry.status === "DRAFT") continue;
          entries.push({
            ...entry,
            status: entry.status as ProjectTimesheetReviewEntry["status"],
            rowId: lineId,
            rowLabel: line ? mockLineLabel(line) : lineId,
            columnId: timesheet.columnId,
            columnLabel: column?.label ?? timesheet.columnId,
            participantId: `mock-participant:${timesheet.columnId}`,
          });
        }
      }
      entries.sort((left, right) => {
        const pendingOrder = Number(right.status === "SUBMITTED") - Number(left.status === "SUBMITTED");
        return pendingOrder || right.date.localeCompare(left.date);
      });
      return { projectId, canReview: true, entries };
    },
    async decideProjectTimesheetEntry(projectId, entryId, decision) {
      let changed = false;
      for (const [key, timesheet] of timesheetsByTask) {
        if (!key.startsWith(`${projectId}\n`)) continue;
        timesheet.entries = timesheet.entries.map((entry) => {
          if (entry.id !== entryId || entry.status !== "SUBMITTED") return entry;
          changed = true;
          return { ...entry, status: decision };
        });
        timesheetsByTask.set(key, timesheet);
      }
      if (!changed) throw new Error("Only submitted time can be reviewed.");
      return {
        view: cloneView(mockViewFor(projectId)),
        review: await this.loadProjectTimesheetReview(projectId),
      };
    },
    async createRelationship(projectId, predecessorId, successorId) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        relationships: [
          ...view.relationships,
          { id: `mock-rel-${Date.now()}`, predecessorId, successorId },
        ],
      });
    },
    async deleteRelationship(projectId, relationshipId) {
      const view = mockViewFor(projectId);
      return setMockView(projectId, {
        ...view,
        relationships: view.relationships.filter((relationship) => relationship.id !== relationshipId),
      });
    },
    async scheduleProject(projectId) {
      return cloneView(mockViewFor(projectId));
    },
    async loadProjectActivities(projectId) {
      const view = mockViewFor(projectId);
      return view.lines
        .filter((line) => line.type === "task")
        .map((line) => cloneActivity(validationActivities.get(validationKey(projectId, line.id)) ?? mockTaskActivity(view, line.id)));
    },
    async loadTaskActivity(projectId, lineId) {
      return cloneActivity(validationActivities.get(validationKey(projectId, lineId)) ?? mockTaskActivity(mockViewFor(projectId), lineId));
    },
    async requestTaskValidation(projectId, lineId, comment) {
      const view = mockViewFor(projectId);
      const previous = validationActivities.get(validationKey(projectId, lineId)) ?? mockTaskActivity(view, lineId);
      const now = new Date().toISOString();
      const activity: TaskValidationActivity = {
        ...previous,
        state: "PENDING",
        requestCount: previous.requestCount + 1,
        canRestartValidation: true,
        latestRequestedAt: now,
        entries: [
          {
            id: `mock-validation-${Date.now()}`,
            type: "REQUEST",
            status: "PENDING",
            date: now,
            message: comment,
          },
          ...previous.entries,
        ],
      };
      validationActivities.set(validationKey(projectId, lineId), activity);
      return { view: cloneView(view), activity: cloneActivity(activity) };
    },
    async respondToTaskValidation(projectId, lineId, relationshipId, decision, comment) {
      const view = mockViewFor(projectId);
      const previous = validationActivities.get(validationKey(projectId, lineId)) ?? mockTaskActivity(view, lineId);
      const now = new Date().toISOString();
      const receiverActions = (previous.receiverActions ?? []).map((action) =>
        action.relationshipId === relationshipId
          ? { ...action, status: decision, canRespond: false }
          : action,
      );
      const acceptedCount = receiverActions.filter((action) => action.status === "APPROVED").length;
      const changesRequestedCount = receiverActions.filter((action) => action.status === "CHANGES_REQUESTED").length;
      const activity: TaskValidationActivity = {
        ...previous,
        state:
          changesRequestedCount > 0
            ? "CHANGES_REQUESTED"
            : previous.receiverCount > 0 && acceptedCount >= previous.receiverCount
              ? "APPROVED"
              : "PENDING",
        acceptedCount,
        changesRequestedCount,
        receiverActions,
        entries: [
          {
            id: `mock-decision-${Date.now()}`,
            type: "DECISION",
            status: decision,
            date: now,
            relationshipId,
            message: comment,
          },
          ...previous.entries,
        ],
      };
      validationActivities.set(validationKey(projectId, lineId), activity);
      return { view: cloneView(view), activity: cloneActivity(activity) };
    },
    async updateTaskProgress(projectId, lineId, columnId, status, comment) {
      const view = mockViewFor(projectId);
      const previous = validationActivities.get(validationKey(projectId, lineId)) ?? mockTaskActivity(view, lineId);
      const now = new Date().toISOString();
      const activity: TaskValidationActivity = {
        ...previous,
        canUpdateProgress: true,
        currentUserColumnId: columnId,
        entries: [
          {
            id: `mock-progress-${Date.now()}`,
            type: "PROGRESS",
            status,
            date: now,
            actorColumnId: columnId,
            message: comment,
          },
          ...previous.entries,
        ],
      };
      validationActivities.set(validationKey(projectId, lineId), activity);
      return { view: cloneView(view), activity: cloneActivity(activity) };
    },
    async loadTaskArtifacts(projectId, lineId) {
      return cloneArtifacts(mockTaskArtifacts(projectId, lineId));
    },
    async createTaskRequirement(projectId, lineId, request) {
      const artifacts = mockTaskArtifacts(projectId, lineId);
      const next: TaskArtifacts = {
        ...artifacts,
        requirements: [...artifacts.requirements, { id: `mock-req-${Date.now()}`, ...request }],
      };
      artifactsByTask.set(validationKey(projectId, lineId), next);
      return { view: cloneView(mockViewFor(projectId)), artifacts: cloneArtifacts(next) };
    },
    async updateTaskRequirement(projectId, lineId, requirementId, request) {
      const artifacts = mockTaskArtifacts(projectId, lineId);
      const next: TaskArtifacts = {
        ...artifacts,
        requirements: artifacts.requirements.map((requirement) =>
          requirement.id === requirementId ? { ...requirement, ...request } : requirement,
        ),
      };
      artifactsByTask.set(validationKey(projectId, lineId), next);
      return { view: cloneView(mockViewFor(projectId)), artifacts: cloneArtifacts(next) };
    },
    async deleteTaskRequirement(projectId, lineId, requirementId) {
      const artifacts = mockTaskArtifacts(projectId, lineId);
      const next: TaskArtifacts = {
        ...artifacts,
        requirements: artifacts.requirements.filter((requirement) => requirement.id !== requirementId),
      };
      artifactsByTask.set(validationKey(projectId, lineId), next);
      return { view: cloneView(mockViewFor(projectId)), artifacts: cloneArtifacts(next) };
    },
    async createTaskDocument(projectId, lineId, request) {
      const artifacts = mockTaskArtifacts(projectId, lineId);
      const source = request.documentId
        ? artifacts.availableDocuments.find((document) => document.id === request.documentId)
        : undefined;
      const documentId = source?.id ?? `mock-doc-${Date.now()}`;
      const location = request.contentBase64
        ? `/communigram/browser-api/files/${cryptoRandomId()}`
        : (source?.location ?? request.location ?? "");
      const next: TaskArtifacts = {
        ...artifacts,
        availableDocuments: source
          ? artifacts.availableDocuments
          : [
              ...artifacts.availableDocuments,
              {
                id: documentId,
                name: request.name ?? "Linked document",
                version: request.version ?? "1",
                author: request.author ?? "",
                location,
              },
            ],
        documents: [
          ...artifacts.documents,
          {
            id: documentId,
            assignmentId: `mock-assignment-${Date.now()}`,
            name: source?.name ?? request.name ?? "Linked document",
            version: source?.version ?? request.version ?? "1",
            author: source?.author ?? request.author ?? "",
            location,
            deliverable: request.deliverable,
          },
        ],
      };
      artifactsByTask.set(validationKey(projectId, lineId), next);
      return { view: cloneView(mockViewFor(projectId)), artifacts: cloneArtifacts(next) };
    },
    async updateTaskDocument(projectId, lineId, assignmentId, request) {
      const artifacts = mockTaskArtifacts(projectId, lineId);
      const next: TaskArtifacts = {
        ...artifacts,
        documents: artifacts.documents.map((document) =>
          document.assignmentId === assignmentId ? { ...document, deliverable: request.deliverable } : document,
        ),
      };
      artifactsByTask.set(validationKey(projectId, lineId), next);
      return { view: cloneView(mockViewFor(projectId)), artifacts: cloneArtifacts(next) };
    },
    async deleteTaskDocument(projectId, lineId, assignmentId) {
      const artifacts = mockTaskArtifacts(projectId, lineId);
      const next: TaskArtifacts = {
        ...artifacts,
        documents: artifacts.documents.filter((document) => document.assignmentId !== assignmentId),
      };
      artifactsByTask.set(validationKey(projectId, lineId), next);
      return { view: cloneView(mockViewFor(projectId)), artifacts: cloneArtifacts(next) };
    },
  };

  function mockViewFor(projectId: string): CommunigramProjectView {
    if (isMyWorkProjectId(projectId)) {
      const currentUserColumnId = [...views.values()].find((view) => view.currentUserColumnId)?.currentUserColumnId
        ?? "resource-alice";
      return combineMyWorkViews([...views.values()], currentUserColumnId);
    }
    return views.get(projectId) ?? views.get(fallbackProjectId) ?? cloneView(sampleProjectView);
  }

  function setMockView(projectId: string, view: CommunigramProjectView): CommunigramProjectView {
    views.set(projectId, view);
    return cloneView(view);
  }

  function mockViewWithBaseline(projectId: string, baselineId?: string): CommunigramProjectView {
    const view = cloneView(mockViewFor(projectId));
    const resolvedId = baselineId === undefined
      ? view.activeBaselineId ?? view.baselines?.at(-1)?.id
      : baselineId === "none" ? undefined : baselineId;
    const snapshot = resolvedId ? baselineSnapshots.get(projectId)?.get(resolvedId) : undefined;
    view.activeBaselineId = snapshot ? resolvedId : undefined;
    view.lines = view.lines.map((line) => {
      const baselineLine = snapshot?.lines.find((candidate) => candidate.id === line.id);
      return {
        ...line,
        baselineStartDate: baselineLine?.plannedStartDate,
        baselineFinishDate: baselineLine?.plannedFinishDate,
      };
    });
    return view;
  }

  function syncMockAvailableColumns(): void {
    const availableColumns = cloneEnterpriseColumns(enterprise);
    for (const [projectId, view] of views) {
      views.set(projectId, { ...view, availableColumns });
    }
  }

  function mockTaskArtifacts(projectId: string, lineId: string): TaskArtifacts {
    return artifactsByTask.get(validationKey(projectId, lineId)) ?? {
      rowId: lineId,
      canEditRequirements: true,
      canManageDocuments: true,
      requirements: [],
      documents: [],
      availableDocuments: [],
    };
  }
}

function cloneArtifacts(artifacts: TaskArtifacts): TaskArtifacts {
  return JSON.parse(JSON.stringify(artifacts)) as TaskArtifacts;
}

function mockEnterpriseFromViews(views: readonly CommunigramProjectView[]): EnterpriseTrees {
  const source = views[0];
  const columns = [...(source?.availableColumns ?? []), ...(source?.columns ?? [])];
  const seen = new Set<string>();
  const resources: EnterpriseActor[] = [];
  const roles: EnterpriseActor[] = [];
  for (const column of columns) {
    if (seen.has(column.id)) {
      continue;
    }
    seen.add(column.id);
    const actor: EnterpriseActor = {
      id: column.id,
      type: column.type,
      shortName: column.label,
      label: column.label,
      parentId: column.parentId,
      sequenceNumber: column.sequenceNumber,
    };
    if (column.type === "role") {
      roles.push(actor);
    } else {
      resources.push(actor);
    }
  }
  return {
    resources,
    roles,
    accessGroups: (source?.accessGroups ?? []).map((group) => ({
      id: group.id,
      name: group.name,
      parentId: group.parentId,
      sequenceNumber: group.sequenceNumber,
      members: [],
    })),
    calendars: [...(source?.calendars ?? [])],
    users: [],
    projectProfiles: [{ id: "30", name: "Project admin", isDefault: true, isSuperUser: true }],
  };
}

function applyMockMembership(
  trees: EnterpriseTrees,
  groupId: string,
  userId: string,
  profileId: string | undefined,
  mode: "add" | "update" | "remove",
): EnterpriseTrees {
  const group = trees.accessGroups.find((item) => item.id === groupId);
  const user = trees.users.find((item) => item.id === userId);
  if (!group || !user) {
    throw new Error(group ? "User was not found." : "Access group was not found.");
  }
  const profiles = trees.projectProfiles ?? [];
  const profile =
    profiles.find((item) => item.id === profileId) ??
    profiles.find((item) => item.isDefault) ??
    profiles[0];
  if (mode !== "remove" && !profile) {
    throw new Error("Create a project security profile before assigning group members.");
  }
  const members = [...(group.members ?? [])];
  const memberships = [...(user.memberships ?? [])];
  if (mode === "remove") {
    return {
      ...trees,
      accessGroups: trees.accessGroups.map((item) =>
        item.id === groupId ? { ...item, members: members.filter((member) => member.userId !== userId) } : item,
      ),
      users: trees.users.map((item) =>
        item.id === userId
          ? { ...item, memberships: memberships.filter((membership) => membership.groupId !== groupId) }
          : item,
      ),
    };
  }
  if (mode === "add" && members.some((member) => member.userId === userId)) {
    throw new Error("That user is already in this access group.");
  }
  const member: EnterpriseGroupMember = {
    userId,
    userName: user.name,
    profileId: profile?.id ?? "",
    profileName: profile?.name ?? "",
  };
  const membership: EnterpriseUserMembership = {
    groupId,
    groupName: group.name,
    profileId: profile?.id ?? "",
    profileName: profile?.name ?? "",
  };
  return {
    ...trees,
    accessGroups: trees.accessGroups.map((item) =>
      item.id === groupId
        ? {
            ...item,
            members: mode === "add" ? [...members, member] : members.map((entry) => (entry.userId === userId ? member : entry)),
          }
        : item,
    ),
    users: trees.users.map((item) =>
      item.id === userId
        ? {
            ...item,
            memberships:
              mode === "add"
                ? [...memberships, membership]
                : memberships.map((entry) => (entry.groupId === groupId ? membership : entry)),
          }
        : item,
    ),
  };
}

function mockEnterpriseActor(
  type: "resource" | "role",
  request: CreateEnterpriseActorRequest,
  existing: readonly EnterpriseActor[],
): EnterpriseActor {
  const siblings = existing.filter((item) => item.parentId === (request.parentId ?? ""));
  const sequenceNumber = siblings.reduce((max, item) => Math.max(max, item.sequenceNumber), 0) + 10;
  const shortName = (request.shortName ?? request.name).trim();
  return {
    id: `${type}:mock-${Date.now()}`,
    type,
    shortName,
    label: shortName === request.name.trim() ? shortName : `${shortName} - ${request.name.trim()}`,
    parentId: request.parentId ?? "",
    sequenceNumber,
  };
}

function applyEnterpriseActorUpdate(item: EnterpriseActor, request: UpdateEnterpriseActorRequest): EnterpriseActor {
  const shortName = request.shortName ?? item.shortName;
  const name = request.name ?? item.label;
  return {
    ...item,
    shortName,
    label: name,
    parentId: request.parentId ?? item.parentId,
    calendarId: request.calendarId ?? item.calendarId,
  };
}

function cloneEnterprise(trees: EnterpriseTrees): EnterpriseTrees {
  return JSON.parse(JSON.stringify(trees)) as EnterpriseTrees;
}

function cloneEnterpriseColumns(trees: EnterpriseTrees): CommunigramProjectView["availableColumns"] {
  return [...trees.resources, ...trees.roles].map((item) => ({
    id: item.id,
    type: item.type,
    label: item.label,
    parentId: item.parentId,
    sequenceNumber: item.sequenceNumber,
  }));
}

function cryptoRandomId(): string {
  return `00000000-0000-4000-8000-${String(Date.now()).padStart(12, "0").slice(-12)}`;
}

function mockTaskActivity(view: CommunigramProjectView, lineId: string): TaskValidationActivity {
  const currentUserColumnId = view.markers.find(
    (marker) => marker.rowId === lineId && (marker.kind === "RESPONSIBLE" || marker.kind === "PARTICIPANT"),
  )?.columnId;
  return {
    rowId: lineId,
    state: "NOT_SENT",
    requestCount: 0,
    receiverCount: view.relationships.filter((relationship) => relationship.predecessorId === lineId).length,
    acceptedCount: 0,
    changesRequestedCount: 0,
    canRequestValidation: true,
    canRestartValidation: false,
    canUpdateProgress: Boolean(currentUserColumnId),
    currentUserColumnId,
    entries: [],
  };
}

function validationKey(projectId: string, lineId: string): string {
  return `${projectId}\n${lineId}`;
}

function mockLineLabel(line: CommunigramProjectViewLine): string {
  const shortName = line.shortName.trim();
  const name = line.name.trim();
  if (!shortName) return name || line.id;
  return !name || name.toLocaleLowerCase() === shortName.toLocaleLowerCase()
    ? shortName
    : `${shortName} - ${name}`;
}

function cloneActivity(activity: TaskValidationActivity): TaskValidationActivity {
  return JSON.parse(JSON.stringify(activity)) as TaskValidationActivity;
}

function cloneTimesheet(timesheet: TaskTimesheet): TaskTimesheet {
  return JSON.parse(JSON.stringify(timesheet)) as TaskTimesheet;
}

async function requestJson<T>(fetchImpl: typeof fetch, url: string, init: RequestInit): Promise<T> {
  const response = await fetchImpl(url, init);
  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }
  return response.json() as Promise<T>;
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: unknown; message?: unknown };
    const message = typeof payload.error === "string" ? payload.error : payload.message;
    if (typeof message === "string" && message.trim()) {
      return friendlyApiErrorMessage(message);
    }
  } catch {
    // Fall through to the HTTP status line.
  }
  return `${response.status} ${response.statusText}`.trim();
}

export function friendlyApiErrorMessage(message: string): string {
  if (isRecoverableLiveSessionError(message)) {
    return "The live Communigram session expired. I opened a fresh session where possible; otherwise use Open session and try again.";
  }
  if (/relationship must be unique/i.test(message) || /arrow already exists/i.test(message)) {
    return "This arrow already exists.";
  }
  return message;
}

export function isRecoverableLiveSessionError(message: string): boolean {
  return (
    message.includes("cannot be cast to class com.communigram.impl.manager.Credential") ||
    (message.includes("LoginBean") && message.includes("getWUser")) ||
    message.includes("The Communigram is no longer available") ||
    message.includes("The live Communigram session expired")
  );
}

function messageFromUnknown(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function sessionHeaders(session: CommunigramSessionHeaders): Record<string, string> {
  return {
    "X-CG-Session-Id": session.sessionId,
    "X-CG-User-Id": session.userId,
    "X-CG-Username": session.username,
    "X-CG-Database": session.database,
    "X-CG-Client-Base-Url": session.clientBaseUrl,
  };
}

function segment(value: string): string {
  return encodeURIComponent(value);
}

function mockPlanningDate(value: string, hour: number): string {
  return `${value}T${String(hour).padStart(2, "0")}:00:00.000Z`;
}

function cloneView(view: CommunigramProjectView): CommunigramProjectView {
  return JSON.parse(JSON.stringify(view)) as CommunigramProjectView;
}

function nextSequenceNumber(parentId: string, lines: readonly CommunigramProjectViewLine[]): number {
  const siblings = lines.filter((line) => line.parentId === parentId);
  return siblings.reduce((max, line) => Math.max(max, line.sequenceNumber), 0) + 10;
}

function descendantLineIds(parentId: string, lines: readonly CommunigramProjectViewLine[]): Set<string> {
  const result = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const line of lines) {
      if (!result.has(line.id) && (line.parentId === parentId || result.has(line.parentId))) {
        result.add(line.id);
        changed = true;
      }
    }
  }
  return result;
}

function defaultShortName(type: CreateLineRequest["type"]): string {
  return type === "wbs" ? "WBS" : type === "milestone" ? "MS" : "TASK";
}

function defaultName(type: CreateLineRequest["type"]): string {
  return type === "wbs" ? "New WBS" : type === "milestone" ? "New milestone" : "New task";
}

function moveMockLine(view: CommunigramProjectView, lineId: string, request: MoveLineRequest): CommunigramProjectView {
  const target = view.lines.find((line) => line.id === lineId);
  if (!target) {
    throw new Error("Line was not found.");
  }
  const siblings = orderedSiblings(view.lines, request.parentId).filter((line) => line.id !== lineId);
  const insertionIndex = request.previousSiblingId
    ? Math.max(0, siblings.findIndex((line) => line.id === request.previousSiblingId) + 1)
    : 0;
  siblings.splice(insertionIndex, 0, target);
  const sequenceById = new Map(siblings.map((line, index) => [line.id, (index + 1) * 10]));
  return {
    ...view,
    lines: view.lines.map((line) =>
      line.id === lineId
        ? { ...line, parentId: request.parentId, sequenceNumber: sequenceById.get(line.id) ?? line.sequenceNumber }
        : line.parentId === request.parentId && sequenceById.has(line.id)
          ? { ...line, sequenceNumber: sequenceById.get(line.id) ?? line.sequenceNumber }
          : line,
    ),
  };
}

function copyMockLine(view: CommunigramProjectView, lineId: string, request: CopyLineRequest): CommunigramProjectView {
  const source = view.lines.find((line) => line.id === lineId);
  if (!source) {
    throw new Error("Line was not found.");
  }
  const copiedIds = new Map<string, string>();
  const stamp = Date.now();
  const copies: CommunigramProjectViewLine[] = [];
  const copyBranch = (sourceLine: CommunigramProjectViewLine, parentId: string): void => {
    const copyId = `mock-copy-${stamp}-${copiedIds.size}`;
    copiedIds.set(sourceLine.id, copyId);
    copies.push({ ...sourceLine, id: copyId, parentId });
    orderedSiblings(view.lines, sourceLine.id).forEach((child) => copyBranch(child, copyId));
  };
  copyBranch(source, request.parentId);
  const copiedView = { ...view, lines: [...view.lines, ...copies] };
  return moveMockLine(copiedView, copies[0].id, request);
}

function convertMockTaskToWbs(view: CommunigramProjectView, lineId: string): CommunigramProjectView {
  const source = view.lines.find((line) => line.id === lineId);
  if (!source || source.type !== "task" || source.milestone) {
    throw new Error("Only a regular task can be converted to a WBS.");
  }
  const wbsId = `mock-wbs-${Date.now()}`;
  const wbs: CommunigramProjectViewLine = {
    ...source,
    id: wbsId,
    type: "wbs",
    milestone: false,
    duration: 0,
  };
  return {
    ...view,
    lines: [...view.lines.map((line) => (line.id === lineId ? { ...line, parentId: wbsId, sequenceNumber: 10 } : line)), wbs],
  };
}

function orderedSiblings(
  lines: readonly CommunigramProjectViewLine[],
  parentId: string,
): CommunigramProjectViewLine[] {
  return lines
    .map((line, sourceIndex) => ({ line, sourceIndex }))
    .filter(({ line }) => line.parentId === parentId)
    .sort((left, right) => left.line.sequenceNumber - right.line.sequenceNumber || left.sourceIndex - right.sourceIndex)
    .map(({ line }) => line);
}
