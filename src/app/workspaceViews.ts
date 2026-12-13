import type { StoredMatrixViewPreferences } from "./matrixView";

export type StoredPlanningViewMode = "timeline" | "resources" | "workload" | "progress";

export interface NamedWorkspaceView {
  id: string;
  name: string;
  updatedAt: string;
  primary: StoredMatrixViewPreferences;
  secondary?: StoredMatrixViewPreferences;
  planning: {
    open: boolean;
    width: number;
    mode: StoredPlanningViewMode;
    ganttZoom: number;
    ganttFit: boolean;
  };
  navigatorCollapsed: boolean;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readNamedWorkspaceViews(
  storage: StorageLike,
  primaryProjectId: string,
  secondaryProjectId?: string,
): NamedWorkspaceView[] {
  try {
    const raw = storage.getItem(namedViewsStorageKey(primaryProjectId, secondaryProjectId));
    const values = raw ? JSON.parse(raw) : [];
    return Array.isArray(values) ? values.flatMap(parseNamedWorkspaceView).slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function writeNamedWorkspaceViews(
  storage: StorageLike,
  primaryProjectId: string,
  secondaryProjectId: string | undefined,
  views: readonly NamedWorkspaceView[],
): void {
  try {
    storage.setItem(namedViewsStorageKey(primaryProjectId, secondaryProjectId), JSON.stringify(views.slice(0, 20)));
  } catch {
    // Named views are an enhancement; storage failure must not interrupt matrix work.
  }
}

export function upsertNamedWorkspaceView(
  views: readonly NamedWorkspaceView[],
  next: NamedWorkspaceView,
): NamedWorkspaceView[] {
  const matching = views.find((view) => view.name.trim().toLocaleLowerCase() === next.name.trim().toLocaleLowerCase());
  const saved = matching ? { ...next, id: matching.id } : next;
  return [saved, ...views.filter((view) => view.id !== saved.id && view.id !== matching?.id)].slice(0, 20);
}

export function deleteNamedWorkspaceView(
  views: readonly NamedWorkspaceView[],
  viewId: string,
): NamedWorkspaceView[] {
  return views.filter((view) => view.id !== viewId);
}

export function namedViewsStorageKey(primaryProjectId: string, secondaryProjectId?: string): string {
  return `communigram.named-views.${primaryProjectId}${secondaryProjectId ? `.${secondaryProjectId}` : ""}`;
}

function parseNamedWorkspaceView(value: unknown): NamedWorkspaceView[] {
  if (!value || typeof value !== "object") return [];
  const candidate = value as Partial<NamedWorkspaceView>;
  const primary = parseMatrixPreferences(candidate.primary);
  const planning = candidate.planning && typeof candidate.planning === "object" ? candidate.planning : undefined;
  const name = typeof candidate.name === "string" ? candidate.name.trim() : "";
  if (!name || typeof candidate.id !== "string" || !primary || !planning) return [];
  const mode = planning.mode;
  if (mode !== "timeline" && mode !== "resources" && mode !== "workload" && mode !== "progress") return [];
  return [{
    id: candidate.id,
    name,
    updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : "",
    primary,
    secondary: parseMatrixPreferences(candidate.secondary),
    planning: {
      open: Boolean(planning.open),
      width: finiteNumber(planning.width, 520),
      mode,
      ganttZoom: finiteNumber(planning.ganttZoom, 1),
      ganttFit: Boolean(planning.ganttFit),
    },
    navigatorCollapsed: Boolean(candidate.navigatorCollapsed),
  }];
}

function parseMatrixPreferences(value: unknown): StoredMatrixViewPreferences | undefined {
  if (!value || typeof value !== "object") return undefined;
  const candidate = value as Partial<StoredMatrixViewPreferences>;
  const scope = candidate.rowScope;
  if (scope !== "all" && scope !== "my-work" && scope !== "critical" && scope !== "gates" && scope !== "attention") {
    return undefined;
  }
  return {
    rowScope: scope,
    hiddenColumnIds: stringArray(candidate.hiddenColumnIds),
    collapsedRowIds: stringArray(candidate.collapsedRowIds),
    collapsedColumnIds: stringArray(candidate.collapsedColumnIds),
  };
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
