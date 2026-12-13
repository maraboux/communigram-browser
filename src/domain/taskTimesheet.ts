import type { CommunigramProjectView } from "./communigramProjectView";

export type TaskTimesheetStatus = "DRAFT" | "SUBMITTED" | "ACCEPTED" | "REFUSED";

export interface TaskTimesheetEntry {
  id: string;
  date: string;
  amount: number;
  status: TaskTimesheetStatus;
}

export interface TaskTimesheet {
  rowId: string;
  columnId: string;
  canLogTime: boolean;
  entries: TaskTimesheetEntry[];
}

export interface TaskTimesheetWriteResult {
  view: CommunigramProjectView;
  timesheet: TaskTimesheet;
}

export interface CreateTaskTimesheetEntryRequest {
  date: string;
  amount: number;
}

export interface UpdateTaskTimesheetEntryRequest {
  amount: number;
}
