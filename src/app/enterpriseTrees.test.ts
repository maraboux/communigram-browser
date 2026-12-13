import { describe, expect, it } from "vitest";

import {
  flattenEnterpriseTree,
  isJackrabbitDocumentLocation,
  resourceLinkOptions,
  storedBrowserFileId,
} from "./enterpriseTrees";

describe("flattenEnterpriseTree", () => {
  it("orders children under parents and keeps sequence", () => {
    const rows = flattenEnterpriseTree([
      { id: "resource:2", parentId: "resource:1", sequenceNumber: 20 },
      { id: "resource:1", parentId: "", sequenceNumber: 10 },
      { id: "resource:3", parentId: "resource:1", sequenceNumber: 10 },
    ]);

    expect(rows.map((row) => row.item.id)).toEqual(["resource:1", "resource:3", "resource:2"]);
    expect(rows.map((row) => row.depth)).toEqual([0, 1, 1]);
  });
});

describe("storedBrowserFileId", () => {
  it("reads the uploaded file id from a browser-api location", () => {
    expect(storedBrowserFileId("/communigram/browser-api/files/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")).toBe(
      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    );
    expect(storedBrowserFileId("https://example.com/notes.pdf")).toBeUndefined();
  });

  it("recognizes Jackrabbit document locations", () => {
    expect(isJackrabbitDocumentLocation("http://internal/?id=/browser-project-30/spec.pdf")).toBe(true);
    expect(isJackrabbitDocumentLocation("https://example.com/notes.pdf")).toBe(false);
  });
});

describe("resourceLinkOptions", () => {
  it("disables resources already linked to another user", () => {
    const options = resourceLinkOptions(
      [
        { id: "25", name: "admin", email: "", resourceId: "resource:10", resourceLabel: "admin" },
        { id: "10", name: "Browser Link User", email: "", resourceId: "resource:20", resourceLabel: "eng" },
      ],
      [
        { id: "resource:10", type: "resource", shortName: "admin", label: "admin", parentId: "", sequenceNumber: 10 },
        { id: "resource:20", type: "resource", shortName: "eng", label: "eng", parentId: "", sequenceNumber: 20 },
        { id: "resource:30", type: "resource", shortName: "ops", label: "ops", parentId: "", sequenceNumber: 30 },
      ],
      "25",
    );

    expect(options.find((item) => item.id === "resource:10")).toMatchObject({ disabled: false, takenBy: "" });
    expect(options.find((item) => item.id === "resource:20")).toMatchObject({
      disabled: true,
      takenBy: "Browser Link User",
    });
    expect(options.find((item) => item.id === "resource:30")).toMatchObject({ disabled: false });
  });
});
