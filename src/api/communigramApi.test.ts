import { describe, expect, it, vi } from "vitest";

import { sampleProjectView } from "../fixtures/sampleProjectView";
import { CommunigramBrowserApi, createMockCommunigramApi } from "./communigramApi";

describe("CommunigramBrowserApi", () => {
  const session = {
    sessionId: "12345",
    userId: "25",
    username: "admin",
    database: "CGDB",
    clientBaseUrl: "http://localhost:9080/communigram/",
  };

  it("links a user to a resource and opens a Jackrabbit document", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ resources: [], roles: [], accessGroups: [], calendars: [], users: [] }))
      .mockResolvedValueOnce(
        new Response(new Blob(["hello"]), {
          status: 200,
          headers: { "Content-Disposition": 'inline; filename="spec.pdf"' },
        }),
      );
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.linkUserResource("25", "resource:10");
    const file = await api.fetchDocument("http://internal/?id=/browser-project-30/spec.pdf");
    expect(file.name).toBe("spec.pdf");
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/communigram/browser-api/users/25", {
      method: "PATCH",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ resourceId: "resource:10" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/communigram/browser-api/files?location=http%3A%2F%2Finternal%2F%3Fid%3D%2Fbrowser-project-30%2Fspec.pdf",
      expect.objectContaining({ headers: expect.any(Object) }),
    );
  });

  it("updates and deletes enterprise groups and calendars and loads the inbox", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ resources: [], roles: [], accessGroups: [], calendars: [] }))
      .mockResolvedValueOnce(jsonResponse({ resources: [], roles: [], accessGroups: [], calendars: [] }))
      .mockResolvedValueOnce(jsonResponse({ items: [], mail: [], count: 0, unreadCount: 0, mailCount: 0 }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateAccessGroup("20", { name: "Ops" });
    await api.deleteCalendar("30", "12");
    await expect(api.loadInbox()).resolves.toEqual({ items: [], mail: [], count: 0, unreadCount: 0, mailCount: 0 });

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/communigram/browser-api/access-groups/20", {
      method: "PATCH",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ name: "Ops" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/communigram/browser-api/calendars/30?replacementId=12", {
      method: "DELETE",
      headers: expect.any(Object),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/communigram/browser-api/inbox",
      expect.objectContaining({ headers: expect.objectContaining({ "X-CG-Session-Id": "12345" }) }),
    );
  });

  it("loads the personal myCommunigram matrix", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      project: { id: "my-work", shortName: "MY", name: "My work" },
      lines: [],
      columns: [],
      markers: [],
      relationships: [],
    }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });
    await api.loadProjectView("my-work");
    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/my-work/view",
      expect.objectContaining({ headers: expect.any(Object) }),
    );
  });

  it("adds, updates, and removes access-group members", async () => {
    const trees = { resources: [], roles: [], accessGroups: [], calendars: [], users: [], projectProfiles: [] };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(trees));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.addAccessGroupMember("10", { userId: "25", profileId: "30" });
    await api.updateAccessGroupMember("10", "25", { profileId: "30" });
    await api.removeAccessGroupMember("10", "25");

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/communigram/browser-api/access-groups/10/members", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ userId: "25", profileId: "30" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/communigram/browser-api/access-groups/10/members/25", {
      method: "PATCH",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ profileId: "30" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, "/communigram/browser-api/access-groups/10/members/25", {
      method: "DELETE",
      headers: expect.any(Object),
    });
  });

  it("sends a collaboration message and an email through the inbox routes", async () => {
    const payload = { items: [], mail: [], count: 0, unreadCount: 0, mailCount: 0 };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(payload))
      .mockResolvedValueOnce(jsonResponse(payload))
      .mockResolvedValueOnce(jsonResponse(payload))
      .mockResolvedValueOnce(jsonResponse({ id: "abc", subject: "Hello", body: "Hi" }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.sendInboxMessage({
      projectId: "30",
      rowId: "task:140",
      recipientIds: ["resource:20"],
      body: "Need the interface notes.",
    });
    await api.sendInboxMail({ to: "eng@example.test", subject: "Notes", body: "Please review." });
    await api.updateInboxItem("msg:client:150", { read: true });
    await api.loadInboxMail("abc");

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/communigram/browser-api/inbox/messages", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        projectId: "30",
        rowId: "task:140",
        recipientIds: ["resource:20"],
        body: "Need the interface notes.",
      }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/communigram/browser-api/inbox/mail", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ to: "eng@example.test", subject: "Notes", body: "Please review." }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, "/communigram/browser-api/inbox/msg%3Aclient%3A150", {
      method: "PATCH",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ read: true }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(4, "/communigram/browser-api/inbox/mail/abc", {
      headers: expect.any(Object),
    });
  });

  it("creates a project and loads enterprise trees", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ id: "80", shortName: "NB", name: "New build" }))
      .mockResolvedValueOnce(jsonResponse({ resources: [], roles: [], accessGroups: [], calendars: [] }))
      .mockResolvedValueOnce(jsonResponse({ trees: { resources: [{ id: "resource:9" }], roles: [], accessGroups: [], calendars: [] }, created: { id: "resource:9" } }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.createProject({ shortName: "NB", name: "New build" })).resolves.toEqual({
      id: "80",
      shortName: "NB",
      name: "New build",
    });
    await expect(api.loadEnterprise()).resolves.toEqual({ resources: [], roles: [], accessGroups: [], calendars: [] });
    await api.createResource({ shortName: "ENG", name: "Engineering" });

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/communigram/browser-api/projects", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ shortName: "NB", name: "New build" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/communigram/browser-api/enterprise",
      expect.objectContaining({ headers: expect.objectContaining({ "X-CG-Session-Id": "12345" }) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(3, "/communigram/browser-api/resources", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ shortName: "ENG", name: "Engineering" }),
    });
  });

  it("creates from a template, copies, and deletes a project", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ id: "81", shortName: "TPL", name: "From template" }))
      .mockResolvedValueOnce(jsonResponse({ id: "82", shortName: "CPY", name: "Copied" }))
      .mockResolvedValueOnce(jsonResponse({ deleted: "82", projects: [{ id: "81", shortName: "TPL", name: "From template" }] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.createProject({ shortName: "TPL", name: "From template", templateId: "30" });
    await api.copyProject("30", { shortName: "CPY", name: "Copied" });
    await expect(api.deleteProject("82")).resolves.toEqual({
      deleted: "82",
      projects: [{ id: "81", shortName: "TPL", name: "From template" }],
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/communigram/browser-api/projects", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ shortName: "TPL", name: "From template", templateId: "30" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/communigram/browser-api/projects/30/copy", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ shortName: "CPY", name: "Copied" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, "/communigram/browser-api/projects/82", {
      method: "DELETE",
      headers: expect.any(Object),
    });
  });

  it("uploads a task document with base64 content", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ artifacts: { documents: [] } }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.createTaskDocument("7", "task:10", {
      name: "spec.pdf",
      contentBase64: "c3BlYw==",
      deliverable: false,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10/documents",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: "spec.pdf", contentBase64: "c3BlYw==", deliverable: false }),
      }),
    );
  });

  it("loads projects with the Communigram session headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([{ id: "7", shortName: "P7", name: "Project 7" }]));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.loadProjects()).resolves.toEqual([{ id: "7", shortName: "P7", name: "Project 7" }]);
    expect(fetchMock).toHaveBeenCalledWith("/communigram/browser-api/projects", {
      headers: expect.objectContaining({
        "X-CG-Session-Id": "12345",
        "X-CG-User-Id": "25",
        "X-CG-Username": "admin",
        "X-CG-Database": "CGDB",
        "X-CG-Client-Base-Url": "http://localhost:9080/communigram/",
      }),
    });
  });

  it("loads a project view with a selected baseline", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ activeBaselineId: "81", lines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.loadProjectView("7", "81");

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/view?baselineId=81",
      expect.objectContaining({ headers: expect.objectContaining({ "X-CG-Session-Id": "12345" }) }),
    );
  });

  it("captures and deletes project baselines", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ baselines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.createBaseline("7", "Baseline Jul 21");
    await api.deleteBaseline("7", "81");

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/communigram/browser-api/projects/7/baselines", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ label: "Baseline Jul 21" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/communigram/browser-api/projects/7/baselines/81", {
      method: "DELETE",
      headers: expect.any(Object),
    });
  });

  it("writes a marker and returns the reloaded project view", async () => {
    const projectView = {
      project: { id: "7", shortName: "P7", name: "Project 7" },
      lines: [],
      columns: [],
      markers: [{ rowId: "10", columnId: "resource:25", kind: "PARTICIPANT" }],
      relationships: [],
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(projectView));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.setMarker("7", "10", "resource:25", "PARTICIPANT")).resolves.toEqual(projectView);
    expect(fetchMock).toHaveBeenCalledWith("/communigram/browser-api/projects/7/markers/10/resource%3A25", {
      method: "PUT",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ kind: "PARTICIPANT" }),
    });
  });

  it("updates persisted effort on a task assignment", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ markers: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateMarkerWorkload("7", "task:10", "resource:25", {
      plannedUnits: 24,
      plannedUnitsPerTime: 0.75,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/markers/task%3A10/resource%3A25/workload",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ plannedUnits: 24, plannedUnitsPerTime: 0.75 }),
      }),
    );
  });

  it("loads, records, edits, submits, and deletes personal time entries", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ entries: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.loadTaskTimesheet("7", "task:10");
    await api.createTaskTimesheetEntry("7", "task:10", { date: "2026-07-21", amount: 6.5 });
    await api.updateTaskTimesheetEntry("7", "task:10", "44", { amount: 7 });
    await api.submitTaskTimesheet("7", "task:10");
    await api.deleteTaskTimesheetEntry("7", "task:10", "44");

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/communigram/browser-api/projects/7/lines/task%3A10/timesheets",
      expect.objectContaining({ headers: expect.any(Object) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/communigram/browser-api/projects/7/lines/task%3A10/timesheets",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ date: "2026-07-21", amount: 6.5 }) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/communigram/browser-api/projects/7/lines/task%3A10/timesheets/44",
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ amount: 7 }) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "/communigram/browser-api/projects/7/lines/task%3A10/timesheets/submit",
      expect.objectContaining({ method: "POST" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      5,
      "/communigram/browser-api/projects/7/lines/task%3A10/timesheets/44",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("loads and decides submitted project time", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ entries: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.loadProjectTimesheetReview("7");
    await api.decideProjectTimesheetEntry("7", "44", "ACCEPTED");

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/communigram/browser-api/projects/7/timesheet-approvals",
      expect.objectContaining({ headers: expect.any(Object) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/communigram/browser-api/projects/7/timesheet-approvals/44/decision",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ decision: "ACCEPTED" }) }),
    );
  });

  it("creates relationships using predecessor and successor row ids", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ relationships: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.createRelationship("7", "10", "11");
    expect(fetchMock).toHaveBeenCalledWith("/communigram/browser-api/projects/7/relationships", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ predecessorId: "10", successorId: "11" }),
    });
  });

  it("updates task planning through the regular row contract", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ lines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateLine("7", "task:10", {
      duration: 4,
      durationType: "FD_FU",
      plannedStartDate: "2026-08-03",
      plannedFinishDate: "2026-08-07",
      constraintType: "CS_SOA",
      constraintDate: "2026-08-04",
      riskLevel: "HIGH",
      necessityLevel: "HIGH",
      levelingPriority: "TOP",
      calendarId: "12",
      initiatorColumnId: "resource:44",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          duration: 4,
          durationType: "FD_FU",
          plannedStartDate: "2026-08-03",
          plannedFinishDate: "2026-08-07",
          constraintType: "CS_SOA",
          constraintDate: "2026-08-04",
          riskLevel: "HIGH",
          necessityLevel: "HIGH",
          levelingPriority: "TOP",
          calendarId: "12",
          initiatorColumnId: "resource:44",
        }),
      }),
    );
  });

  it("updates task execution and forecast through the dedicated contract", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ lines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateTaskExecution("7", "task:10", {
      status: "STARTED",
      expectedFinishDate: "2026-08-12",
      remainingDuration: 3.5,
      atCompleteDuration: 7,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10/execution",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          status: "STARTED",
          expectedFinishDate: "2026-08-12",
          remainingDuration: 3.5,
          atCompleteDuration: 7,
        }),
      }),
    );
  });

  it("converts task classification through the dedicated legacy operation", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ lines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateTaskType("7", "task:10", "FINISH_MILESTONE");

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10/task-type",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ taskType: "FINISH_MILESTONE" }),
      }),
    );
  });

  it("updates project and WBS lifecycle status through the cascading legacy operation", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ lines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateProjectStatus("7", "wbs:2", "INACTIVE");

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/wbs%3A2/project-status",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ projectStatus: "INACTIVE" }),
      }),
    );
  });

  it("updates project and WBS access through the cascading legacy operation", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ lines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateProjectAccessGroup("7", "wbs:2", "14");

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/wbs%3A2/access-group",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ accessGroupId: "14" }),
      }),
    );
  });

  it("updates the project default work calendar through its dedicated operation", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ lines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateProjectCalendar("7", "12");

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/default-calendar",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ calendarId: "12" }),
      }),
    );
  });

  it("updates the default duration behavior inherited by new activities", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ project: {} }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateProjectDefaultDurationType("7", "FD_FU");

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/default-duration-type",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ durationType: "FD_FU" }),
      }),
    );
  });

  it("updates the project's scheduled work-status reset setting", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ project: {} }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateProjectAutomaticWorkStatusReset("7", true);

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/automatic-work-status-reset",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ enabled: true }),
      }),
    );
  });

  it("updates project schedule boundaries through their dedicated operation", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ project: {} }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.updateProjectScheduleBoundaries("7", {
      dataDate: "2026-08-03",
      mustFinishDate: "2026-12-18",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/schedule-boundaries",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ dataDate: "2026-08-03", mustFinishDate: "2026-12-18" }),
      }),
    );
  });

  it("moves, copies, and converts rows through the structure-editing routes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ lines: [] }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.moveLine("7", "task:10", { parentId: "wbs:2", previousSiblingId: "task:9" });
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10/position",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ parentId: "wbs:2", previousSiblingId: "task:9" }),
      }),
    );

    await api.copyLine("7", "wbs:2", { parentId: "project:7" });
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/communigram/browser-api/projects/7/lines/wbs%3A2/copy",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ parentId: "project:7" }) }),
    );

    await api.convertTaskToWbs("7", "task:10");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10/convert-to-wbs",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("seeds the persisted SICPARI projects and resource trees", async () => {
    const result = {
      productProjectId: "41",
      productionProjectId: "42",
      crossLinks: [],
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(result));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.seedSicpari()).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith("/communigram/browser-api/sicpari/seed", {
      method: "POST",
      headers: expect.objectContaining({ "X-CG-Database": "CGDB" }),
    });
  });

  it("persists cross-project relationships through the global relationship route", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: "77" }));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.createCrossProjectRelationship("task:10", "task:20")).resolves.toEqual({ id: "77" });
    expect(fetchMock).toHaveBeenCalledWith("/communigram/browser-api/relationships", {
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ predecessorId: "task:10", successorId: "task:20" }),
    });
  });

  it("runs the server scheduler and returns the reloaded project view", async () => {
    const projectView = {
      project: { id: "7", shortName: "P7", name: "Project 7" },
      lines: [{ id: "task:10", startDate: "2026-06-01T06:00:00Z", finishDate: "2026-06-03T15:00:00Z" }],
      columns: [],
      markers: [],
      relationships: [],
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(projectView));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.scheduleProject("7")).resolves.toEqual(projectView);
    expect(fetchMock).toHaveBeenCalledWith("/communigram/browser-api/projects/7/schedule", {
      method: "POST",
      headers: expect.objectContaining({ "X-CG-Session-Id": "12345" }),
    });
  });

  it("loads task validation activity through the row activity route", async () => {
    const activity = {
      rowId: "task:10",
      state: "PENDING",
      requestCount: 1,
      receiverCount: 2,
      acceptedCount: 1,
      changesRequestedCount: 0,
      canRequestValidation: true,
      canRestartValidation: true,
      entries: [],
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(activity));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.loadTaskActivity("7", "task:10")).resolves.toEqual(activity);
    expect(fetchMock).toHaveBeenCalledWith("/communigram/browser-api/projects/7/lines/task%3A10/activity", {
      headers: expect.objectContaining({ "X-CG-Session-Id": "12345" }),
    });
  });

  it("loads all project validation activity in one request", async () => {
    const activities = [
      {
        rowId: "task:10",
        state: "PENDING",
        requestCount: 1,
        receiverCount: 1,
        acceptedCount: 0,
        changesRequestedCount: 0,
        canRequestValidation: true,
        canRestartValidation: true,
        entries: [],
      },
    ];
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(activities));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.loadProjectActivities("7")).resolves.toEqual(activities);
    expect(fetchMock).toHaveBeenCalledWith("/communigram/browser-api/projects/7/activities", {
      headers: expect.objectContaining({ "X-CG-Session-Id": "12345" }),
    });
  });

  it("sends a deliverable validation request through the classic workflow route", async () => {
    const result = {
      view: sampleProjectView,
      activity: {
        rowId: "task:10",
        state: "PENDING",
        requestCount: 1,
        receiverCount: 1,
        acceptedCount: 0,
        changesRequestedCount: 0,
        canRequestValidation: true,
        canRestartValidation: true,
        entries: [],
      },
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(result));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.requestTaskValidation("7", "task:10", "Ready for review")).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10/validation-requests",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ comment: "Ready for review" }) }),
    );
  });

  it("records a receiver decision through the classic workflow route", async () => {
    const result = {
      view: sampleProjectView,
      activity: {
        rowId: "task:10",
        state: "APPROVED",
        requestCount: 1,
        receiverCount: 1,
        acceptedCount: 1,
        changesRequestedCount: 0,
        canRequestValidation: false,
        canRestartValidation: true,
        receiverActions: [
          {
            relationshipId: "44",
            successorRowId: "task:11",
            successorLabel: "2 - Verify output",
            status: "APPROVED",
            canRespond: false,
          },
        ],
        entries: [],
      },
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(result));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.respondToTaskValidation("7", "task:10", "44", "APPROVED", "Looks good")).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10/validation-decisions",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ relationshipId: "44", decision: "APPROVED", comment: "Looks good" }),
      }),
    );
  });

  it("records work status on the logged-in participant cell", async () => {
    const result = {
      view: sampleProjectView,
      activity: {
        rowId: "task:10",
        state: "NOT_SENT",
        requestCount: 0,
        receiverCount: 0,
        acceptedCount: 0,
        changesRequestedCount: 0,
        canRequestValidation: false,
        canRestartValidation: false,
        canUpdateProgress: true,
        currentUserColumnId: "resource:25",
        entries: [],
      },
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(result));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(
      api.updateTaskProgress("7", "task:10", "resource:25", "YELLOW", "Supplier input is late"),
    ).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith(
      "/communigram/browser-api/projects/7/lines/task%3A10/progress",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          columnId: "resource:25",
          status: "YELLOW",
          comment: "Supplier input is late",
        }),
      }),
    );
  });

  it("loads and updates persisted task requirements through the artifacts routes", async () => {
    const artifacts = {
      rowId: "task:10",
      canEditRequirements: true,
      canManageDocuments: true,
      requirements: [{ id: "91", title: "Approved geometry", description: "Released CAD data is available." }],
      documents: [],
      availableDocuments: [],
    };
    const result = { view: sampleProjectView, artifacts };
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse(artifacts)).mockResolvedValueOnce(jsonResponse(result));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.loadTaskArtifacts("7", "task:10")).resolves.toEqual(artifacts);
    await expect(
      api.updateTaskRequirement("7", "task:10", "91", {
        title: "Approved geometry",
        description: "Released CAD data and tolerances are available.",
      }),
    ).resolves.toEqual(result);

    expect(fetchMock).toHaveBeenNthCalledWith(1, "/communigram/browser-api/projects/7/lines/task%3A10/artifacts", {
      headers: expect.objectContaining({ "X-CG-Session-Id": "12345" }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/communigram/browser-api/projects/7/lines/task%3A10/requirements/91",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          title: "Approved geometry",
          description: "Released CAD data and tolerances are available.",
        }),
      }),
    );
  });

  it("attaches, reclassifies, and detaches task documents through persisted assignment routes", async () => {
    const artifacts = {
      rowId: "task:10",
      canEditRequirements: true,
      canManageDocuments: true,
      requirements: [],
      documents: [],
      availableDocuments: [],
    };
    const result = { view: sampleProjectView, artifacts };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(result));
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await api.createTaskDocument("7", "task:10", {
      name: "Interface specification",
      location: "https://example.test/interface-specification",
      version: "2",
      deliverable: true,
    });
    await api.updateTaskDocument("7", "task:10", "81", { deliverable: false });
    await api.deleteTaskDocument("7", "task:10", "81");

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/communigram/browser-api/projects/7/lines/task%3A10/documents",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          name: "Interface specification",
          location: "https://example.test/interface-specification",
          version: "2",
          deliverable: true,
        }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/communigram/browser-api/projects/7/lines/task%3A10/documents/81",
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ deliverable: false }) }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/communigram/browser-api/projects/7/lines/task%3A10/documents/81",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("surfaces server error messages without mutating locally", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      statusText: "Conflict",
      json: async () => ({ error: "WBS rows only accept owner markers." }),
    });
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.setMarker("7", "wbs-1", "resource:25", "PARTICIPANT")).rejects.toThrow(
      "WBS rows only accept owner markers.",
    );
  });

  it("replaces stale Communigram session cast errors with a usable message", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Server Error",
      json: async () => ({ error: staleSessionCastError }),
    });
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.loadProjects()).rejects.toThrow("The live Communigram session expired");
  });

  it("recognizes the legacy missing LoginBean error as an expired browser session", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Server Error",
      json: async () => ({
        error:
          'java.lang.NullPointerException: Cannot invoke "com.communigram.workflow.cg.LoginBean.getWUser()" because "lb" is null',
      }),
    });
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.loadProjects()).rejects.toThrow("The live Communigram session expired");
  });

  it("recognizes an unavailable legacy Communigram as an expired browser session", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Server Error",
      json: async () => ({ error: "java.lang.Exception: The Communigram is no longer available." }),
    });
    const api = new CommunigramBrowserApi({ baseUrl: "/communigram/browser-api", session, fetch: fetchMock });

    await expect(api.loadProjects()).rejects.toThrow("The live Communigram session expired");
  });

  it("renews a stale live session once and retries the request with fresh headers", async () => {
    const renewedSession = { ...session, sessionId: "67890" };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: "Server Error",
        json: async () => ({ error: staleSessionCastError }),
      })
      .mockResolvedValueOnce(jsonResponse([{ id: "20", shortName: "ABC", name: "ABC" }]));
    const renewSession = vi.fn().mockResolvedValue(renewedSession);
    const onSessionRenewed = vi.fn();
    const api = new CommunigramBrowserApi({
      baseUrl: "/communigram/browser-api",
      session,
      fetch: fetchMock,
      renewSession,
      onSessionRenewed,
    });

    await expect(api.loadProjects()).resolves.toEqual([{ id: "20", shortName: "ABC", name: "ABC" }]);
    expect(renewSession).toHaveBeenCalledWith(session);
    expect(onSessionRenewed).toHaveBeenCalledWith(renewedSession);
    expect(fetchMock).toHaveBeenLastCalledWith("/communigram/browser-api/projects", {
      headers: expect.objectContaining({ "X-CG-Session-Id": "67890" }),
    });
  });

  it("keeps multiple mock projects independent", async () => {
    const secondView = {
      ...sampleProjectView,
      project: { id: "project-beta", shortName: "BETA", name: "Beta production system" },
      markers: [],
      relationships: [],
    };
    const api = createMockCommunigramApi([sampleProjectView, secondView]);

    await api.createRelationship(sampleProjectView.project.id, "task-research", "task-prototype");

    await expect(api.loadProjects()).resolves.toEqual([
      { id: "project-alpha", shortName: "ALPHA", name: "Alpha modernization" },
      { id: "project-beta", shortName: "BETA", name: "Beta production system" },
    ]);
    await expect(api.loadProjectView("project-beta")).resolves.toMatchObject({
      project: { id: "project-beta" },
      relationships: [],
    });
  });

  it("keeps the former task responsible as a participant in mock mode", async () => {
    const view = {
      ...sampleProjectView,
      lines: sampleProjectView.lines.map((line) => ({ ...line })),
      markers: [
        { rowId: "task-research", columnId: "resource-alice", kind: "RESPONSIBLE" as const },
        { rowId: "task-research", columnId: "resource-bob", kind: "PARTICIPANT" as const },
      ],
    };
    const api = createMockCommunigramApi(view);

    const updated = await api.setMarker(view.project.id, "task-research", "resource-bob", "RESPONSIBLE");

    expect(updated.markers).toContainEqual({
      rowId: "task-research",
      columnId: "resource-alice",
      kind: "PARTICIPANT",
    });
    expect(updated.markers).toContainEqual({
      rowId: "task-research",
      columnId: "resource-bob",
      kind: "RESPONSIBLE",
    });
  });
});

function jsonResponse(value: unknown): Response {
  return {
    ok: true,
    status: 200,
    statusText: "OK",
    json: async () => value,
  } as Response;
}

const staleSessionCastError =
  "class com.communigram.impl.manager.Exception.SystemException cannot be cast to class com.communigram.impl.manager.Credential " +
  "(com.communigram.impl.manager.Exception.SystemException and com.communigram.impl.manager.Credential are in unnamed module of loader org.apache.catalina.loader.ParallelWebappClassLoader @4241e0f4)";
