const DAY_MS = 24 * 60 * 60 * 1000;

export function parsedTimelineDate(value: string | Date | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

export function addTimelineDays(origin: Date, days: number): Date {
  return new Date(origin.getTime() + days * DAY_MS);
}

export function daysFromOrigin(origin: Date, value: Date): number {
  return (value.getTime() - origin.getTime()) / DAY_MS;
}

export function isWeekendDay(origin: Date | undefined, day: number): boolean {
  if (!origin) {
    return false;
  }
  const weekday = addTimelineDays(origin, day).getUTCDay();
  return weekday === 0 || weekday === 6;
}

export function formatTimelineTick(
  origin: Date | undefined,
  day: number,
  dayWidth: number,
): string {
  if (!origin) {
    return `D${formatDayNumber(day)}`;
  }
  const date = addTimelineDays(origin, day);
  if (dayWidth >= 16) {
    return formatUtcDay(date);
  }
  if (dayWidth >= 7) {
    return formatUtcShort(date);
  }
  return formatUtcMonth(date);
}

export function formatTimelineDate(origin: Date | undefined, day: number): string {
  if (!origin) {
    return `D${formatDayNumber(day)}`;
  }
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(addTimelineDays(origin, day));
}

export function formatUtcMonth(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short" }).format(date);
}

export function formatUtcDay(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }).format(date);
}

export function formatUtcShort(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }).format(date);
}

export function monthStartDay(origin: Date, day: number): number {
  const date = addTimelineDays(origin, day);
  return day - (date.getUTCDate() - 1);
}

function formatDayNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
