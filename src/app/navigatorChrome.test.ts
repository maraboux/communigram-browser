import { describe, expect, it } from "vitest";

import {
  NAVIGATOR_COLLAPSED_STORAGE_KEY,
  readNavigatorCollapsed,
  resolveNavigatorChromeMode,
  writeNavigatorCollapsed,
} from "./navigatorChrome";

describe("resolveNavigatorChromeMode", () => {
  it("uses the new bookend navigator by default", () => {
    expect(resolveNavigatorChromeMode("")).toBe("bookend");
    expect(resolveNavigatorChromeMode("?live=1&projectId=20")).toBe("bookend");
  });

  it("keeps the previous left panel available as a fallback", () => {
    expect(resolveNavigatorChromeMode("?leftUi=classic")).toBe("classic");
    expect(resolveNavigatorChromeMode("?ui=gantt-polish-20260604&leftUi=legacy")).toBe("classic");
  });
});

describe("navigator collapsed preference", () => {
  it("defaults to open when nothing is stored", () => {
    const storage = { getItem: () => null, setItem: () => undefined };
    expect(readNavigatorCollapsed(storage)).toBe(false);
  });

  it("reads a stored collapsed state", () => {
    const storage = { getItem: () => "1", setItem: () => undefined };
    expect(readNavigatorCollapsed(storage)).toBe(true);
  });

  it("writes the collapsed preference", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };
    writeNavigatorCollapsed(storage, true);
    expect(values.get(NAVIGATOR_COLLAPSED_STORAGE_KEY)).toBe("1");
    expect(readNavigatorCollapsed(storage)).toBe(true);
    writeNavigatorCollapsed(storage, false);
    expect(readNavigatorCollapsed(storage)).toBe(false);
  });
});
