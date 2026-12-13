import type { TaskActivityEntry, TaskValidationActivity, TaskValidationState } from "../domain/taskValidation";

export function validationStateLabel(state: TaskValidationState): string {
  switch (state) {
    case "PENDING":
      return "Awaiting decisions";
    case "APPROVED":
      return "Accepted";
    case "CHANGES_REQUESTED":
      return "Changes requested";
    case "NOT_SENT":
      return "Not sent";
  }
}

export function validationProgress(activity: TaskValidationActivity): string {
  if (activity.receiverCount === 0) {
    return "No receiver tasks";
  }
  if (activity.state === "NOT_SENT") {
    return `${activity.receiverCount} ${activity.receiverCount === 1 ? "receiver" : "receivers"}`;
  }
  const decided = activity.acceptedCount + activity.changesRequestedCount;
  return `${decided} of ${activity.receiverCount} decided`;
}

export function activityEntryLabel(entry: TaskActivityEntry): string {
  if (entry.type === "REQUEST") {
    return "Sent for validation";
  }
  if (entry.type === "INITIATOR_FEEDBACK") {
    return entry.status === "APPROVED" ? "Initiator accepted" : "Initiator feedback";
  }
  if (entry.type === "DECISION") {
    if (entry.status === "APPROVED") {
      return "Receiver accepted";
    }
    if (entry.status === "CHANGES_REQUESTED") {
      return "Receiver requested changes";
    }
    return "Awaiting receiver";
  }
  return entry.status === "NONE" ? "Progress update" : `Progress · ${entry.status.toLowerCase()}`;
}
