import type {
  CommunigramConstraintType,
  CommunigramEditableLineField,
  CommunigramProjectViewLine,
  CommunigramTaskDurationType,
  CommunigramTaskLevelingPriority,
  CommunigramTaskNecessityLevel,
  CommunigramTaskRiskLevel,
} from "../domain/communigramProjectView";

export interface ConstraintOption {
  value: CommunigramConstraintType;
  label: string;
  needsDate: boolean;
}

export const constraintOptions: readonly ConstraintOption[] = [
  { value: "CS_NULL", label: "As soon as possible", needsDate: false },
  { value: "CS_ALAP", label: "As late as possible", needsDate: false },
  { value: "CS_SOA", label: "Start on or after", needsDate: true },
  { value: "CS_SOB", label: "Start on or before", needsDate: true },
  { value: "CS_SO", label: "Start on", needsDate: true },
  { value: "CS_FOA", label: "Finish on or after", needsDate: true },
  { value: "CS_FOB", label: "Finish on or before", needsDate: true },
  { value: "CS_FO", label: "Finish on", needsDate: true },
  { value: "CS_MANDSTART", label: "Must start on", needsDate: true },
  { value: "CS_MANDFIN", label: "Must finish on", needsDate: true },
];

export const riskOptions: readonly { value: CommunigramTaskRiskLevel; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "NORMAL", label: "Normal" },
  { value: "HIGH", label: "High" },
];

export const necessityOptions: readonly { value: CommunigramTaskNecessityLevel; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "NORMAL", label: "Normal" },
  { value: "HIGH", label: "High" },
];

export const levelingPriorityOptions: readonly { value: CommunigramTaskLevelingPriority; label: string }[] = [
  { value: "LOWEST", label: "Lowest" },
  { value: "LOW", label: "Low" },
  { value: "NORMAL", label: "Normal" },
  { value: "HIGH", label: "High" },
  { value: "TOP", label: "Top" },
];

export const durationTypeOptions: readonly {
  value: CommunigramTaskDurationType;
  label: string;
  description: string;
}[] = [
  {
    value: "FD_FDAU",
    label: "Fixed duration & effort",
    description: "Duration and total effort stay fixed when assignments change.",
  },
  {
    value: "FD_FDAUPT",
    label: "Fixed duration & rate",
    description: "Duration and each assignment's work rate stay fixed.",
  },
  {
    value: "FD_FU",
    label: "Fixed effort",
    description: "Total effort stays fixed; added resources can shorten the task.",
  },
  {
    value: "FD_FUPT",
    label: "Fixed rate",
    description: "Assignment work rates stay fixed while effort follows duration.",
  },
];

export interface TaskPlanningFormValues {
  duration: string;
  durationType: string;
  plannedStartDate: string;
  plannedFinishDate: string;
  constraintType: string;
  constraintDate: string;
  riskLevel: string;
  necessityLevel: string;
  levelingPriority: string;
  calendarId: string;
  initiatorColumnId: string;
}

export type TaskPlanningUpdate = Partial<
  Pick<
    CommunigramProjectViewLine,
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
  >
>;

const planningFields: readonly CommunigramEditableLineField[] = [
  "duration",
  "durationType",
  "plannedStartDate",
  "plannedFinishDate",
  "constraintType",
  "constraintDate",
  "riskLevel",
  "necessityLevel",
  "levelingPriority",
  "calendarId",
  "initiatorColumnId",
];

export function hasPlanningAccess(editFields: readonly CommunigramEditableLineField[]): boolean {
  return planningFields.some((field) => editFields.includes(field));
}

export function constraintRequiresDate(value: string | undefined): boolean {
  return constraintOptions.some((option) => option.value === value && option.needsDate);
}

export function normalizedConstraintType(value: string | undefined): CommunigramConstraintType {
  return constraintOptions.some((option) => option.value === value)
    ? (value as CommunigramConstraintType)
    : "CS_NULL";
}

export function normalizedRiskLevel(value: string | undefined): CommunigramTaskRiskLevel {
  return riskOptions.some((option) => option.value === value) ? (value as CommunigramTaskRiskLevel) : "NORMAL";
}

export function normalizedNecessityLevel(value: string | undefined): CommunigramTaskNecessityLevel {
  return necessityOptions.some((option) => option.value === value)
    ? (value as CommunigramTaskNecessityLevel)
    : "NORMAL";
}

export function normalizedLevelingPriority(value: string | undefined): CommunigramTaskLevelingPriority {
  return levelingPriorityOptions.some((option) => option.value === value)
    ? (value as CommunigramTaskLevelingPriority)
    : "NORMAL";
}

export function normalizedDurationType(value: string | undefined): CommunigramTaskDurationType {
  return durationTypeOptions.some((option) => option.value === value)
    ? (value as CommunigramTaskDurationType)
    : "FD_FDAUPT";
}

export function dateInputValue(value: string | undefined): string {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : "";
}

export function taskPlanningUpdate(
  values: TaskPlanningFormValues,
  editFields: readonly CommunigramEditableLineField[],
): TaskPlanningUpdate {
  const result: TaskPlanningUpdate = {};
  if (editFields.includes("duration")) {
    const duration = Number(values.duration);
    result.duration = Number.isFinite(duration) ? Math.max(0, duration) : 0;
  }
  if (editFields.includes("durationType")) {
    result.durationType = normalizedDurationType(values.durationType);
  }
  if (editFields.includes("plannedStartDate")) {
    result.plannedStartDate = values.plannedStartDate;
  }
  if (editFields.includes("plannedFinishDate")) {
    result.plannedFinishDate = values.plannedFinishDate;
  }
  if (editFields.includes("constraintType")) {
    result.constraintType = normalizedConstraintType(values.constraintType);
  }
  if (editFields.includes("constraintDate")) {
    result.constraintDate = constraintRequiresDate(values.constraintType) ? values.constraintDate : "";
  }
  if (editFields.includes("riskLevel")) {
    result.riskLevel = normalizedRiskLevel(values.riskLevel);
  }
  if (editFields.includes("necessityLevel")) {
    result.necessityLevel = normalizedNecessityLevel(values.necessityLevel);
  }
  if (editFields.includes("levelingPriority")) {
    result.levelingPriority = normalizedLevelingPriority(values.levelingPriority);
  }
  if (editFields.includes("calendarId") && values.calendarId) {
    result.calendarId = values.calendarId;
  }
  if (editFields.includes("initiatorColumnId") && values.initiatorColumnId.startsWith("resource:")) {
    result.initiatorColumnId = values.initiatorColumnId;
  }
  return result;
}

export function omitUnchangedTaskSetup(
  update: TaskPlanningUpdate,
  line: Pick<CommunigramProjectViewLine, "durationType" | "initiatorColumnId">,
  effectiveCalendarId: string,
): TaskPlanningUpdate {
  const result = { ...update };
  if (result.calendarId === effectiveCalendarId) {
    delete result.calendarId;
  }
  if (result.initiatorColumnId === line.initiatorColumnId) {
    delete result.initiatorColumnId;
  }
  if (result.durationType === normalizedDurationType(line.durationType)) {
    delete result.durationType;
  }
  return result;
}

export function formatPlanningDate(value: string | undefined): string {
  if (!value) {
    return "Not set";
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return "Not set";
  }
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export function formatFloatHours(value: number | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "Not calculated";
  }
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} h`;
}
