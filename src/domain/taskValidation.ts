import type { CommunigramProjectView } from "./communigramProjectView";

export type TaskValidationState = "NOT_SENT" | "PENDING" | "APPROVED" | "CHANGES_REQUESTED";

export type TaskActivityEntryType = "REQUEST" | "DECISION" | "PROGRESS" | "INITIATOR_FEEDBACK";

export interface TaskActivityEntry {
  id: string;
  type: TaskActivityEntryType;
  status: string;
  date?: string;
  actorColumnId?: string;
  relationshipId?: string;
  message: string;
}

export type TaskValidationDecision = "APPROVED" | "CHANGES_REQUESTED";

export type TaskProgressStatus = "BLUE" | "GREEN" | "YELLOW" | "RED" | "RED_CROSS" | "NONE";

export interface TaskValidationReceiverAction {
  relationshipId: string;
  successorRowId: string;
  successorLabel: string;
  status: "PENDING" | TaskValidationDecision;
  canRespond: boolean;
}

export interface TaskValidationActivity {
  rowId: string;
  state: TaskValidationState;
  requestCount: number;
  receiverCount: number;
  acceptedCount: number;
  changesRequestedCount: number;
  canRequestValidation: boolean;
  canRestartValidation: boolean;
  canUpdateProgress?: boolean;
  currentUserColumnId?: string;
  latestRequestedAt?: string;
  receiverActions?: TaskValidationReceiverAction[];
  entries: TaskActivityEntry[];
}

export interface TaskValidationWriteResult {
  view: CommunigramProjectView;
  activity: TaskValidationActivity;
}

export type TaskProgressWriteResult = TaskValidationWriteResult;
