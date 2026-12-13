export type NavigatorChromeMode = "bookend" | "classic";

export const NAVIGATOR_COLLAPSED_STORAGE_KEY = "communigram.navigatorCollapsed";

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function resolveNavigatorChromeMode(search: string): NavigatorChromeMode {
  const query = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const leftUi = (query.get("leftUi") ?? "").trim().toLowerCase();
  const ui = (query.get("ui") ?? "").trim().toLowerCase();

  if (leftUi === "classic" || leftUi === "legacy") {
    return "classic";
  }
  if (ui.includes("classic-left") || ui.includes("legacy-left")) {
    return "classic";
  }
  return "bookend";
}

export function readNavigatorCollapsed(storage: StorageLike, fallback = false): boolean {
  try {
    const raw = storage.getItem(NAVIGATOR_COLLAPSED_STORAGE_KEY);
    if (raw === "1" || raw === "true") {
      return true;
    }
    if (raw === "0" || raw === "false") {
      return false;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function writeNavigatorCollapsed(storage: StorageLike, collapsed: boolean): void {
  try {
    storage.setItem(NAVIGATOR_COLLAPSED_STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    // Navigator visibility is a preference; storage failure must not block the workspace.
  }
}
