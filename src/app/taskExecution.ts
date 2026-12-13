import type { UpdateTaskExecutionRequest } from "../api/communigramApi";
import type { CommunigramEditableLineField } from "../domain/communigramProjectView";

export type TaskExecutionStatus = "NOT_STARTED" | "STARTED" | "COMPLETED";

export const taskExecutionStatusOptions: ReadonlyArray<{
  value: TaskExecutionStatus;
  label: string;
  hint: string;
}> = [
  { value: "NOT_STARTED", label: "Not started", hint: "Work has not begun" },
  { value: "STARTED", label: "In progress", hint: "Work is underway" },
  { value: "COMPLETED", label: "Completed", hint: "The activity is finished" },
];

export function normalizedTaskExecutionStatus(value: string | undefined): TaskExecutionStatus {
  const normalized = value?.trim().toUpperCase().replaceAll(" ", "_");
  if (normalized === "STARTED" || normalized === "IN_PROGRESS") {
    return "STARTED";
  }
  if (normalized === "COMPLETED" || normalized === "COMPLETE") {
    return "COMPLETED";
  }
  return "NOT_STARTED";
}

export interface TaskExecutionFormValues {
  status: string;
  expectedFinishDate: string;
  remainingDuration: string;
  atCompleteDuration: string;
}

export function taskExecutionUpdate(
  values: TaskExecutionFormValues,
  editableFields: readonly CommunigramEditableLineField[],
): UpdateTaskExecutionRequest {
  const editable = new Set(editableFields);
  const request: UpdateTaskExecutionRequest = {};
  if (editable.has("status")) {
    request.status = normalizedTaskExecutionStatus(values.status);
  }
  if (editable.has("expectedFinishDate")) {
    request.expectedFinishDate = values.expectedFinishDate;
  }
  if (editable.has("remainingDuration")) {
    request.remainingDuration = durationValue(values.remainingDuration, "Remaining duration");
  }
  if (editable.has("atCompleteDuration")) {
    request.atCompleteDuration = durationValue(values.atCompleteDuration, "Estimate at completion");
  }
  return request;
}

function durationValue(value: string, label: string): number {
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0) {
    throw new Error(`${label} must be zero or greater.`);
  }
  return result;
}
