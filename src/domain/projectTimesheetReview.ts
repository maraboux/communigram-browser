import type { CommunigramProjectView } from "./communigramProjectView";

export type ProjectTimesheetReviewStatus = "SUBMITTED" | "ACCEPTED" | "REFUSED";
export type ProjectTimesheetDecision = "ACCEPTED" | "REFUSED";

export interface ProjectTimesheetReviewEntry {
  id: string;
  date: string;
  amount: number;
  status: ProjectTimesheetReviewStatus;
  rowId: string;
  rowLabel: string;
  columnId: string;
  columnLabel: string;
  participantId: string;
  reviewedByColumnId?: string;
  reviewedByLabel?: string;
}

export interface ProjectTimesheetReview {
  projectId: string;
  canReview: boolean;
  entries: ProjectTimesheetReviewEntry[];
}

export interface ProjectTimesheetReviewWriteResult {
  view: CommunigramProjectView;
  review: ProjectTimesheetReview;
}
