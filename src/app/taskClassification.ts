import type { CommunigramProjectViewLine, CommunigramTaskType } from "../domain/communigramProjectView";

export const taskTypeOptions: readonly { value: CommunigramTaskType; label: string }[] = [
  { value: "STANDARD", label: "Task" },
  { value: "FINISH_MILESTONE", label: "Decision gate" },
];

export function normalizedTaskType(line: Pick<CommunigramProjectViewLine, "milestone" | "taskType">): CommunigramTaskType {
  return line.taskType === "FINISH_MILESTONE" || line.milestone ? "FINISH_MILESTONE" : "STANDARD";
}

export function taskTypeConfirmation(taskType: CommunigramTaskType): string {
  return taskType === "FINISH_MILESTONE"
    ? "Convert this task to a decision gate? Its duration becomes zero. Communigram permits at most one resource assignment, which becomes the gate owner."
    : "Convert this decision gate to a task? Its owner becomes the task's initial resource assignment.";
}
