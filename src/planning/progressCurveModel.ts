import type { CommunigramProjectView, CommunigramProjectViewLine } from "../domain/communigramProjectView";
import type { GanttModel, GanttRow } from "./ganttModel";

export type ProgressCurveSeriesKind = "baseline" | "planned" | "actual";

export interface ProgressCurvePoint {
  day: number;
  date?: string;
  cumulativeWeight: number;
  percent: number;
  taskIds: readonly string[];
  taskLabels: readonly string[];
}

export interface ProgressCurveSeries {
  kind: ProgressCurveSeriesKind;
  label: string;
  points: readonly ProgressCurvePoint[];
}

export interface ProjectProgressCurveModel {
  projectLabel: string;
  startDate?: string;
  totalDuration: number;
  totalWeight: number;
  taskCount: number;
  weightedTaskCount: number;
  completedTaskCount: number;
  actualPercent: number;
  plannedPercentToday: number;
  variancePercent: number;
  todayDay?: number;
  series: readonly ProgressCurveSeries[];
}

interface ProgressTask {
  id: string;
  label: string;
  weight: number;
  hasClassicWeight: boolean;
  ganttFinish: number;
  plannedFinish?: Date;
  baselineFinish?: Date;
  actualFinish?: Date;
}

interface CurveEvent {
  task: ProgressTask;
  date?: Date;
  day: number;
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function buildProjectProgressCurveModel(
  view: CommunigramProjectView,
  gantt: GanttModel,
  today: Date = new Date(),
): ProjectProgressCurveModel {
  const ganttRows = new Map(gantt.rows.map((row) => [row.id, row]));
  const lines = view.lines.filter((line) => line.type === "task");
  const origin = curveOrigin(lines);
  const tasks = lines.map((line) => progressTask(line, ganttRows.get(line.id)));
  const totalWeight = tasks.reduce((sum, task) => sum + task.weight, 0);

  const planned = buildSeries("planned", "Current plan", tasks, totalWeight, origin);
  const baseline = buildSeries("baseline", "Baseline", tasks, totalWeight, origin);
  const actual = buildSeries("actual", "Actual", tasks, totalWeight, origin);
  const maximumDay = Math.max(
    gantt.totalDuration,
    ...planned.points.map((point) => point.day),
    ...baseline.points.map((point) => point.day),
    ...actual.points.map((point) => point.day),
  );
  const todayDay = origin ? daysBetween(origin, today) : undefined;
  const actualPercent = lastPercent(actual);
  const plannedPercentToday = todayDay === undefined ? lastPercent(planned) : percentAt(planned, todayDay);

  return {
    projectLabel: [view.project.shortName, view.project.name].filter(Boolean).join(" - "),
    startDate: origin ? isoDate(origin) : undefined,
    totalDuration: Math.max(1, Math.ceil(maximumDay)),
    totalWeight,
    taskCount: tasks.length,
    weightedTaskCount: tasks.filter((task) => task.hasClassicWeight).length,
    completedTaskCount: tasks.filter((task) => task.actualFinish).length,
    actualPercent,
    plannedPercentToday,
    variancePercent: actualPercent - plannedPercentToday,
    todayDay,
    series: [baseline, planned, actual],
  };
}

function progressTask(line: CommunigramProjectViewLine, ganttRow: GanttRow | undefined): ProgressTask {
  const riskWeight = positiveNumber(line.riskWeight);
  const necessityWeight = positiveNumber(line.necessityWeight);
  return {
    id: line.id,
    label: [line.shortName, line.name].filter(Boolean).join(" - ") || line.id,
    weight: riskWeight && necessityWeight ? riskWeight * necessityWeight : 1,
    hasClassicWeight: Boolean(riskWeight && necessityWeight),
    ganttFinish: Math.max(0, ganttRow?.finish ?? 0),
    plannedFinish: parsedDate(line.plannedFinishDate),
    baselineFinish: parsedDate(line.baselineFinishDate),
    actualFinish: parsedDate(line.actualFinishDate),
  };
}

function buildSeries(
  kind: ProgressCurveSeriesKind,
  label: string,
  tasks: readonly ProgressTask[],
  totalWeight: number,
  origin: Date | undefined,
): ProgressCurveSeries {
  const events = tasks
    .map((task) => curveEvent(task, kind, origin))
    .filter((event): event is CurveEvent => event !== undefined)
    .sort((left, right) => left.day - right.day || left.task.label.localeCompare(right.task.label));
  const grouped = new Map<number, CurveEvent[]>();
  for (const event of events) {
    const day = roundedDay(event.day);
    const group = grouped.get(day) ?? [];
    group.push(event);
    grouped.set(day, group);
  }

  let cumulativeWeight = 0;
  const points = [...grouped.entries()].map(([day, group]) => {
    cumulativeWeight += group.reduce((sum, event) => sum + event.task.weight, 0);
    const date = group.find((event) => event.date)?.date;
    return {
      day,
      date: date ? isoDate(date) : origin ? isoDate(addDays(origin, day)) : undefined,
      cumulativeWeight,
      percent: totalWeight > 0 ? (cumulativeWeight / totalWeight) * 100 : 0,
      taskIds: group.map((event) => event.task.id),
      taskLabels: group.map((event) => event.task.label),
    };
  });
  return { kind, label, points };
}

function curveEvent(
  task: ProgressTask,
  kind: ProgressCurveSeriesKind,
  origin: Date | undefined,
): CurveEvent | undefined {
  const date = kind === "baseline" ? task.baselineFinish : kind === "actual" ? task.actualFinish : task.plannedFinish;
  if (kind !== "planned" && !date) {
    return undefined;
  }
  return {
    task,
    date,
    day: date && origin ? Math.max(0, daysBetween(origin, date)) : task.ganttFinish,
  };
}

function curveOrigin(lines: readonly CommunigramProjectViewLine[]): Date | undefined {
  const dates = lines.flatMap((line) =>
    [line.baselineStartDate, line.plannedStartDate, line.startDate, line.actualStartDate]
      .map(parsedDate)
      .filter((date): date is Date => Boolean(date)),
  );
  if (dates.length) {
    return new Date(Math.min(...dates.map((date) => date.getTime())));
  }
  const finishDates = lines.flatMap((line) =>
    [line.baselineFinishDate, line.plannedFinishDate, line.actualFinishDate]
      .map(parsedDate)
      .filter((date): date is Date => Boolean(date)),
  );
  return finishDates.length ? new Date(Math.min(...finishDates.map((date) => date.getTime()))) : undefined;
}

function percentAt(series: ProgressCurveSeries, day: number): number {
  let percent = 0;
  for (const point of series.points) {
    if (point.day > day) {
      break;
    }
    percent = point.percent;
  }
  return percent;
}

function lastPercent(series: ProgressCurveSeries): number {
  return series.points.at(-1)?.percent ?? 0;
}

function parsedDate(value: string | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

function daysBetween(start: Date, finish: Date): number {
  return (finish.getTime() - start.getTime()) / DAY_IN_MS;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_IN_MS);
}

function roundedDay(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function positiveNumber(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}
