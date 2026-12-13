import { describe, expect, it } from "vitest";

import { classicMarkerMenuChoices } from "./markerMenu";

describe("classicMarkerMenuChoices", () => {
  it("offers only responsible and nothing for project and WBS rows", () => {
    expect(classicMarkerMenuChoices({ isProjectRow: true })).toEqual(["OWNER", "NOTHING"]);
    expect(classicMarkerMenuChoices({ line: { type: "wbs", milestone: false } })).toEqual(["OWNER", "NOTHING"]);
  });

  it("offers responsible, participant, informed, and nothing for regular task rows", () => {
    expect(classicMarkerMenuChoices({ line: { type: "task", milestone: false } })).toEqual([
      "OWNER",
      "PARTICIPANT",
      "INFORMED",
      "NOTHING",
    ]);
  });

  it("omits participant for milestone rows", () => {
    expect(classicMarkerMenuChoices({ line: { type: "task", milestone: true } })).toEqual([
      "OWNER",
      "INFORMED",
      "NOTHING",
    ]);
  });
});
