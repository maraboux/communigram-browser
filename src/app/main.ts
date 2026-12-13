import "./styles.css";

import {
  CommunigramBrowserApi,
  createMockCommunigramApi,
  type CommunigramProjectDataAdapter,
  type CommunigramProjectSummary,
  type CommunigramSessionHeaders,
  type CalendarHours,
  type CreateEnterpriseActorRequest,
  type EnterpriseAccessGroup,
  type EnterpriseTrees,
  type EnterpriseUser,
  type InboxItem,
  type InboxMailItem,
  type InboxPayload,
  type UpdateLineRequest,
} from "../api/communigramApi";
import type {
  CommunigramMarkerKind,
  CommunigramProjectStatus,
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewLine,
  CommunigramProjectViewMarker,
  CommunigramProjectViewRelationship,
} from "../domain/communigramProjectView";
import type {
  TaskActivityEntry,
  TaskProgressStatus,
  TaskValidationActivity,
  TaskValidationDecision,
} from "../domain/taskValidation";
import type {
  TaskArtifacts,
  TaskDocumentWriteRequest,
  TaskRequirementArtifact,
} from "../domain/taskArtifacts";
import type { TaskTimesheet, TaskTimesheetEntry, TaskTimesheetWriteResult } from "../domain/taskTimesheet";
import type {
  ProjectTimesheetDecision,
  ProjectTimesheetReview,
  ProjectTimesheetReviewEntry,
  ProjectTimesheetReviewWriteResult,
} from "../domain/projectTimesheetReview";
import { sampleProjectView } from "../fixtures/sampleProjectView";
import {
  sicpariCrossLinks,
  sicpariProductView,
  sicpariProductionSystemView,
} from "../fixtures/sicpariProjectViews";
import type { CommunigramMatrixProjection } from "../matrix/projectMatrixProjection";
import { projectCommunigramMatrix } from "../matrix/projectMatrixProjection";
import {
  backToBackCrossLinkFromRowReferences,
  backToBackStageLayout,
  createBackToBackPartnerProjectView,
  defaultBackToBackCrossLinks,
  type BackToBackCrossLink,
  visibleBackToBackCrossLinks,
} from "../matrix/dualProjectMatrix";
import { renderBackToBackSvgMatrix } from "../matrix/dualSvgMatrixRenderer";
import {
  buildMatrixWorkflowPresentation,
  type MatrixWorkflowPresentation,
  type WorkflowPulse,
} from "../matrix/workflowStatus";
import {
  renderSvgMatrix,
  type ActivityAnimationVariant,
  type ClientPosition,
  type RelationshipDragContext,
  type SvgMatrixHandlers,
  type SvgMatrixContextTarget,
} from "../matrix/svgMatrixRenderer";
import { buildGanttModel, type GanttModel } from "../planning/ganttModel";
import { ganttInitialScrollLeft, renderGanttChart, type GanttContextTarget } from "../planning/ganttRenderer";
import {
  createGanttSimulation,
  ganttSimulationUpdates,
  moveGanttSimulationTask,
  type GanttSimulationResult,
} from "../planning/ganttSimulation";
import { buildResourceViewModel } from "../planning/resourceViewModel";
import { renderResourceView } from "../planning/resourceViewRenderer";
import { buildResourceWorkloadModel, workloadResourceColumns } from "../planning/workloadModel";
import { renderWorkloadChart } from "../planning/workloadRenderer";
import { buildProjectProgressCurveModel } from "../planning/progressCurveModel";
import { renderProgressCurve } from "../planning/progressCurveRenderer";
import {
  contextActionsForSelection,
  peekActionsForSelection,
  peekHasMoreActions,
  type ContextAction,
} from "./contextActions";
import {
  collapsibleColumnIds,
  collapsibleRowIds,
  columnAncestorIds,
  rowAncestorIds,
  searchMatrixDocuments,
  type MatrixNavigationResult,
} from "./matrixNavigation";
import {
  columnAncestorChain,
  columnDepth,
  matrixView,
  onlyColumnFamilyIds,
  readMatrixViewPreferences,
  unhiddenColumnIds,
  writeMatrixViewPreferences,
  type MatrixRowScope,
  type StoredMatrixViewPreferences,
} from "./matrixView";
import {
  deleteNamedWorkspaceView,
  readNamedWorkspaceViews,
  upsertNamedWorkspaceView,
  writeNamedWorkspaceViews,
  type NamedWorkspaceView,
  type StoredPlanningViewMode,
} from "./workspaceViews";
import {
  parseRelationshipSelectionId,
  relationshipSelectionId,
  resolveBackToBackRelationshipDrag,
  resolveBackToBackProjectIds,
  type BackToBackRelationshipDragContext,
} from "./backToBackProjectState";
import {
  applyMatrixHit,
  applyRelationshipDrag,
  initialInteractionState,
  type InteractionCommand,
  type MatrixSelection,
} from "./interactionState";
import { classicMarkerMenuChoices, type MarkerMenuChoice } from "./markerMenu";
import {
  enterpriseActorTitle,
  enterpriseGroupTitle,
  flattenEnterpriseTree,
  storedBrowserFileId,
  isJackrabbitDocumentLocation,
  resourceLinkOptions,
} from "./enterpriseTrees";
import { readNavigatorCollapsed, resolveNavigatorChromeMode, writeNavigatorCollapsed } from "./navigatorChrome";
import {
  isMyWorkProjectId,
  MY_WORK_PROJECT_ID,
  myWorkProjectIds,
  numericProjectId,
  personalCollapsedColumnIds,
  personalCommunigram,
  personalRowCaption,
  projectIdForRow,
} from "./myWork";
import { SELECTION_PEEK_FADE_MS, SELECTION_PEEK_VISIBLE_MS, shouldShowSelectionPeek } from "./overlayState";
import {
  canChangeMarker,
  canCreateLine,
  canEditLineField,
  canManageRelationship,
  canScheduleProject,
  lineCapabilities,
} from "./projectCapabilities";
import { assignmentColumnPath, assignmentColumns, matchingAssignmentColumns } from "./rowAssignments";
import { canContainRows, pasteTargetRequest, rowStructureOperations } from "./structureEditing";
import {
  constraintOptions,
  constraintRequiresDate,
  dateInputValue,
  durationTypeOptions,
  formatFloatHours,
  formatPlanningDate,
  hasPlanningAccess,
  levelingPriorityOptions,
  necessityOptions,
  normalizedLevelingPriority,
  normalizedDurationType,
  normalizedNecessityLevel,
  normalizedRiskLevel,
  normalizedConstraintType,
  omitUnchangedTaskSetup,
  riskOptions,
  taskPlanningUpdate,
  type TaskPlanningFormValues,
} from "./taskPlanning";
import {
  normalizedTaskExecutionStatus,
  taskExecutionStatusOptions,
  taskExecutionUpdate,
  type TaskExecutionFormValues,
} from "./taskExecution";
import { activityEntryLabel, validationProgress, validationStateLabel } from "./taskValidationPresentation";
import { normalizedTaskType, taskTypeConfirmation, taskTypeOptions } from "./taskClassification";
import {
  normalizedProjectStatus,
  projectStatusConfirmation,
  projectStatusOptions,
} from "./projectLifecycle";
import {
  projectAccessConfirmation,
  projectAccessGroupId,
  projectAccessOptions,
} from "./projectAccess";
import {
  buildProjectActivityCenter,
  handoffActionsFor,
  receiverRelationshipId,
  type ActivityCenterItem,
  type ActivityCenterSource,
  type ActivityCenterTab,
  type HandoffAction,
} from "./projectActivityCenter";
import { serializeStandaloneSvg } from "./svgExport";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Missing #app mount point");
}

const collapsedRowIds = new Set<string>();
const collapsedColumnIds = new Set<string>();
const secondaryCollapsedRowIds = new Set<string>();
const secondaryCollapsedColumnIds = new Set<string>();
const hiddenColumnIds = new Set<string>();
const secondaryHiddenColumnIds = new Set<string>();
let matrixRowScope: MatrixRowScope = "all";
let adapter: CommunigramProjectDataAdapter = createMockCommunigramApi(sampleProjectView);
let currentView: CommunigramProjectView = sampleProjectView;
let secondaryView: CommunigramProjectView | undefined;
let projects: CommunigramProjectSummary[] = [];
let selectedProjectId = sampleProjectView.project.id;
let selectedSecondaryProjectId: string | undefined;
let panelCollapsed = readNavigatorCollapsed(localStorage);
let interaction = initialInteractionState();
let savingKey: string | undefined;
let errorMessage = "";
let actionNotice = "";
let infoMessage = "Mock data mode";
let liveSession: CommunigramSessionHeaders | undefined = readStoredSession();
let markerMenu: { rowId: string; columnId: string; x: number; y: number } | undefined;
let actionMenu: { selection: MatrixSelection; x: number; y: number } | undefined;
type RowEditorSection = "details" | "planning" | "validation" | "inputs" | "resources" | "time" | "time-review";
let rowEditor: { rowId: string; x: number; y: number; section: RowEditorSection } | undefined;
const taskActivityByRowId = new Map<string, TaskValidationActivity>();
const taskArtifactsByRowId = new Map<string, TaskArtifacts>();
const taskTimesheetByRowId = new Map<string, TaskTimesheet>();
const projectTimesheetReviewByProjectId = new Map<string, ProjectTimesheetReview>();
const taskActivityLoading = new Set<string>();
const taskArtifactsLoading = new Set<string>();
const taskTimesheetLoading = new Set<string>();
const projectTimesheetReviewLoading = new Set<string>();
const projectActivityLoaded = new Set<string>();
const projectActivityLoading = new Set<string>();
const workflowPulseByProject = new Map<string, WorkflowPulse>();
const workflowEntryReplayProjectIds = new Set<string>();
let copiedRow: { projectId: string; rowId: string; title: string } | undefined;
let selectionPeekPosition: ClientPosition | undefined;
let selectionPeekDismissed = false;
let selectionPeekFading = false;
let selectionPeekHideTimer: number | undefined;
let selectionPeekFadeTimer: number | undefined;
let planningPanelWidth = readStoredPlanningWidth();
let planningPanelOpen = false;
let planningViewMode: StoredPlanningViewMode = "timeline";
let workloadColumnId: string | undefined;
let resourceFocusId: string | undefined;
let resourceHorizontalScroll: number | undefined;
let ganttHorizontalScroll: number | undefined;
let ganttZoom = 1;
let ganttFit = false;
let workloadHorizontalScroll: number | undefined;
let progressHorizontalScroll: number | undefined;
let schedulerNotice = "";
let ganttSimulation:
  | {
      projectId: string;
      referenceModel: GanttModel;
      result: GanttSimulationResult;
    }
  | undefined;
let ganttStageElement: HTMLElement | undefined;
let syncingVerticalScroll = false;
let backToBackInitialScrollApplied = false;
let sicpariLiveCrossLinks: BackToBackCrossLink[] | undefined;
let userBackToBackCrossLinks: BackToBackCrossLink[] = [];
let enterpriseTrees: EnterpriseTrees | undefined;
let enterpriseLoading = false;
let enterpriseSection: "resources" | "roles" | "groups" | "calendars" | "users" = "resources";
let enterpriseOpen = false;
let newProjectOpen = false;
let enterpriseEditId = "";
let inboxItems: InboxItem[] = [];
let inboxMail: InboxMailItem[] = [];
let inboxLoading = false;
let inboxFolder: "all" | "messages" | "alerts" | "mail" = "all";
let inboxComposeOpen = false;
let inboxComposeMode: "message" | "mail" = "message";
let selectedMail: InboxMailItem | undefined;
let inboxReplyId = "";
const deletedBackToBackCrossLinkIds = new Set<string>();
let navigationPaletteOpen = false;
let navigationQuery = "";
let navigationResultIndex = 0;
let navigationFocus: MatrixNavigationResult | undefined;
let navigationColumnChooserOpen = false;
let savedViewEditorOpen = false;
let activityCenterOpen = false;
let activityCenterTab: ActivityCenterTab = "action";
let planningResize:
  | {
      pointerId: number;
      startX: number;
      startWidth: number;
    }
  | undefined;
const navigatorChromeMode = resolveNavigatorChromeMode(location.search);
const activityExperimentEnabled = resolveActivityExperiment(location.search);
const activityAnimationVariant = resolveActivityAnimationVariant(location.search);
const sicpariMode = resolveSicpariMode(location.search);
const backToBackMode = resolveBackToBackMode(location.search) || sicpariMode;

app.innerHTML = `
  <main class="app-shell">
    <aside class="object-panel" aria-label="Project objects">
      <header class="panel-header" id="panel-header">
        <div>
          <div class="app-mark">CG</div>
          <h1>Communigram</h1>
        </div>
      </header>
      <div class="panel-content" id="panel-content"></div>
    </aside>
    <section class="workspace" aria-label="Communigram matrix workspace">
      <button class="workspace-panel-toggle" id="panel-toggle" type="button" aria-label="Hide object panel">&lt;</button>
      <button class="matrix-find-toggle" id="matrix-find-toggle" type="button" aria-label="Find rows and owners" title="Find rows and owners" aria-expanded="false">
        <span class="matrix-find-icon" aria-hidden="true"></span>
      </button>
      <button class="activity-center-toggle" id="activity-center-toggle" type="button" aria-label="Project activity" title="Project activity" aria-expanded="false">
        <span class="activity-center-icon" aria-hidden="true"></span>
        <span class="activity-center-badge" id="activity-center-badge" hidden></span>
      </button>
      <div class="inline-message" id="inline-message" hidden></div>
      <div class="linking-banner" id="linking-banner" hidden>
        <span id="linking-banner-copy"></span>
        <button type="button" id="cancel-link">Cancel</button>
      </div>
      <div class="matrix-scroll">
        <div class="matrix-host" id="matrix-host"></div>
      </div>
    </section>
    <div class="planning-resizer" id="planning-resizer" role="separator" aria-label="Resize time planning panel" aria-orientation="vertical">
      <button class="planning-handle" id="planning-handle" type="button" aria-label="Show time planning" title="Show time planning">
        <span class="gantt-handle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
    </div>
    <aside class="planning-panel" id="planning-panel" aria-label="Time planning"></aside>
    <aside class="inspector" id="inspector" aria-label="Inspector" hidden></aside>
  </main>
  <div class="marker-menu" id="marker-menu" role="menu" aria-label="Marker options" hidden></div>
  <div class="action-menu" id="action-menu" role="menu" aria-label="Selection actions" hidden></div>
  <div class="selection-peek" id="selection-peek" role="status" hidden></div>
  <div class="floating-editor" id="floating-editor" hidden></div>
  <section class="matrix-navigation-palette" id="matrix-navigation-palette" role="dialog" aria-label="Find and view" hidden>
    <header class="matrix-navigation-searchbar">
      <span class="matrix-find-icon" aria-hidden="true"></span>
      <input id="matrix-navigation-search" type="search" autocomplete="off" aria-label="Find rows and owners" placeholder="Find rows and owners">
      <button class="matrix-navigation-close" id="matrix-navigation-close" type="button" aria-label="Close">
        <span class="matrix-navigation-close-icon" aria-hidden="true"></span>
      </button>
    </header>
    <div class="matrix-navigation-results" id="matrix-navigation-results" role="listbox" aria-label="Matching rows and owners"></div>
    <section class="matrix-navigation-view" aria-label="Working view">
      <div class="matrix-navigation-view-heading">
        <span>Rows shown</span>
        <span id="matrix-view-summary"></span>
      </div>
      <div class="matrix-row-scope" id="matrix-row-scope" role="group" aria-label="Rows shown">
        <button type="button" data-row-scope="all">All</button>
        <button type="button" data-row-scope="my-work">My work</button>
        <button type="button" data-row-scope="critical">Critical</button>
        <button type="button" data-row-scope="gates">Gates</button>
        <button type="button" data-row-scope="attention">Attention</button>
      </div>
      <div class="matrix-column-view-heading">
        <button type="button" id="matrix-column-chooser-toggle" aria-expanded="false">
          <span>Owner columns</span>
          <strong id="matrix-column-summary"></strong>
          <span class="matrix-disclosure-icon" aria-hidden="true"></span>
        </button>
        <div class="matrix-column-quick-actions">
          <button type="button" data-column-quick-action="all">Show all</button>
          <button type="button" data-column-quick-action="mine">Only mine</button>
        </div>
      </div>
      <div class="matrix-column-choices" id="matrix-column-choices" hidden></div>
      <div class="matrix-saved-views" id="matrix-saved-views"></div>
    </section>
    <div class="matrix-navigation-actions" id="matrix-navigation-actions">
      <div class="matrix-navigation-action-group">
        <span>Rows</span>
        <button type="button" data-navigation-action="expand-rows">Expand</button>
        <button type="button" data-navigation-action="collapse-rows">Collapse</button>
      </div>
      <div class="matrix-navigation-action-group">
        <span>Columns</span>
        <button type="button" data-navigation-action="expand-columns">Expand</button>
        <button type="button" data-navigation-action="collapse-columns">Collapse</button>
      </div>
      <div class="matrix-navigation-action-group matrix-navigation-output-actions">
        <span>View</span>
        <button type="button" data-navigation-action="reset">Reset</button>
        <button type="button" data-navigation-action="print">Print</button>
        <button type="button" data-navigation-action="export">Export SVG</button>
      </div>
    </div>
  </section>
  <section class="activity-center" id="activity-center" role="dialog" aria-label="Project activity" hidden>
    <header class="activity-center-header">
      <div>
        <span>Project pulse</span>
        <h2>Activity</h2>
      </div>
      <button class="activity-center-close" id="activity-center-close" type="button" aria-label="Close activity">
        <span class="matrix-navigation-close-icon" aria-hidden="true"></span>
      </button>
    </header>
    <div class="activity-center-tabs" id="activity-center-tabs" role="tablist" aria-label="Activity view"></div>
    <div class="activity-center-summary" id="activity-center-summary"></div>
    <div class="activity-center-list" id="activity-center-list"></div>
  </section>
`;

const shell = mustQuery<HTMLElement>(".app-shell");
const panel = mustQuery<HTMLElement>(".object-panel");
const panelHeader = mustQuery<HTMLElement>("#panel-header");
const panelContent = mustQuery<HTMLElement>("#panel-content");
const panelToggle = mustQuery<HTMLButtonElement>("#panel-toggle");
const matrixFindToggle = mustQuery<HTMLButtonElement>("#matrix-find-toggle");
const activityCenterToggle = mustQuery<HTMLButtonElement>("#activity-center-toggle");
const activityCenterBadge = mustQuery<HTMLElement>("#activity-center-badge");
const matrixScroll = mustQuery<HTMLElement>(".matrix-scroll");
const matrixHost = mustQuery<HTMLElement>("#matrix-host");
const planningResizer = mustQuery<HTMLElement>("#planning-resizer");
const planningHandle = mustQuery<HTMLButtonElement>("#planning-handle");
const planningPanel = mustQuery<HTMLElement>("#planning-panel");
const inspector = mustQuery<HTMLElement>("#inspector");
const inlineMessage = mustQuery<HTMLElement>("#inline-message");
const linkingBanner = mustQuery<HTMLElement>("#linking-banner");
const linkingBannerCopy = mustQuery<HTMLElement>("#linking-banner-copy");
const cancelLinkButton = mustQuery<HTMLButtonElement>("#cancel-link");
const markerMenuElement = mustQuery<HTMLElement>("#marker-menu");
const actionMenuElement = mustQuery<HTMLElement>("#action-menu");
const selectionPeekElement = mustQuery<HTMLElement>("#selection-peek");
const floatingEditorElement = mustQuery<HTMLElement>("#floating-editor");
const navigationPalette = mustQuery<HTMLElement>("#matrix-navigation-palette");
const navigationSearch = mustQuery<HTMLInputElement>("#matrix-navigation-search");
const navigationResults = mustQuery<HTMLElement>("#matrix-navigation-results");
const navigationActions = mustQuery<HTMLElement>("#matrix-navigation-actions");
const navigationClose = mustQuery<HTMLButtonElement>("#matrix-navigation-close");
const navigationRowScope = mustQuery<HTMLElement>("#matrix-row-scope");
const navigationViewSummary = mustQuery<HTMLElement>("#matrix-view-summary");
const navigationColumnSummary = mustQuery<HTMLElement>("#matrix-column-summary");
const navigationColumnChooserToggle = mustQuery<HTMLButtonElement>("#matrix-column-chooser-toggle");
const navigationColumnChoices = mustQuery<HTMLElement>("#matrix-column-choices");
const navigationSavedViews = mustQuery<HTMLElement>("#matrix-saved-views");
const activityCenterElement = mustQuery<HTMLElement>("#activity-center");
const activityCenterClose = mustQuery<HTMLButtonElement>("#activity-center-close");
const activityCenterTabs = mustQuery<HTMLElement>("#activity-center-tabs");
const activityCenterSummary = mustQuery<HTMLElement>("#activity-center-summary");
const activityCenterList = mustQuery<HTMLElement>("#activity-center-list");

applyPlanningPanelLayout();

cancelLinkButton.addEventListener("click", () => {
  cancelLinkFromHere();
});

panelToggle.addEventListener("click", () => {
  panelCollapsed = !panelCollapsed;
  writeNavigatorCollapsed(localStorage, panelCollapsed);
  render();
});

matrixFindToggle.addEventListener("click", () => {
  navigationPaletteOpen ? closeNavigationPalette() : openNavigationPalette();
});

activityCenterToggle.addEventListener("click", () => {
  if (activityCenterOpen) {
    closeActivityCenter();
    return;
  }
  openActivityCenter();
  void loadInbox();
});

activityCenterClose.addEventListener("click", closeActivityCenter);

activityCenterTabs.addEventListener("click", (event) => {
  const button = event.target instanceof Element
    ? event.target.closest<HTMLButtonElement>("[data-activity-tab]")
    : undefined;
  const tab = button?.dataset.activityTab as ActivityCenterTab | undefined;
  if (!tab || tab === activityCenterTab) return;
  activityCenterTab = tab;
  if (tab === "inbox") {
    void loadInbox();
  }
  renderActivityCenter();
});

activityCenterList.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : undefined;
  const handoff = target?.closest<HTMLButtonElement>("[data-handoff-action]");
  if (handoff?.dataset.handoffAction) {
    event.preventDefault();
    void submitHandoffAction(handoff);
    return;
  }
  const trash = target?.closest<HTMLButtonElement>("[data-inbox-trash]");
  if (trash?.dataset.inboxTrash) {
    event.preventDefault();
    void trashInboxItem(trash.dataset.inboxTrash);
    return;
  }
  const mailButton = target?.closest<HTMLButtonElement>("[data-inbox-mail-id]");
  if (mailButton?.dataset.inboxMailId) {
    void openInboxMail(mailButton.dataset.inboxMailId);
    return;
  }
  const button = target?.closest<HTMLButtonElement>("[data-activity-item-id]");
  const itemId = button?.dataset.activityItemId;
  if (!itemId || !button) return;
  const inboxItem = inboxItems.find((candidate) => candidate.id === itemId);
  if (inboxItem) {
    void activateInboxItem(inboxItem, button.getBoundingClientRect());
    return;
  }
  const item = activityCenterItems().find((candidate) => candidate.id === itemId);
  if (item) activateActivityCenterItem(item, button.getBoundingClientRect());
});

navigationClose.addEventListener("click", closeNavigationPalette);

navigationSearch.addEventListener("input", () => {
  navigationQuery = navigationSearch.value;
  navigationResultIndex = 0;
  renderNavigationResults();
});

navigationSearch.addEventListener("keydown", (event) => {
  const results = currentNavigationResults();
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (results.length) {
      const step = event.key === "ArrowDown" ? 1 : -1;
      navigationResultIndex = (navigationResultIndex + step + results.length) % results.length;
      renderNavigationResults();
    }
    return;
  }
  if (event.key === "Enter" && results[navigationResultIndex]) {
    event.preventDefault();
    activateNavigationResult(results[navigationResultIndex]);
  }
});

navigationResults.addEventListener("click", (event) => {
  const button = event.target instanceof Element
    ? event.target.closest<HTMLButtonElement>("[data-navigation-index]")
    : undefined;
  const index = Number(button?.dataset.navigationIndex);
  const result = currentNavigationResults()[index];
  if (result) activateNavigationResult(result);
});

navigationActions.addEventListener("click", (event) => {
  const button = event.target instanceof Element
    ? event.target.closest<HTMLButtonElement>("[data-navigation-action]")
    : undefined;
  if (button?.dataset.navigationAction) {
    applyNavigationAction(button.dataset.navigationAction);
  }
});

navigationRowScope.addEventListener("click", (event) => {
  const button = event.target instanceof Element
    ? event.target.closest<HTMLButtonElement>("[data-row-scope]")
    : undefined;
  const scope = button?.dataset.rowScope as MatrixRowScope | undefined;
  if (!scope || scope === matrixRowScope) return;
  matrixRowScope = scope;
  navigationFocus = undefined;
  interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined };
  saveMatrixViewPreferences();
  render();
  requestAnimationFrame(() => navigationSearch.focus());
});

navigationColumnChooserToggle.addEventListener("click", () => {
  navigationColumnChooserOpen = !navigationColumnChooserOpen;
  renderNavigationPalette();
});

navigationPalette.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : undefined;
  const savedViewAction = target?.closest<HTMLButtonElement>("[data-saved-view-action]")?.dataset.savedViewAction;
  if (savedViewAction === "new") {
    savedViewEditorOpen = true;
    renderNavigationPalette();
    requestAnimationFrame(() => navigationSavedViews.querySelector<HTMLInputElement>("#saved-view-name")?.select());
    return;
  }
  if (savedViewAction === "cancel") {
    savedViewEditorOpen = false;
    renderNavigationPalette();
    return;
  }
  if (savedViewAction === "save") {
    saveNamedWorkspaceView();
    return;
  }
  const applyViewId = target?.closest<HTMLButtonElement>("[data-apply-view-id]")?.dataset.applyViewId;
  if (applyViewId) {
    applyNamedWorkspaceView(applyViewId);
    return;
  }
  const deleteViewId = target?.closest<HTMLButtonElement>("[data-delete-view-id]")?.dataset.deleteViewId;
  if (deleteViewId) {
    removeNamedWorkspaceView(deleteViewId);
    return;
  }
  const quickAction = target?.closest<HTMLButtonElement>("[data-column-quick-action]")?.dataset.columnQuickAction;
  if (quickAction) {
    applyColumnQuickAction(quickAction);
    return;
  }
  const columnButton = target?.closest<HTMLButtonElement>("[data-view-column-id]");
  const columnId = columnButton?.dataset.viewColumnId;
  const side = columnButton?.dataset.viewColumnSide;
  if (columnId && (side === "primary" || side === "secondary")) {
    toggleViewColumn(side, columnId);
  }
});

navigationPalette.addEventListener("keydown", (event) => {
  if (!(event.target instanceof HTMLInputElement) || event.target.id !== "saved-view-name") return;
  if (event.key === "Enter") {
    event.preventDefault();
    saveNamedWorkspaceView();
  } else if (event.key === "Escape") {
    event.preventDefault();
    savedViewEditorOpen = false;
    renderNavigationPalette();
  }
});

matrixScroll.addEventListener("scroll", () => {
  if (syncingVerticalScroll || !ganttStageElement) {
    return;
  }
  syncingVerticalScroll = true;
  ganttStageElement.scrollTop = matrixScroll.scrollTop;
  requestAnimationFrame(() => {
    syncingVerticalScroll = false;
  });
});

planningResizer.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  planningPanelOpen = true;
  planningResize = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startWidth: planningPanelWidth,
  };
  applyPlanningPanelLayout();
  planningResizer.setPointerCapture(event.pointerId);
  document.body.classList.add("planning-resizing");
  window.addEventListener("mousemove", handlePlanningMouseMove);
  window.addEventListener("mouseup", endPlanningMouseResize, { once: true });
});

planningResizer.addEventListener("pointermove", (event) => {
  if (!planningResize || planningResize.pointerId !== event.pointerId) {
    return;
  }
  planningPanelWidth = clampPlanningWidth(planningResize.startWidth + planningResize.startX - event.clientX);
  applyPlanningPanelLayout();
});

planningResizer.addEventListener("pointerup", endPlanningResize);
planningResizer.addEventListener("pointercancel", endPlanningResize);
planningResizer.addEventListener("lostpointercapture", endPlanningResize);

planningResizer.addEventListener("mousedown", (event) => {
  if (event.button !== 0 || planningResize) {
    return;
  }
  event.preventDefault();
  planningPanelOpen = true;
  planningResize = {
    pointerId: -1,
    startX: event.clientX,
    startWidth: planningPanelWidth,
  };
  applyPlanningPanelLayout();
  document.body.classList.add("planning-resizing");
  window.addEventListener("mousemove", handlePlanningMouseMove);
  window.addEventListener("mouseup", endPlanningMouseResize, { once: true });
});

planningHandle.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});

planningHandle.addEventListener("mousedown", (event) => {
  event.stopPropagation();
});

planningHandle.addEventListener("click", () => {
  planningPanelOpen = !planningPanelOpen;
  schedulerNotice = "";
  applyPlanningPanelLayout();
  render();
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "f") {
    event.preventDefault();
    openNavigationPalette();
    return;
  }
  if (event.key === "Escape" && activityCenterOpen) {
    closeActivityCenter();
    return;
  }
  if (event.key === "Escape" && navigationPaletteOpen) {
    closeNavigationPalette();
    return;
  }
  if (event.key === "Escape" && ganttSimulation) {
    discardGanttSimulation();
    return;
  }
  if (event.key === "Escape" && isLinkingFromHere()) {
    cancelLinkFromHere();
    return;
  }
  if (event.key === "Escape" && (markerMenu || actionMenu || rowEditor)) {
    markerMenu = undefined;
    actionMenu = undefined;
    rowEditor = undefined;
    render();
    return;
  }
  if (event.key === "Escape" && interaction.selection.type !== "none") {
    interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined, toolMode: "select" };
    selectionPeekPosition = undefined;
    dismissSelectionPeek();
    render();
  }
});

document.addEventListener("click", (event) => {
  const target = event.target;
  const eventPath = event.composedPath();
  if (
    navigationPaletteOpen &&
    !eventPath.includes(navigationPalette) &&
    !eventPath.includes(matrixFindToggle)
  ) {
    closeNavigationPalette();
  }
  if (
    activityCenterOpen &&
    !eventPath.includes(activityCenterElement) &&
    !eventPath.includes(activityCenterToggle)
  ) {
    closeActivityCenter();
  }
  if (!markerMenu && !actionMenu) {
    return;
  }
  if (target instanceof Element && target.closest("#marker-menu, #action-menu, #floating-editor, #selection-peek")) {
    return;
  }
  markerMenu = undefined;
  actionMenu = undefined;
  render();
});

markerMenuElement.addEventListener("keydown", (event) => {
  const buttons = Array.from(markerMenuElement.querySelectorAll<HTMLButtonElement>("[role='menuitem']"));
  const currentIndex = buttons.findIndex((button) => button === document.activeElement);
  if (!buttons.length || currentIndex === -1) {
    return;
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
    event.preventDefault();
    const nextIndex = nextMenuIndex(event.key, currentIndex, buttons.length);
    buttons[nextIndex]?.focus();
  }
});

window.addEventListener("resize", positionActiveMarkerMenu);
window.visualViewport?.addEventListener("resize", positionActiveMarkerMenu);
window.visualViewport?.addEventListener("scroll", positionActiveMarkerMenu);
window.addEventListener("resize", positionActiveFloatingEditor);
window.visualViewport?.addEventListener("resize", positionActiveFloatingEditor);
window.visualViewport?.addEventListener("scroll", positionActiveFloatingEditor);
window.addEventListener("resize", positionNavigationPalette);
window.visualViewport?.addEventListener("resize", positionNavigationPalette);
window.visualViewport?.addEventListener("scroll", positionNavigationPalette);
window.addEventListener("resize", positionActivityCenter);
window.visualViewport?.addEventListener("resize", positionActivityCenter);
window.visualViewport?.addEventListener("scroll", positionActivityCenter);

void initialize();

async function initialize(): Promise<void> {
  const query = new URLSearchParams(location.search);
  const preferredProjectId = query.get("projectId") ?? query.get("project") ?? undefined;
  const preferredSecondaryProjectId = query.get("projectId2") ?? query.get("project2") ?? query.get("secondaryProjectId") ?? undefined;
  try {
    if (sicpariMode) {
      if (liveSession && query.get("live") === "1") {
        try {
          const liveAdapter = createLiveAdapter(liveSession);
          const seed = await liveAdapter.seedSicpari();
          adapter = liveAdapter;
          infoMessage = "SICPARI live data";
          projects = await adapter.loadProjects();
          selectedProjectId = seed.productProjectId;
          currentView = await loadWorkspaceView(selectedProjectId);
          selectedSecondaryProjectId = seed.productionProjectId;
          secondaryView = await adapter.loadProjectView(selectedSecondaryProjectId);
          sicpariLiveCrossLinks = seed.crossLinks;
          restoreMatrixViewPreferences();
          render();
          return;
        } catch (error) {
          errorMessage = `Live SICPARI data could not be loaded, so the fixture is shown: ${messageFromError(error)}`;
        }
      }
      adapter = createMockCommunigramApi([sicpariProductView, sicpariProductionSystemView]);
      infoMessage = "SICPARI demo mode";
      sicpariLiveCrossLinks = undefined;
      projects = await adapter.loadProjects();
      selectedProjectId = sicpariProductView.project.id;
      currentView = await loadWorkspaceView(selectedProjectId);
      selectedSecondaryProjectId = sicpariProductionSystemView.project.id;
      secondaryView = await adapter.loadProjectView(selectedSecondaryProjectId);
      restoreMatrixViewPreferences();
      render();
      return;
    }
    if (shouldUseLiveData(query)) {
      const liveInput = resolveLiveSessionInput(query, liveSession);
      liveSession = await loginWithApiLog(liveInput);
      storeSession(liveSession);
      adapter = createLiveAdapter(liveSession);
      infoMessage = "Live server mode";
    }
    projects = await adapter.loadProjects();
    const resolvedProjectIds = resolveBackToBackProjectIds(projects, preferredProjectId, preferredSecondaryProjectId);
    const requestedProjectId = preferredProjectId || resolvedProjectIds.primaryProjectId;
    selectedProjectId = backToBackMode
      ? requestedProjectId || projects[0]?.id || currentView.project.id
      : preferredProjectId || MY_WORK_PROJECT_ID;
    currentView = await loadWorkspaceView(selectedProjectId);
    selectedSecondaryProjectId = backToBackMode ? resolvedProjectIds.secondaryProjectId : undefined;
    secondaryView = selectedSecondaryProjectId ? await adapter.loadProjectView(selectedSecondaryProjectId) : undefined;
    restoreMatrixViewPreferences();
    await loadEnterpriseTrees();
  } catch (error) {
    errorMessage = messageFromError(error);
    adapter = createMockCommunigramApi(sampleProjectView);
    projects = await adapter.loadProjects();
    selectedProjectId = MY_WORK_PROJECT_ID;
    currentView = await loadWorkspaceView(MY_WORK_PROJECT_ID);
    selectedSecondaryProjectId = undefined;
    secondaryView = undefined;
    infoMessage = "Mock data mode";
    restoreMatrixViewPreferences();
    await loadEnterpriseTrees();
  }
  render();
}

function render(): void {
  const primaryDisplayView = displayedPrimaryView();
  const matrix = matrixProjection();
  const primaryWorkflowEntryAnimation = workflowEntryReplayProjectIds.delete(selectedProjectId);
  const primaryWorkflow = buildMatrixWorkflowPresentation(
    primaryDisplayView,
    matrix,
    activitiesForProject(selectedProjectId),
    workflowPulseByProject.get(selectedProjectId),
  );
  const selectedRowId = rowIdFromSelection(interaction.selection);
  const selectedColumnId = columnIdFromSelection(interaction.selection);
  const selectedCell = cellFromSelection(interaction.selection);
  const selectedMarker = markerFromSelection(interaction.selection);
  const focusedPrimaryRowId = navigationFocus?.side === "primary" && navigationFocus.type === "row"
    ? navigationFocus.id
    : undefined;
  const focusedPrimaryColumnId = navigationFocus?.side === "primary" && navigationFocus.type === "column"
    ? navigationFocus.id
    : undefined;
  const focusedSecondaryRowId = navigationFocus?.side === "secondary" && navigationFocus.type === "row"
    ? navigationFocus.id
    : undefined;
  const focusedSecondaryColumnId = navigationFocus?.side === "secondary" && navigationFocus.type === "column"
    ? navigationFocus.id
    : undefined;
  const selectedRelationshipId = interaction.selection.type === "relationship" ? interaction.selection.relationshipId : undefined;
  const parsedRelationshipSelection = selectedRelationshipId ? parseRelationshipSelectionId(selectedRelationshipId) : undefined;
  const primarySelectedRelationshipId =
    parsedRelationshipSelection?.side === "primary" && !isBackToBackCrossLinkId(selectedRelationshipId)
      ? parsedRelationshipSelection.relationshipId
      : undefined;
  const secondarySelectedRelationshipId =
    parsedRelationshipSelection?.side === "secondary" ? parsedRelationshipSelection.relationshipId : undefined;

  shell.classList.toggle("navigator-bookend", navigatorChromeMode === "bookend");
  shell.classList.toggle("navigator-classic", navigatorChromeMode === "classic");
  shell.classList.toggle("panel-collapsed", panelCollapsed);
  shell.classList.toggle("inspector-open", false);
  shell.classList.toggle("planning-open", planningPanelOpen);
  shell.classList.toggle("planning-closed", !planningPanelOpen);
  renderPanelToggle();
  panel.setAttribute("aria-expanded", String(!panelCollapsed));
  planningHandle.setAttribute("aria-label", planningPanelOpen ? "Hide time planning" : "Show time planning");
  planningHandle.setAttribute("title", planningPanelOpen ? "Hide time planning" : "Show time planning");
  planningHandle.setAttribute("aria-expanded", String(planningPanelOpen));
  planningPanel.setAttribute("aria-hidden", String(!planningPanelOpen));

  inlineMessage.hidden = !errorMessage && !actionNotice;
  inlineMessage.textContent = errorMessage || actionNotice;
  inlineMessage.classList.toggle("error", Boolean(errorMessage));
  const linking = isLinkingFromHere();
  linkingBanner.hidden = !linking || Boolean(errorMessage);
  linkingBannerCopy.textContent = linking
    ? `Linking from ${selectedRowTitle(interaction.pendingRelationshipSourceId ?? "")}. Click the successor row.`
    : "";

  renderObjectPanel(matrix);
  renderPlanningPanel(matrix, selectedRowId, primaryDisplayView);
  renderInspector(matrix);
  const primaryMatrixHandlers = {
    toggleRow(rowId: string) {
      navigationFocus = undefined;
      toggleSetValue(collapsedRowIds, rowId);
      saveMatrixViewPreferences();
      render();
    },
    toggleColumn(columnId: string) {
      navigationFocus = undefined;
      toggleSetValue(collapsedColumnIds, columnId);
      saveMatrixViewPreferences();
      render();
    },
    selectRow(rowId: string, position?: ClientPosition) {
      handleHit({ type: "row", rowId }, position);
    },
    selectColumn(columnId: string, position?: ClientPosition) {
      handleHit({ type: "column", columnId }, position);
    },
    selectCell(rowId: string, columnId: string, position?: ClientPosition) {
      handleHit({ type: "cell", rowId, columnId }, position);
    },
    selectMarker(rowId: string, columnId: string, position?: ClientPosition) {
      handleHit({ type: "marker", rowId, columnId }, position);
    },
    selectRelationship(relationshipId: string, position?: ClientPosition) {
      handleHit({ type: "relationship", relationshipId }, position);
    },
    createRelationship(predecessorRowId: string, successorRowId: string, context?: RelationshipDragContext) {
      handleBackToBackOrPrimaryRelationshipDrag(predecessorRowId, successorRowId, context);
    },
    openMarkerMenu(rowId: string, columnId: string, position: { x: number; y: number }) {
      showMarkerMenu(rowId, columnId, position);
    },
    openRowEditor(rowId: string, position: ClientPosition) {
      openRowDetailsEditor(rowId, position);
    },
    openContextMenu(target: SvgMatrixContextTarget, position: ClientPosition) {
      showMatrixContextMenu(target, position);
    },
  };
  const primaryMatrixOptions = {
      selectedRowId: focusedPrimaryRowId ?? selectedRowId,
      selectedColumnId: focusedPrimaryColumnId ?? selectedColumnId,
      selectedCell,
      selectedMarker,
      selectedRelationshipId: primarySelectedRelationshipId,
      pendingRelationshipSourceId: interaction.pendingRelationshipSourceId,
      showPendingRelationshipSourceHighlight: isLinkingFromHere(),
      matrixSide: "primary" as const,
      relationshipDragEnabled: !savingKey,
      activityExperiment: activityExperimentEnabled,
      activityVariant: activityAnimationVariant,
      workflow: primaryWorkflow,
      workflowEntryAnimation: primaryWorkflowEntryAnimation,
      myColumnId: currentView.currentUserColumnId
        ? matrix.visibleColumnFor(currentView.currentUserColumnId)
        : undefined,
    };

  if (backToBackMode) {
    const rightView = backToBackSecondaryView();
    const secondaryDisplayView = displayedSecondaryView();
    const secondaryMatrix = projectCommunigramMatrix(secondaryDisplayView, {
      collapsedRowIds: secondaryCollapsedRowIds,
      collapsedColumnIds: secondaryCollapsedColumnIds,
    });
    const secondaryWorkflow = buildMatrixWorkflowPresentation(
      secondaryDisplayView,
      secondaryMatrix,
      activitiesForProject(selectedSecondaryProjectId ?? rightView.project.id),
      workflowPulseByProject.get(selectedSecondaryProjectId ?? rightView.project.id),
    );
    const secondaryWorkflowEntryAnimation = workflowEntryReplayProjectIds.delete(
      selectedSecondaryProjectId ?? rightView.project.id,
    );
    const stableCrossLinks = builtInBackToBackCrossLinks(matrix, secondaryMatrix);
    const crossLinks = visibleBackToBackCrossLinks(stableCrossLinks, userBackToBackCrossLinks, deletedBackToBackCrossLinkIds);
    renderBackToBackSvgMatrix(
      matrixHost,
      matrix,
      secondaryMatrix,
      primaryMatrixHandlers,
      secondaryMatrixHandlers(),
      {
        crossLinks,
        onOpenCrossLinkContextMenu(relationshipId, position) {
          showActionMenu({ type: "relationship", relationshipId }, position);
        },
        onSelectCrossLink(relationshipId, position) {
          handleHit({ type: "relationship", relationshipId }, position);
        },
        primaryOptions: primaryMatrixOptions,
        selectedCrossLinkId: isBackToBackCrossLinkId(selectedRelationshipId) ? selectedRelationshipId : undefined,
        secondaryOptions: {
          selectedRowId: focusedSecondaryRowId,
          selectedColumnId: focusedSecondaryColumnId,
          selectedRelationshipId: secondarySelectedRelationshipId,
          matrixSide: "secondary",
          visualTone: "secondary",
          relationshipDragEnabled: !savingKey,
          workflow: secondaryWorkflow,
          workflowEntryAnimation: secondaryWorkflowEntryAnimation,
          myColumnId: rightView.currentUserColumnId
            ? secondaryMatrix.visibleColumnFor(rightView.currentUserColumnId)
            : undefined,
        },
      },
    );
    centerBackToBackSeamOnFirstRender(matrix, secondaryMatrix);
  } else {
    renderSvgMatrix(matrixHost, matrix, primaryMatrixHandlers, primaryMatrixOptions);
  }
  renderMarkerMenu();
  renderActionMenu();
  renderSelectionPeek(matrix, primaryWorkflow);
  renderFloatingEditor();
  renderNavigationPalette();
  renderActivityCenter();
  void ensureProjectActivities(selectedProjectId);
  if (backToBackMode && selectedSecondaryProjectId) {
    void ensureProjectActivities(selectedSecondaryProjectId);
  }
}

function openActivityCenter(): void {
  closeNavigationPalette();
  activityCenterOpen = true;
  markerMenu = undefined;
  actionMenu = undefined;
  renderActivityCenter();
  requestAnimationFrame(() => {
    activityCenterTabs
      .querySelector<HTMLButtonElement>(`[data-activity-tab="${activityCenterTab}"]`)
      ?.focus();
  });
}

function closeActivityCenter(): void {
  activityCenterOpen = false;
  activityCenterElement.hidden = true;
  activityCenterToggle.setAttribute("aria-expanded", "false");
  activityCenterToggle.classList.remove("selected");
}

function renderActivityCenter(): void {
  const model = activityCenterModel();
  const inboxCount = inboxItems.length + inboxMail.length;
  const unreadCount = inboxItems.filter((item) => item.unread).length + inboxMail.filter((item) => item.unread).length;
  const count = model.actionCount + unreadCount;
  activityCenterBadge.hidden = count === 0;
  activityCenterBadge.textContent = count > 99 ? "99+" : String(count);
  activityCenterToggle.classList.toggle("has-activity", count > 0);
  activityCenterToggle.classList.toggle("selected", activityCenterOpen);
  activityCenterToggle.setAttribute("aria-expanded", String(activityCenterOpen));
  activityCenterToggle.setAttribute(
    "aria-label",
    count ? `Project activity, ${count} item${count === 1 ? "" : "s"} need attention` : "Project activity",
  );
  activityCenterToggle.setAttribute(
    "title",
    count ? `${count} item${count === 1 ? "" : "s"} need attention` : "Project activity",
  );
  activityCenterElement.hidden = !activityCenterOpen;
  if (!activityCenterOpen) return;

  const items =
    activityCenterTab === "inbox"
      ? []
      : activityCenterTab === "action"
        ? model.action
        : model.recent;
  activityCenterTabs.innerHTML = `
    <button type="button" role="tab" data-activity-tab="inbox" aria-selected="${activityCenterTab === "inbox"}">
      Inbox
      ${inboxCount ? `<span>${unreadCount || inboxCount}</span>` : ""}
    </button>
    <button type="button" role="tab" data-activity-tab="action" aria-selected="${activityCenterTab === "action"}">
      ${isMyWorkWorkspace() ? "My work" : "This project"}
      ${model.actionCount ? `<span>${model.actionCount}</span>` : ""}
    </button>
    <button type="button" role="tab" data-activity-tab="recent" aria-selected="${activityCenterTab === "recent"}">
      Recent
    </button>
  `;
  activityCenterSummary.innerHTML =
    activityCenterTab === "inbox"
      ? inboxWorkbenchMarkup()
      : activityCenterTab === "action"
        ? model.actionCount
          ? `${model.actionCount} item${model.actionCount === 1 ? "" : "s"} to review${isMyWorkWorkspace() ? " across your deliverables" : ` in the visible project${backToBackMode ? "s" : ""}`}. Accept, request changes, or send without leaving this list.`
          : isMyWorkWorkspace()
            ? "Nothing needs your attention on your deliverables."
            : "Nothing needs your attention in this project."
        : model.recent.length
          ? "Latest delivery, decision, and progress changes."
          : "No project activity has been recorded yet.";
  activityCenterList.setAttribute("role", "list");
  const visibleInbox = visibleInboxItems();
  const visibleMail = inboxFolder === "mail" || inboxFolder === "all" ? inboxMail : [];
  const emptyTitle =
    activityCenterTab === "inbox"
      ? inboxFolder === "mail"
        ? "Mail is empty"
        : "Inbox is clear"
      : activityCenterTab === "action"
        ? "You are caught up"
        : "No recent activity";
  const emptyDetail =
    activityCenterTab === "inbox"
      ? inboxFolder === "mail"
        ? "Mail sent through Communigram appears here via Mailpit."
        : "Messages, validation, alerts, and due dates from every project will appear here."
      : activityCenterTab === "action"
        ? "New decisions, risks, and schedule exceptions will appear here."
        : "Delivery and progress updates will appear here as work advances.";
  const listMarkup =
    activityCenterTab === "inbox"
      ? `${visibleInbox.map(inboxItemMarkup).join("")}${visibleMail.map(inboxMailMarkup).join("")}`
      : items.map(activityCenterItemMarkup).join("");
  activityCenterList.innerHTML = listMarkup
    ? listMarkup
    : `<div class="activity-center-empty">
        <span class="activity-center-empty-icon" aria-hidden="true"></span>
        <strong>${emptyTitle}</strong>
        <p>${emptyDetail}</p>
      </div>`;
  bindInboxWorkbench();
  positionActivityCenter();
}

function activityCenterModel() {
  const sources: ActivityCenterSource[] = [
    {
      side: "primary" as const,
      view: currentView,
      activities: activitiesForProject(selectedProjectId),
    },
  ];
  if (backToBackMode) {
    const view = backToBackSecondaryView();
    sources.push({
      side: "secondary" as const,
      view,
      activities: activitiesForProject(selectedSecondaryProjectId ?? view.project.id),
    });
  }
  return buildProjectActivityCenter(sources);
}

function activityCenterItems(): ActivityCenterItem[] {
  const model = activityCenterModel();
  return [...model.action, ...model.recent];
}

function inboxItemMarkup(item: InboxItem): string {
  const handoff = enrichedInboxHandoff(item);
  const meta = [item.projectLabel, item.date ? formatActivityCenterDate(item.date) : ""].filter(Boolean);
  const heading = item.rowLabel || item.projectLabel;
  return `
    <div class="activity-center-item-wrap" role="listitem">
      <button class="activity-center-item ${escapeHtml(handoff.kind)} ${item.unread ? "unread" : ""}" type="button"
        data-activity-item-id="${escapeHtml(item.id)}">
        <span class="activity-center-item-icon" aria-hidden="true"></span>
        <span class="activity-center-item-copy">
          <span class="activity-center-item-title">${escapeHtml(item.title)}</span>
          <strong>${escapeHtml(heading)}</strong>
          <small>${escapeHtml(item.detail)}</small>
        </span>
        ${meta.length ? `<span class="activity-center-item-meta">${meta.map(escapeHtml).join("<br>")}</span>` : ""}
      </button>
      ${handoffPanelMarkup({
        id: item.id,
        kind: handoff.kind,
        rowId: item.rowId,
        projectId: item.projectId,
        relationshipId: handoff.relationshipId,
        canRequestValidation: item.canRequestValidation,
      })}
      ${item.canTrash ? `<button class="activity-center-trash" type="button" data-inbox-trash="${escapeHtml(item.id)}" aria-label="Move to trash">×</button>` : ""}
    </div>
  `;
}

function inboxMailMarkup(item: InboxMailItem): string {
  return `
    <div class="activity-center-item-wrap" role="listitem">
      <button class="activity-center-item mail ${item.unread ? "unread" : ""} ${selectedMail?.id === item.id ? "selected" : ""}" type="button"
        data-inbox-mail-id="${escapeHtml(item.id)}">
        <span class="activity-center-item-icon" aria-hidden="true"></span>
        <span class="activity-center-item-copy">
          <span class="activity-center-item-title">Mail</span>
          <strong>${escapeHtml(item.subject || "(no subject)")}</strong>
          <small>${escapeHtml(item.from)} — ${escapeHtml(item.snippet || "")}</small>
        </span>
        <span class="activity-center-item-meta">${escapeHtml(item.date ? formatActivityCenterDate(item.date) : "")}</span>
      </button>
    </div>
    ${
      selectedMail?.id === item.id
        ? `<article class="inbox-mail-body"><p>${escapeHtml(selectedMail.body || selectedMail.snippet || "Open to read this mail.")}</p></article>`
        : ""
    }
  `;
}

function visibleInboxItems(): InboxItem[] {
  if (inboxFolder === "mail") {
    return [];
  }
  if (inboxFolder === "all") {
    return inboxItems;
  }
  return inboxItems.filter((item) => (item.folder || "alerts") === inboxFolder);
}

function inboxWorkbenchMarkup(): string {
  const messageCount = inboxItems.filter((item) => item.folder === "messages").length;
  const alertCount = inboxItems.filter((item) => (item.folder || "alerts") === "alerts").length;
  if (inboxLoading) {
    return `<p>Loading your inbox and mail...</p>`;
  }
  return `
    <p>${inboxItems.length + inboxMail.length ? `${inboxItems.length + inboxMail.length} item${inboxItems.length + inboxMail.length === 1 ? "" : "s"} across messages, alerts, and mail.` : "Nothing waiting for you across projects."}</p>
    <div class="inbox-folders" role="tablist" aria-label="Inbox folders">
      ${inboxFolderButton("all", "All", inboxItems.length + inboxMail.length)}
      ${inboxFolderButton("messages", "Messages", messageCount)}
      ${inboxFolderButton("alerts", "Alerts", alertCount)}
      ${inboxFolderButton("mail", "Mail", inboxMail.length)}
    </div>
    <div class="inbox-compose">
      <button class="text-button" type="button" id="inbox-compose-toggle">${inboxComposeOpen ? "Close compose" : "Compose"}</button>
      ${inboxComposeOpen ? inboxComposeFormMarkup() : ""}
    </div>
  `;
}

function inboxFolderButton(id: typeof inboxFolder, label: string, count: number): string {
  return `<button type="button" data-inbox-folder="${id}" aria-selected="${inboxFolder === id}">${escapeHtml(label)}${count ? ` <small>${count}</small>` : ""}</button>`;
}

function inboxComposeFormMarkup(): string {
  const resources = enterpriseTrees?.resources ?? [];
  const taskLines = currentView.lines.filter((line) => line.type === "task" || line.type === "milestone");
  if (inboxComposeMode === "mail") {
    return `
      <form class="inbox-compose-form" id="inbox-compose-form">
        <div class="inbox-compose-modes">
          <button type="button" data-inbox-compose-mode="message">Message</button>
          <button type="button" data-inbox-compose-mode="mail" class="selected">Mail</button>
        </div>
        <label>To <input name="to" type="email" required placeholder="name@company.com"></label>
        <label>Subject <input name="subject" placeholder="Subject"></label>
        <label>Message <textarea name="body" rows="3" required placeholder="Write the email"></textarea></label>
        <button class="secondary-button" type="submit">Send mail</button>
      </form>
    `;
  }
  return `
    <form class="inbox-compose-form" id="inbox-compose-form">
      <div class="inbox-compose-modes">
        <button type="button" data-inbox-compose-mode="message" class="selected">Message</button>
        <button type="button" data-inbox-compose-mode="mail">Mail</button>
      </div>
      <label>Task
        <select name="rowId" required>
          ${taskLines.map((line) => `<option value="${escapeHtml(line.id)}">${escapeHtml(line.shortName ? `${line.shortName} - ${line.name}` : line.name)}</option>`).join("")}
        </select>
      </label>
      <label>To
        <select name="recipientId" required>
          ${resources.map((resource) => `<option value="${escapeHtml(resource.id)}">${escapeHtml(resource.label)}</option>`).join("")}
        </select>
      </label>
      <label>Message <textarea name="body" rows="3" required placeholder="Write to this resource">${inboxReplyId ? "" : ""}</textarea></label>
      <button class="secondary-button" type="submit">Send message</button>
    </form>
  `;
}

function bindInboxWorkbench(): void {
  if (activityCenterTab !== "inbox") {
    return;
  }
  activityCenterSummary.querySelectorAll<HTMLButtonElement>("[data-inbox-folder]").forEach((button) => {
    button.addEventListener("click", () => {
      inboxFolder = (button.dataset.inboxFolder as typeof inboxFolder) || "all";
      selectedMail = undefined;
      renderActivityCenter();
    });
  });
  activityCenterSummary.querySelector<HTMLButtonElement>("#inbox-compose-toggle")?.addEventListener("click", () => {
    inboxComposeOpen = !inboxComposeOpen;
    if (inboxComposeOpen && !enterpriseTrees) {
      void loadEnterpriseTrees().then(() => renderActivityCenter());
    }
    renderActivityCenter();
  });
  activityCenterSummary.querySelectorAll<HTMLButtonElement>("[data-inbox-compose-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      inboxComposeMode = button.dataset.inboxComposeMode === "mail" ? "mail" : "message";
      renderActivityCenter();
    });
  });
  activityCenterSummary.querySelector<HTMLFormElement>("#inbox-compose-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    if (inboxComposeMode === "mail") {
      void sendInboxMail({
        to: String(data.get("to") ?? ""),
        subject: String(data.get("subject") ?? ""),
        body: String(data.get("body") ?? ""),
      });
      return;
    }
    void sendInboxMessage({
      projectId: selectedProjectId,
      rowId: String(data.get("rowId") ?? ""),
      recipientIds: [String(data.get("recipientId") ?? "")],
      body: String(data.get("body") ?? ""),
      parentId: inboxReplyId || undefined,
    });
  });
}

function applyInboxPayload(payload: InboxPayload): void {
  inboxItems = payload.items ?? [];
  inboxMail = payload.mail ?? [];
}

async function loadInbox(): Promise<void> {
  if (inboxLoading) {
    return;
  }
  inboxLoading = true;
  renderActivityCenter();
  try {
    applyInboxPayload(await adapter.loadInbox());
  } catch (error) {
    inboxItems = [];
    inboxMail = [];
    errorMessage = messageFromError(error);
  } finally {
    inboxLoading = false;
    renderActivityCenter();
  }
}

async function sendInboxMessage(request: {
  projectId: string;
  rowId: string;
  recipientIds: string[];
  body: string;
  parentId?: string;
}): Promise<void> {
  if (!adapter.sendInboxMessage) {
    errorMessage = "Sending messages needs the live browser API.";
    renderActivityCenter();
    return;
  }
  try {
    applyInboxPayload(await adapter.sendInboxMessage(request));
    inboxComposeOpen = false;
    inboxReplyId = "";
    inboxFolder = "messages";
    infoMessage = "Message sent.";
  } catch (error) {
    errorMessage = messageFromError(error);
  }
  render();
}

async function sendInboxMail(request: { to: string; subject: string; body: string }): Promise<void> {
  if (!adapter.sendInboxMail) {
    errorMessage = "Sending mail needs the live browser API.";
    renderActivityCenter();
    return;
  }
  try {
    applyInboxPayload(await adapter.sendInboxMail(request));
    inboxComposeOpen = false;
    inboxFolder = "mail";
    infoMessage = "Mail sent.";
  } catch (error) {
    errorMessage = messageFromError(error);
  }
  render();
}

async function trashInboxItem(id: string): Promise<void> {
  if (!adapter.updateInboxItem) {
    return;
  }
  try {
    applyInboxPayload(await adapter.updateInboxItem(id, { trash: true }));
  } catch (error) {
    errorMessage = messageFromError(error);
  }
  renderActivityCenter();
}

async function openInboxMail(id: string): Promise<void> {
  if (!adapter.loadInboxMail) {
    selectedMail = inboxMail.find((item) => item.id === id);
    renderActivityCenter();
    return;
  }
  try {
    selectedMail = await adapter.loadInboxMail(id);
    inboxMail = inboxMail.map((item) => (item.id === id ? { ...item, unread: false } : item));
  } catch (error) {
    errorMessage = messageFromError(error);
  }
  renderActivityCenter();
}

async function activateInboxItem(item: InboxItem, sourceRect: DOMRect): Promise<void> {
  if (item.unread && item.id.startsWith("msg:") && adapter.updateInboxItem) {
    try {
      applyInboxPayload(await adapter.updateInboxItem(item.id, { read: true }));
    } catch {
      item.unread = false;
    }
  }
  closeActivityCenter();
  const rowInMyWork = isMyWorkWorkspace() && currentView.lines.some((line) => line.id === item.rowId);
  if (!rowInMyWork && item.projectId && item.projectId !== selectedProjectId) {
    await selectProject(item.projectId);
  }
  const line = currentView.lines.find((candidate) => candidate.id === item.rowId);
  if (!line) {
    infoMessage = item.title;
    render();
    return;
  }
  const section = item.section === "planning" || item.section === "validation" ? item.section : "details";
  rowEditor = {
    rowId: item.rowId,
    x: Math.min(sourceRect.right + 10, window.innerWidth - 430),
    y: Math.max(8, Math.min(sourceRect.top - 28, window.innerHeight - 240)),
    section,
  };
  interaction = { ...interaction, selection: { type: "row", rowId: item.rowId }, command: undefined };
  render();
  if (section === "validation") {
    void loadTaskActivity(item.rowId, true);
  }
}

function activityCenterItemMarkup(item: ActivityCenterItem): string {
  const meta = [
    backToBackMode || isMyWorkWorkspace() ? item.projectLabel : "",
    item.date ? formatActivityCenterDate(item.date) : "",
  ].filter(Boolean);
  return `
    <div class="activity-center-item-wrap" role="listitem">
      <button class="activity-center-item ${item.kind}" type="button"
        data-activity-item-id="${escapeHtml(item.id)}">
        <span class="activity-center-item-icon" aria-hidden="true"></span>
        <span class="activity-center-item-copy">
          <span class="activity-center-item-title">${escapeHtml(item.title)}</span>
          <strong>${escapeHtml(item.rowLabel)}</strong>
          <small>${escapeHtml(plainActivityCenterText(item.detail))}</small>
        </span>
        ${meta.length ? `<span class="activity-center-item-meta">${meta.map(escapeHtml).join("<br>")}</span>` : ""}
      </button>
      ${handoffPanelMarkup({
        id: item.id,
        kind: item.kind,
        rowId: item.rowId,
        projectId: item.projectId,
        relationshipId: item.relationshipId,
        canRequestValidation: item.canRequestValidation,
      })}
    </div>
  `;
}

function enrichedInboxHandoff(item: InboxItem): { kind: string; relationshipId?: string } {
  if (item.relationshipId) {
    return { kind: item.kind === "request" ? "decision" : item.kind, relationshipId: item.relationshipId };
  }
  const relationshipId = item.rowId ? receiverRelationshipId(currentView, item.rowId) : undefined;
  if (relationshipId) {
    return { kind: "decision", relationshipId };
  }
  return { kind: item.kind, relationshipId: item.relationshipId };
}

function handoffPanelMarkup(item: {
  id: string;
  kind: string;
  rowId: string;
  projectId: string;
  relationshipId?: string;
  canRequestValidation?: boolean;
}): string {
  const actions = handoffActionsFor(item);
  if (!actions.length || !item.rowId) return "";
  const saving = savingKey === `handoff:${item.id}`;
  const send = actions.includes("send-validation");
  const decide = actions.includes("accept");
  return `
    <div class="activity-handoff" data-handoff-id="${escapeHtml(item.id)}"
      data-handoff-row="${escapeHtml(item.rowId)}"
      data-handoff-project="${escapeHtml(item.projectId)}"
      data-handoff-relationship="${escapeHtml(item.relationshipId ?? "")}">
      <textarea data-handoff-comment rows="2" ${saving ? "disabled" : ""}
        placeholder="${send ? "What is ready for review?" : "Optional when accepting; required for changes"}"></textarea>
      <div class="activity-handoff-actions">
        ${
          decide
            ? `<button class="secondary-button" type="button" data-handoff-action="accept" ${saving ? "disabled" : ""}>Accept</button>
               <button class="secondary-button danger-subtle" type="button" data-handoff-action="request-changes" ${saving ? "disabled" : ""}>Request changes</button>`
            : ""
        }
        ${
          send
            ? `<button class="secondary-button" type="button" data-handoff-action="send-validation" ${saving ? "disabled" : ""}>${saving ? "Sending..." : "Send for validation"}</button>`
            : ""
        }
      </div>
    </div>
  `;
}

function plainActivityCenterText(value: string): string {
  if (!value.includes("<") && !value.includes("&")) return value;
  const parsed = new DOMParser().parseFromString(value, "text/html");
  return (parsed.body.textContent ?? value).replace(/\s+/g, " ").trim();
}

function activateActivityCenterItem(item: ActivityCenterItem, sourceRect: DOMRect): void {
  closeActivityCenter();
  const view = item.side === "secondary" ? backToBackSecondaryView() : currentView;
  const line = view.lines.find((candidate) => candidate.id === item.rowId);
  if (!line) return;

  if (item.side === "primary") {
    rowEditor = {
      rowId: item.rowId,
      x: Math.min(sourceRect.right + 10, window.innerWidth - 430),
      y: Math.max(8, Math.min(sourceRect.top - 28, window.innerHeight - 240)),
      section: item.editorSection,
    };
  } else {
    rowEditor = undefined;
    infoMessage = `${item.projectLabel}: ${item.title}`;
  }
  activateNavigationResult({
    side: item.side,
    type: "row",
    id: item.rowId,
    label: item.rowLabel,
    detail: item.title,
    score: 0,
  });
  if (item.side === "primary" && item.editorSection === "validation") {
    void loadTaskActivity(item.rowId);
  }
}

async function submitHandoffAction(button: HTMLButtonElement): Promise<void> {
  const panel = button.closest<HTMLElement>(".activity-handoff");
  const action = button.dataset.handoffAction as HandoffAction | undefined;
  if (!panel || !action) return;
  const rowId = panel.dataset.handoffRow ?? "";
  const relationshipId = panel.dataset.handoffRelationship ?? "";
  const comment = panel.querySelector<HTMLTextAreaElement>("[data-handoff-comment]")?.value.trim() ?? "";
  const itemId = panel.dataset.handoffId ?? "";
  if (!rowId) return;
  if (action === "request-changes" && !comment) {
    errorMessage = "Explain what needs to change before sending the decision.";
    renderActivityCenter();
    return;
  }
  if (action === "send-validation" && !comment) {
    errorMessage = "Add a short message before sending the deliverable for validation.";
    renderActivityCenter();
    return;
  }
  const projectId = handoffProjectId(panel.dataset.handoffProject ?? "", rowId);
  if (!projectId || isMyWorkProjectId(projectId)) {
    errorMessage = "That deliverable could not be matched to a project.";
    renderActivityCenter();
    return;
  }
  savingKey = `handoff:${itemId}`;
  errorMessage = "";
  renderActivityCenter();
  try {
    const result =
      action === "send-validation"
        ? await adapter.requestTaskValidation(projectId, rowId, comment)
        : await adapter.respondToTaskValidation(
            projectId,
            rowId,
            relationshipId,
            action === "accept" ? "APPROVED" : "CHANGES_REQUESTED",
            comment,
          );
    const sameWorkspace =
      isMyWorkWorkspace() ||
      numericProjectId(selectedProjectId) === projectId ||
      selectedProjectId === panel.dataset.handoffProject;
    if (sameWorkspace) {
      currentView = await adoptWorkspaceView(result.view);
      invalidateProjectActivities(selectedProjectId);
      invalidateProjectActivities(projectId);
    }
    taskActivityByRowId.set(taskActivityKey(selectedProjectId, rowId), result.activity);
    taskActivityByRowId.set(taskActivityKey(projectId, rowId), result.activity);
    try {
      applyInboxPayload(await adapter.loadInbox());
    } catch {
      // The matrix and activity list still update if inbox reload fails.
    }
    infoMessage =
      action === "accept"
        ? "Deliverable accepted."
        : action === "request-changes"
          ? "Changes requested from the deliverable owner."
          : "Deliverable sent to receivers for validation.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function handoffProjectId(itemProjectId: string, rowId: string): string {
  if (itemProjectId && !isMyWorkProjectId(itemProjectId)) {
    return numericProjectId(itemProjectId);
  }
  return writeProjectId(rowId);
}

function positionActivityCenter(): void {
  if (!activityCenterOpen || activityCenterElement.hidden) return;
  const anchor = activityCenterToggle.getBoundingClientRect();
  const width = Math.min(activityCenterTab === "recent" ? 400 : 460, window.innerWidth - 16);
  const left = Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8));
  const top = Math.max(8, Math.min(anchor.bottom + 8, window.innerHeight - 180));
  activityCenterElement.style.width = `${width}px`;
  activityCenterElement.style.left = `${left}px`;
  activityCenterElement.style.top = `${top}px`;
}

function formatActivityCenterDate(value: string): string {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return value;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    ...(dateOnly ? {} : { hour: "2-digit", minute: "2-digit" }),
  }).format(parsed);
}

function openNavigationPalette(): void {
  closeActivityCenter();
  navigationPaletteOpen = true;
  markerMenu = undefined;
  actionMenu = undefined;
  renderNavigationPalette();
  requestAnimationFrame(() => {
    navigationSearch.focus();
    navigationSearch.select();
  });
}

function closeNavigationPalette(): void {
  navigationPaletteOpen = false;
  navigationPalette.hidden = true;
  matrixFindToggle.setAttribute("aria-expanded", "false");
}

function renderNavigationPalette(): void {
  const hasWorkingView = matrixRowScope !== "all" || hiddenColumnIds.size > 0 || secondaryHiddenColumnIds.size > 0;
  matrixFindToggle.setAttribute("aria-expanded", String(navigationPaletteOpen));
  matrixFindToggle.classList.toggle("selected", navigationPaletteOpen);
  matrixFindToggle.classList.toggle("active-view", hasWorkingView);
  matrixFindToggle.setAttribute("aria-label", hasWorkingView ? "Find and adjust the active view" : "Find rows and owners");
  matrixFindToggle.setAttribute("title", hasWorkingView ? "Find and view · filtered" : "Find rows and owners");
  navigationPalette.hidden = !navigationPaletteOpen;
  if (!navigationPaletteOpen) return;

  if (navigationSearch.value !== navigationQuery) navigationSearch.value = navigationQuery;
  renderWorkingViewControls();
  renderNavigationResults();
  requestAnimationFrame(positionNavigationPalette);
}

function renderWorkingViewControls(): void {
  navigationRowScope.querySelectorAll<HTMLButtonElement>("[data-row-scope]").forEach((button) => {
    const selected = button.dataset.rowScope === matrixRowScope;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  const primaryShown = displayedPrimaryView().lines.length;
  const primaryTotal = currentView.lines.length;
  const secondaryShown = backToBackMode ? displayedSecondaryView().lines.length : 0;
  const secondaryTotal = backToBackMode ? backToBackSecondaryView().lines.length : 0;
  navigationViewSummary.textContent = backToBackMode
    ? `${primaryShown + secondaryShown} of ${primaryTotal + secondaryTotal}`
    : `${primaryShown} of ${primaryTotal}`;

  const primaryVisible = unhiddenColumnIds(currentView.columns, hiddenColumnIds).size;
  const secondary = backToBackMode ? backToBackSecondaryView() : undefined;
  const secondaryVisible = secondary ? unhiddenColumnIds(secondary.columns, secondaryHiddenColumnIds).size : 0;
  const visible = primaryVisible + secondaryVisible;
  const total = currentView.columns.length + (secondary?.columns.length ?? 0);
  navigationColumnSummary.textContent = `${visible} of ${total}`;
  navigationColumnChooserToggle.setAttribute("aria-expanded", String(navigationColumnChooserOpen));
  navigationColumnChooserToggle.classList.toggle("open", navigationColumnChooserOpen);
  navigationColumnChoices.hidden = !navigationColumnChooserOpen;
  navigationColumnChoices.innerHTML = navigationColumnChooserOpen
    ? [
        columnChoiceGroup("primary", currentView, hiddenColumnIds),
        ...(secondary ? [columnChoiceGroup("secondary", secondary, secondaryHiddenColumnIds)] : []),
      ].join("")
    : "";

  const mineButton = navigationPalette.querySelector<HTMLButtonElement>("[data-column-quick-action='mine']");
  if (mineButton) {
    mineButton.disabled = !currentView.currentUserColumnId;
    mineButton.title = currentView.currentUserColumnId ? "Show only your owner branch" : "No owner column is linked to this session";
  }
  renderNamedWorkspaceViews();
}

function renderNamedWorkspaceViews(): void {
  const views = currentNamedWorkspaceViews();
  const editor = savedViewEditorOpen
    ? `<div class="matrix-saved-view-editor">
        <input id="saved-view-name" type="text" maxlength="48" value="${escapeHtml(suggestedWorkspaceViewName(views))}" aria-label="View name">
        <button type="button" data-saved-view-action="save">Save</button>
        <button class="icon-only" type="button" data-saved-view-action="cancel" aria-label="Cancel" title="Cancel">
          <span class="matrix-navigation-close-icon" aria-hidden="true"></span>
        </button>
      </div>`
    : "";
  navigationSavedViews.innerHTML = `
    <div class="matrix-saved-view-heading">
      <span>Saved views</span>
      <button type="button" data-saved-view-action="new" ${savedViewEditorOpen ? "disabled" : ""}>Save current</button>
    </div>
    ${editor}
    ${views.length ? `<div class="matrix-saved-view-list">
      ${views.map((view) => `<div class="matrix-saved-view-item">
        <button type="button" data-apply-view-id="${escapeHtml(view.id)}" title="Restore ${escapeHtml(view.name)}">
          <span>${escapeHtml(view.name)}</span>
          <small>${escapeHtml(namedViewSummary(view))}</small>
        </button>
        <button class="matrix-saved-view-delete" type="button" data-delete-view-id="${escapeHtml(view.id)}" aria-label="Delete ${escapeHtml(view.name)}" title="Delete saved view">
          <span aria-hidden="true"></span>
        </button>
      </div>`).join("")}
    </div>` : `<p class="matrix-saved-view-empty">Save a useful setup for one-click recall.</p>`}
  `;
}

function currentNamedWorkspaceViews(): NamedWorkspaceView[] {
  return readNamedWorkspaceViews(localStorage, selectedProjectId, backToBackMode ? selectedSecondaryProjectId : undefined);
}

function saveNamedWorkspaceView(): void {
  const input = navigationSavedViews.querySelector<HTMLInputElement>("#saved-view-name");
  const name = input?.value.trim();
  if (!name) {
    input?.focus();
    return;
  }
  const views = currentNamedWorkspaceViews();
  const next: NamedWorkspaceView = {
    id: `view-${Date.now()}`,
    name,
    updatedAt: new Date().toISOString(),
    primary: currentPrimaryMatrixPreferences(),
    secondary: backToBackMode ? currentSecondaryMatrixPreferences() : undefined,
    planning: {
      open: planningPanelOpen,
      width: planningPanelWidth,
      mode: planningViewMode,
      ganttZoom,
      ganttFit,
    },
    navigatorCollapsed: panelCollapsed,
  };
  writeNamedWorkspaceViews(
    localStorage,
    selectedProjectId,
    backToBackMode ? selectedSecondaryProjectId : undefined,
    upsertNamedWorkspaceView(views, next),
  );
  savedViewEditorOpen = false;
  renderNavigationPalette();
  requestAnimationFrame(() => navigationSearch.focus());
}

function applyNamedWorkspaceView(viewId: string): void {
  const saved = currentNamedWorkspaceViews().find((view) => view.id === viewId);
  if (!saved) return;
  applyPrimaryMatrixPreferences(saved.primary);
  if (backToBackMode && saved.secondary) applySecondaryMatrixPreferences(saved.secondary);
  planningPanelOpen = saved.planning.open;
  planningPanelWidth = clampPlanningWidth(saved.planning.width);
  planningViewMode = saved.planning.mode;
  ganttZoom = clampGanttZoom(saved.planning.ganttZoom);
  ganttFit = saved.planning.ganttFit;
  panelCollapsed = saved.navigatorCollapsed;
  writeNavigatorCollapsed(localStorage, panelCollapsed);
  ganttHorizontalScroll = undefined;
  navigationFocus = undefined;
  interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined };
  saveMatrixViewPreferences();
  storePlanningWidth(planningPanelWidth);
  applyPlanningPanelLayout();
  closeNavigationPalette();
  render();
}

function removeNamedWorkspaceView(viewId: string): void {
  writeNamedWorkspaceViews(
    localStorage,
    selectedProjectId,
    backToBackMode ? selectedSecondaryProjectId : undefined,
    deleteNamedWorkspaceView(currentNamedWorkspaceViews(), viewId),
  );
  renderNavigationPalette();
}

function suggestedWorkspaceViewName(views: readonly NamedWorkspaceView[]): string {
  const base = matrixRowScope === "all"
    ? hiddenColumnIds.size || secondaryHiddenColumnIds.size ? "Owner focus" : "Working view"
    : matrixRowScope === "my-work" ? "My work" : `${matrixRowScope[0].toLocaleUpperCase()}${matrixRowScope.slice(1)}`;
  const names = new Set(views.map((view) => view.name.toLocaleLowerCase()));
  if (!names.has(base.toLocaleLowerCase())) return base;
  let suffix = 2;
  while (names.has(`${base} ${suffix}`.toLocaleLowerCase())) suffix += 1;
  return `${base} ${suffix}`;
}

function namedViewSummary(view: NamedWorkspaceView): string {
  const scope = view.primary.rowScope === "my-work" ? "My work" : view.primary.rowScope;
  const owners = view.primary.hiddenColumnIds.length + (view.secondary?.hiddenColumnIds.length ?? 0);
  return `${scope}${owners ? ` · ${owners} hidden` : ""}${view.planning.open ? " · Gantt" : ""}`;
}

function columnChoiceGroup(
  side: "primary" | "secondary",
  view: CommunigramProjectView,
  hiddenIds: ReadonlySet<string>,
): string {
  const visibleIds = unhiddenColumnIds(view.columns, hiddenIds);
  const title = backToBackMode ? view.project.shortName || view.project.name : "Owners";
  return `<section class="matrix-column-choice-group" aria-label="${escapeHtml(backToBackMode ? `${title} owner columns` : "Owner columns")}">
    ${backToBackMode ? `<h3>${escapeHtml(title)}</h3>` : ""}
    ${view.columns.map((column) => {
      const depth = columnDepth(view.columns, column.id);
      const ancestorHidden = columnAncestorChain(view.columns, column.id).some((id) => hiddenIds.has(id));
      const visible = visibleIds.has(column.id);
      return `<button class="matrix-column-choice ${column.type}" type="button" role="checkbox"
        aria-checked="${visible}" ${ancestorHidden ? "disabled" : ""}
        data-view-column-side="${side}" data-view-column-id="${escapeHtml(column.id)}"
        style="--column-depth:${depth}" title="${ancestorHidden ? "Show its parent group first" : visible ? "Hide this column" : "Show this column"}">
        <span class="matrix-column-check" aria-hidden="true"></span>
        <span>${escapeHtml(column.label)}</span>
      </button>`;
    }).join("")}
  </section>`;
}

function renderNavigationResults(): void {
  const results = currentNavigationResults();
  navigationResultIndex = results.length
    ? Math.min(navigationResultIndex, results.length - 1)
    : 0;
  navigationResults.hidden = !navigationQuery.trim();
  if (!navigationQuery.trim()) {
    navigationResults.replaceChildren();
    return;
  }
  if (!results.length) {
    navigationResults.innerHTML = `<p class="matrix-navigation-empty">No matching rows or owners</p>`;
    return;
  }
  navigationResults.innerHTML = results.map((result, index) => {
    const sideLabel = backToBackMode
      ? result.side === "primary"
        ? currentView.project.shortName || currentView.project.name
        : backToBackSecondaryView().project.shortName || backToBackSecondaryView().project.name
      : "";
    return `
      <button class="matrix-navigation-result ${index === navigationResultIndex ? "active" : ""}" type="button"
        role="option" aria-selected="${index === navigationResultIndex}" data-navigation-index="${index}">
        <span class="matrix-navigation-result-icon ${result.type}" aria-hidden="true"></span>
        <span class="matrix-navigation-result-copy">
          <strong>${escapeHtml(result.label)}</strong>
          <small>${escapeHtml(result.detail)}</small>
        </span>
        ${sideLabel ? `<span class="matrix-navigation-side">${escapeHtml(sideLabel)}</span>` : ""}
      </button>
    `;
  }).join("");
  navigationResults.querySelector<HTMLElement>(".matrix-navigation-result.active")?.scrollIntoView({ block: "nearest" });
}

function currentNavigationResults(): MatrixNavigationResult[] {
  return searchMatrixDocuments(
    [
      { side: "primary", view: currentView },
      ...(backToBackMode ? [{ side: "secondary" as const, view: backToBackSecondaryView() }] : []),
    ],
    navigationQuery,
  );
}

function activateNavigationResult(result: MatrixNavigationResult): void {
  const view = result.side === "secondary" ? backToBackSecondaryView() : currentView;
  const rowSet = result.side === "secondary" ? secondaryCollapsedRowIds : collapsedRowIds;
  const columnSet = result.side === "secondary" ? secondaryCollapsedColumnIds : collapsedColumnIds;
  if (result.type === "row") {
    matrixRowScope = "all";
    rowAncestorIds(view, result.id).forEach((id) => rowSet.delete(id));
  } else {
    const hiddenSet = result.side === "secondary" ? secondaryHiddenColumnIds : hiddenColumnIds;
    hiddenSet.delete(result.id);
    columnAncestorChain(view.columns, result.id).forEach((id) => hiddenSet.delete(id));
    columnAncestorIds(view, result.id).forEach((id) => columnSet.delete(id));
  }

  navigationFocus = result;
  interaction = {
    ...interaction,
    selection: result.side === "primary"
      ? result.type === "row"
        ? { type: "row", rowId: result.id }
        : { type: "column", columnId: result.id }
      : { type: "none" },
    pendingRelationshipSourceId: undefined,
    command: undefined,
  };
  markerMenu = undefined;
  actionMenu = undefined;
  selectionPeekPosition = undefined;
  closeNavigationPalette();
  saveMatrixViewPreferences();
  render();
  requestAnimationFrame(() => scrollNavigationTargetIntoView(result));
}

function scrollNavigationTargetIntoView(result: MatrixNavigationResult): void {
  const attribute = result.type === "row" ? "data-row-id" : "data-column-id";
  const target = Array.from(matrixHost.querySelectorAll<SVGGraphicsElement>(`[${attribute}]`)).find((element) =>
    element.getAttribute(attribute) === result.id && element.getAttribute("data-matrix-side") === result.side
  );
  if (!target) return;

  const viewport = matrixScroll.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  const margin = 40;
  let left = matrixScroll.scrollLeft;
  let top = matrixScroll.scrollTop;
  if (rect.left < viewport.left + margin) left += rect.left - viewport.left - margin;
  if (rect.right > viewport.right - margin) left += rect.right - viewport.right + margin;
  if (result.type === "column") {
    top = 0;
  } else {
    if (rect.top < viewport.top + margin) top += rect.top - viewport.top - margin;
    if (rect.bottom > viewport.bottom - margin) top += rect.bottom - viewport.bottom + margin;
  }
  matrixScroll.scrollTo({ left: Math.max(0, left), top: Math.max(0, top), behavior: "smooth" });
}

function applyNavigationAction(action: string): void {
  navigationFocus = undefined;
  switch (action) {
    case "expand-rows":
      collapsedRowIds.clear();
      secondaryCollapsedRowIds.clear();
      break;
    case "collapse-rows":
      replaceSetValues(collapsedRowIds, collapsibleRowIds(currentView));
      if (backToBackMode) replaceSetValues(secondaryCollapsedRowIds, collapsibleRowIds(backToBackSecondaryView()));
      break;
    case "expand-columns":
      collapsedColumnIds.clear();
      secondaryCollapsedColumnIds.clear();
      break;
    case "collapse-columns":
      replaceSetValues(collapsedColumnIds, collapsibleColumnIds(currentView));
      if (backToBackMode) replaceSetValues(secondaryCollapsedColumnIds, collapsibleColumnIds(backToBackSecondaryView()));
      break;
    case "reset":
      matrixRowScope = "all";
      ganttZoom = 1;
      ganttFit = false;
      ganttHorizontalScroll = undefined;
      hiddenColumnIds.clear();
      secondaryHiddenColumnIds.clear();
      collapsedRowIds.clear();
      collapsedColumnIds.clear();
      secondaryCollapsedRowIds.clear();
      secondaryCollapsedColumnIds.clear();
      interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined };
      saveMatrixViewPreferences();
      render();
      requestAnimationFrame(() => matrixScroll.scrollTo({ left: 0, top: 0, behavior: "smooth" }));
      return;
    case "print":
      closeNavigationPalette();
      requestAnimationFrame(() => window.print());
      return;
    case "export":
      exportCurrentMatrixSvg();
      return;
    default:
      return;
  }
  saveMatrixViewPreferences();
  render();
  requestAnimationFrame(() => navigationSearch.focus());
}

function applyColumnQuickAction(action: string): void {
  navigationFocus = undefined;
  if (action === "all") {
    hiddenColumnIds.clear();
    secondaryHiddenColumnIds.clear();
  } else if (action === "mine" && currentView.currentUserColumnId) {
    replaceSetValues(
      hiddenColumnIds,
      currentView.columns
        .filter((column) => !onlyColumnFamilyIds(currentView, currentView.currentUserColumnId).has(column.id))
        .map((column) => column.id),
    );
    const secondary = backToBackMode ? backToBackSecondaryView() : undefined;
    if (secondary?.currentUserColumnId) {
      replaceSetValues(
        secondaryHiddenColumnIds,
        secondary.columns
          .filter((column) => !onlyColumnFamilyIds(secondary, secondary.currentUserColumnId).has(column.id))
          .map((column) => column.id),
      );
    }
  } else {
    return;
  }
  interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined };
  saveMatrixViewPreferences();
  render();
  requestAnimationFrame(() => navigationSearch.focus());
}

function toggleViewColumn(side: "primary" | "secondary", columnId: string): void {
  const hiddenIds = side === "secondary" ? secondaryHiddenColumnIds : hiddenColumnIds;
  const view = side === "secondary" ? backToBackSecondaryView() : currentView;
  const ancestorHidden = columnAncestorChain(view.columns, columnId).some((id) => hiddenIds.has(id));
  if (ancestorHidden) return;
  toggleSetValue(hiddenIds, columnId);
  navigationFocus = undefined;
  interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined };
  saveMatrixViewPreferences();
  render();
  requestAnimationFrame(() => navigationSearch.focus());
}

function replaceSetValues(target: Set<string>, values: readonly string[]): void {
  target.clear();
  values.forEach((value) => target.add(value));
}

function positionNavigationPalette(): void {
  if (!navigationPaletteOpen || navigationPalette.hidden) return;
  const button = matrixFindToggle.getBoundingClientRect();
  const width = navigationPalette.offsetWidth;
  const height = navigationPalette.offsetHeight;
  const viewport = window.visualViewport;
  const viewportLeft = viewport?.offsetLeft ?? 0;
  const viewportTop = viewport?.offsetTop ?? 0;
  const viewportWidth = viewport?.width ?? window.innerWidth;
  const viewportHeight = viewport?.height ?? window.innerHeight;
  const left = Math.max(viewportLeft + 8, Math.min(button.left, viewportLeft + viewportWidth - width - 8));
  const preferredTop = button.bottom + 8;
  const top = Math.max(viewportTop + 8, Math.min(preferredTop, viewportTop + viewportHeight - height - 8));
  navigationPalette.style.left = `${Math.round(left)}px`;
  navigationPalette.style.top = `${Math.round(top)}px`;
}

function exportCurrentMatrixSvg(): void {
  const exportSvg = exportableMatrixSvg();
  if (!exportSvg) return;
  const content = serializeStandaloneSvg(exportSvg);
  const url = URL.createObjectURL(new Blob([content], { type: "image/svg+xml;charset=utf-8" }));
  const anchor = document.createElement("a");
  const projectName = currentView.project.shortName || currentView.project.name || currentView.project.id;
  anchor.href = url;
  anchor.download = `${projectName}${backToBackMode ? "-dual" : ""}-communigram.svg`
    .replace(/[^a-z0-9_.-]+/gi, "-")
    .toLocaleLowerCase();
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function exportableMatrixSvg(): SVGSVGElement | undefined {
  const dualStage = matrixHost.querySelector<HTMLElement>(".dual-matrix-stage");
  if (!dualStage) {
    return matrixHost.querySelector<SVGSVGElement>(".matrix-svg")?.cloneNode(true) as SVGSVGElement | undefined;
  }

  const width = Number.parseFloat(dualStage.style.width);
  const height = Number.parseFloat(dualStage.style.height);
  const root = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  root.setAttribute("width", String(width));
  root.setAttribute("height", String(height));
  root.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  background.setAttribute("width", String(width));
  background.setAttribute("height", String(height));
  background.setAttribute("fill", "#ffffff");
  root.append(background);

  const primaryPane = dualStage.querySelector<HTMLElement>(".dual-matrix-primary");
  const secondaryPane = dualStage.querySelector<HTMLElement>(".dual-matrix-secondary");
  appendExportSvg(root, primaryPane?.querySelector<SVGSVGElement>(".matrix-svg"), Number.parseFloat(primaryPane?.style.left ?? "0"), "primary");
  appendExportSvg(root, secondaryPane?.querySelector<SVGSVGElement>(".matrix-svg"), Number.parseFloat(secondaryPane?.style.left ?? "0"), "secondary");
  appendExportSvg(root, secondaryPane?.querySelector<SVGSVGElement>(".dual-secondary-label-overlay"), Number.parseFloat(secondaryPane?.style.left ?? "0"), "labels");
  appendExportSvg(root, dualStage.querySelector<SVGSVGElement>(".dual-cross-overlay"), 0, "cross");
  return root;
}

function appendExportSvg(root: SVGSVGElement, source: SVGSVGElement | null | undefined, x: number, prefix: string): void {
  if (!source) return;
  const clone = source.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("x", String(x));
  clone.setAttribute("y", "0");
  namespaceSvgIds(clone, prefix);
  root.append(clone);
}

function namespaceSvgIds(svg: SVGSVGElement, prefix: string): void {
  const idMap = new Map<string, string>();
  svg.querySelectorAll<SVGElement>("[id]").forEach((element) => {
    const id = element.id;
    if (!id) return;
    const namespaced = `${prefix}-${id}`;
    idMap.set(id, namespaced);
    element.id = namespaced;
  });
  if (!idMap.size) return;
  svg.querySelectorAll<SVGElement>("*").forEach((element) => {
    for (const attribute of Array.from(element.attributes)) {
      let value = attribute.value;
      idMap.forEach((replacement, id) => {
        value = value.replaceAll(`url(#${id})`, `url(#${replacement})`).replaceAll(`#${id}`, `#${replacement}`);
      });
      if (value !== attribute.value) element.setAttribute(attribute.name, value);
    }
  });
}

function renderPlanningPanel(
  matrix: CommunigramMatrixProjection,
  selectedRowId?: string,
  displayView: CommunigramProjectView = currentView,
): void {
  const gantt = buildGanttModel(displayView, matrix);
  if (ganttSimulation && (
    ganttSimulation.projectId !== selectedProjectId ||
    !sameGanttRows(ganttSimulation.referenceModel, gantt)
  )) {
    ganttSimulation = undefined;
  }
  const activeSimulation = ganttSimulation;
  const timelineGantt = activeSimulation?.result.model ?? gantt;
  const comparisonGantt =
    backToBackMode
      ? buildGanttModel(
          displayedSecondaryView(),
          projectCommunigramMatrix(displayedSecondaryView(), {
            collapsedRowIds: secondaryCollapsedRowIds,
            collapsedColumnIds: secondaryCollapsedColumnIds,
          }),
        )
      : undefined;
  const planningDuration = Math.max(timelineGantt.totalDuration, comparisonGantt?.totalDuration ?? 1);
  const fullGantt = buildGanttModel(currentView, projectCommunigramMatrix(currentView));
  const progress = buildProjectProgressCurveModel(currentView, fullGantt);
  const scheduleAllowed = canScheduleProject(currentView);
  const resources = workloadResourceColumns(currentView);
  const selectedWorkloadColumnId = resolvedWorkloadColumnId(resources);
  const workload = selectedWorkloadColumnId
    ? buildResourceWorkloadModel(currentView, fullGantt, selectedWorkloadColumnId)
    : undefined;
  const resourceView = buildResourceViewModel(currentView, fullGantt);
  const showsBaselineControls = planningViewMode === "timeline" || planningViewMode === "progress";
  const simulationBusy = savingKey === "simulation:apply";
  const simulationActive = Boolean(activeSimulation);
  const simulationControls = activeSimulation
    ? `<div class="gantt-simulation-controls" aria-label="What-if schedule">
        <div class="gantt-simulation-state"><span>What-if</span><strong>Saved plan unchanged</strong></div>
        <div class="gantt-simulation-impact">
          <span>${activeSimulation.result.movedTaskIds.length} task${activeSimulation.result.movedTaskIds.length === 1 ? "" : "s"} moved</span>
          <strong>${escapeHtml(simulationFinishLabel(activeSimulation.result.finishDelta))}</strong>
        </div>
        <button type="button" id="discard-simulation" ${simulationBusy ? "disabled" : ""} title="Discard the what-if schedule">Discard</button>
        <button class="simulation-apply-button" type="button" id="apply-simulation" ${simulationBusy || !activeSimulation.result.movedTaskIds.length ? "disabled" : ""} title="Save the simulated task dates and recalculate the project">${simulationBusy ? "Applying..." : "Apply"}</button>
      </div>`
    : "";
  const zoomControls =
    planningViewMode === "timeline" || planningViewMode === "resources"
      ? `<div class="gantt-zoom-controls" role="group" aria-label="Timeline zoom">
          <button type="button" data-gantt-zoom="out" aria-label="Zoom out" title="Zoom out" ${ganttZoom <= 0.35 && !ganttFit ? "disabled" : ""}>
            <span class="gantt-zoom-out-icon" aria-hidden="true"></span>
          </button>
          <button type="button" data-gantt-zoom="fit" aria-label="Fit timeline" title="Fit the complete schedule" aria-pressed="${ganttFit}">
            <span class="gantt-fit-icon" aria-hidden="true"></span>
          </button>
          <button type="button" data-gantt-zoom="in" aria-label="Zoom in" title="Zoom in" ${ganttZoom >= 3 && !ganttFit ? "disabled" : ""}>
            <span class="gantt-zoom-in-icon" aria-hidden="true"></span>
          </button>
        </div>`
      : "";
  const planningTools =
    planningViewMode === "timeline"
      ? `<button class="scheduler-button" id="launch-scheduler" type="button" ${savingKey === "schedule" || !scheduleAllowed || simulationActive ? "disabled" : ""} ${!scheduleAllowed ? 'title="Your project profile does not allow scheduling"' : ""}>
          <span class="scheduler-button-icon" aria-hidden="true"></span>
          <span>Schedule</span>
        </button>
        <button class="what-if-button" id="start-simulation" type="button" aria-pressed="${simulationActive}" ${!scheduleAllowed || simulationActive ? "disabled" : ""} title="Open a non-persistent schedule simulation">What-if</button>`
      : planningViewMode === "resources" || planningViewMode === "workload"
        ? `<label class="workload-resource-picker">
            <span>${planningViewMode === "resources" ? "Focus" : "Resource"}</span>
            <select id="workload-resource" ${resources.length ? "" : "disabled"}>
              ${planningViewMode === "resources" ? `<option value="all" ${resourceFocusId ? "" : "selected"}>All resources</option>` : ""}
              ${resources.map((column) => `<option value="${escapeHtml(column.id)}" ${(planningViewMode === "resources" ? resourceFocusId : selectedWorkloadColumnId) === column.id ? "selected" : ""}>${escapeHtml(column.label)}</option>`).join("")}
            </select>
          </label>`
        : "";
  const baselineControls = `
    <div class="baseline-controls" aria-label="Project baseline">
      <label>
        <span>Baseline</span>
        <select id="baseline-select" ${savingKey?.startsWith("baseline") || simulationActive ? "disabled" : ""}>
          <option value="none" ${currentView.activeBaselineId ? "" : "selected"}>Current plan only</option>
          ${(currentView.baselines ?? []).map((baseline) => `<option value="${escapeHtml(baseline.id)}" ${baseline.id === currentView.activeBaselineId ? "selected" : ""}>${escapeHtml(baselineOptionLabel(baseline.label, baseline.dataDate))}</option>`).join("")}
        </select>
      </label>
      <button type="button" id="capture-baseline" ${savingKey?.startsWith("baseline") || !scheduleAllowed || simulationActive ? "disabled" : ""} ${!scheduleAllowed ? 'title="Your project profile does not allow baseline management"' : 'title="Capture the current plan as a baseline"'}>Capture</button>
      <button type="button" id="delete-baseline" ${savingKey?.startsWith("baseline") || !currentView.activeBaselineId || !scheduleAllowed || simulationActive ? "disabled" : ""} title="Delete the selected baseline">Delete</button>
    </div>`;
  planningPanel.innerHTML = `
    <div class="planning-toolbar ${showsBaselineControls ? "planning-toolbar-progress" : ""}">
      <div class="planning-primary-actions">
        <div class="planning-view-switch" role="group" aria-label="Planning view">
          <button type="button" data-planning-view="timeline" aria-pressed="${planningViewMode === "timeline"}">Gantt</button>
          <button type="button" data-planning-view="resources" aria-pressed="${planningViewMode === "resources"}" ${resources.length && !simulationActive ? "" : "disabled"}>Resources</button>
          <button type="button" data-planning-view="workload" aria-pressed="${planningViewMode === "workload"}" ${resources.length && !simulationActive ? "" : "disabled"}>Load</button>
          <button type="button" data-planning-view="progress" aria-pressed="${planningViewMode === "progress"}" ${simulationActive ? "disabled" : ""}>Progress</button>
        </div>
        ${zoomControls}
        ${planningTools}
      </div>
      ${showsBaselineControls ? baselineControls : ""}
      ${planningViewMode === "timeline" ? simulationControls : ""}
      ${schedulerNotice ? `<div class="scheduler-notice">${escapeHtml(schedulerNotice)}</div>` : ""}
    </div>
    ${
      planningViewMode === "resources"
        ? `<div class="workload-summary" aria-label="Resource view summary">
            <div><span>Resources</span><strong>${resourceView.lanes.length}</strong></div>
            <div><span>Assignments</span><strong>${resourceView.lanes.reduce((sum, lane) => sum + lane.assignments.length, 0)}</strong></div>
            <div><span>Focus</span><strong>${resourceFocusId ? escapeHtml(resources.find((column) => column.id === resourceFocusId)?.label ?? "Resource") : "All"}</strong></div>
          </div>`
        : planningViewMode === "workload" && workload
        ? `<div class="workload-summary" aria-label="Workload summary">
            <div><span>Peak</span><strong class="${workload.peakLoad > workload.capacity ? "overloaded" : ""}">${Math.round(workload.peakLoad)}%</strong></div>
            <div><span>Capacity</span><strong>${Math.round(workload.capacity)}%</strong></div>
            <div><span>Overload</span><strong class="${workload.overloadedDays ? "overloaded" : ""}">${workload.overloadedDays}d</strong></div>
            <div><span>Effort</span><strong>${formatWorkloadHours(workload.plannedUnits)}</strong></div>
          </div>`
        : ""
    }
    ${
      planningViewMode === "progress"
        ? `<div class="planning-summary progress-summary" aria-label="Progress summary" title="Progress is weighted by each task's risk and necessity when those values are available">
            <div><span>Completed</span><strong>${formatProgressPercent(progress.actualPercent)}</strong></div>
            <div><span>Planned now</span><strong>${formatProgressPercent(progress.plannedPercentToday)}</strong></div>
            <div><span>Variance</span><strong class="${progressVarianceClass(progress.variancePercent)}">${formatSignedProgressPercent(progress.variancePercent)}</strong></div>
          </div>`
        : ""
    }
    <div class="gantt-stage" id="gantt-stage"></div>
  `;
  const stage = mustQueryIn<HTMLElement>(planningPanel, "#gantt-stage");
  ganttStageElement = planningViewMode === "timeline" ? stage : undefined;
  stage.scrollTop = planningViewMode === "timeline" ? matrixScroll.scrollTop : 0;
  stage.addEventListener("scroll", () => {
    if (planningViewMode === "workload") {
      workloadHorizontalScroll = stage.scrollLeft;
    } else if (planningViewMode === "resources") {
      resourceHorizontalScroll = stage.scrollLeft;
    } else if (planningViewMode === "progress") {
      progressHorizontalScroll = stage.scrollLeft;
    } else {
      ganttHorizontalScroll = stage.scrollLeft;
    }
    if (planningViewMode !== "timeline" || syncingVerticalScroll) {
      return;
    }
    syncingVerticalScroll = true;
    matrixScroll.scrollTop = stage.scrollTop;
    requestAnimationFrame(() => {
      syncingVerticalScroll = false;
    });
  });
  if (planningViewMode === "resources") {
    const focused = resourceFocusId
      ? { ...resourceView, lanes: resourceView.lanes.filter((lane) => lane.columnId === resourceFocusId) }
      : resourceView;
    renderResourceView(stage, focused.lanes.length ? focused : resourceView, {
      zoom: ganttZoom,
      fitWidth: ganttFit && planningPanelOpen ? stage.clientWidth : undefined,
      selectedRowId,
      selectedColumnId: resourceFocusId,
      onSelectRow(rowId, position) {
        handleHit({ type: "row", rowId }, position);
      },
      onSelectLane(columnId) {
        resourceFocusId = columnId;
        render();
      },
    });
  } else if (planningViewMode === "workload" && workload) {
    renderWorkloadChart(stage, workload, {
      onSelectRow(rowId, position) {
        handleHit({ type: "row", rowId }, position);
      },
    });
  } else if (planningViewMode === "progress") {
    renderProgressCurve(stage, progress, {
      onSelectRow(rowId, position) {
        handleHit({ type: "row", rowId }, position);
      },
    });
  } else {
    const draggableRowIds = new Set(
      timelineGantt.rows
        .filter((row) => row.type === "task" && canSimulateTask(currentView, row.id))
        .map((row) => row.id),
    );
    renderGanttChart(stage, timelineGantt, {
      comparisonModel: comparisonGantt,
      fitWidth: ganttFit && planningPanelOpen ? stage.clientWidth : undefined,
      simulation: activeSimulation
        ? {
            referenceModel: activeSimulation.referenceModel,
            movedRowIds: activeSimulation.result.movedRowIds,
            draggableRowIds,
            onMoveTask(rowId, start) {
              moveActiveGanttSimulationTask(rowId, start);
            },
          }
        : undefined,
      selectedRowId,
      selectedRelationshipId: interaction.selection.type === "relationship" ? interaction.selection.relationshipId : undefined,
      onSelectRow(rowId, position) {
        handleHit({ type: "row", rowId }, position);
      },
      onSelectRelationship(relationshipId, position) {
        handleHit({ type: "relationship", relationshipId }, position);
      },
      onOpenContextMenu(target, position) {
        showGanttContextMenu(target, position);
      },
      zoom: ganttZoom,
    });
  }
  stage.scrollLeft =
    planningViewMode === "workload"
      ? workloadHorizontalScroll ?? ganttInitialScrollLeft(planningDuration)
      : planningViewMode === "resources"
        ? resourceHorizontalScroll ?? ganttInitialScrollLeft(planningDuration, ganttZoom)
        : planningViewMode === "progress"
          ? progressHorizontalScroll ?? 0
          : ganttFit ? 0 : ganttHorizontalScroll ?? ganttInitialScrollLeft(planningDuration, ganttZoom);
  planningPanel.querySelectorAll<HTMLButtonElement>("[data-planning-view]").forEach((button) => {
    button.addEventListener("click", () => {
      const nextMode = button.dataset.planningView;
      if (nextMode === "timeline" || nextMode === "resources" || nextMode === "workload" || nextMode === "progress") {
        planningViewMode = nextMode;
        schedulerNotice = "";
        render();
      }
    });
  });
  planningPanel.querySelectorAll<HTMLButtonElement>("[data-gantt-zoom]").forEach((button) => {
    button.addEventListener("click", () => changeGanttZoom(button.dataset.ganttZoom));
  });
  planningPanel.querySelector<HTMLSelectElement>("#workload-resource")?.addEventListener("change", (event) => {
    const value = (event.currentTarget as HTMLSelectElement).value;
    if (planningViewMode === "resources") {
      resourceFocusId = value === "all" ? undefined : value;
    } else {
      workloadColumnId = value;
    }
    render();
  });
  planningPanel.querySelector<HTMLSelectElement>("#baseline-select")?.addEventListener("change", (event) => {
    void selectBaseline((event.currentTarget as HTMLSelectElement).value);
  });
  planningPanel.querySelector<HTMLButtonElement>("#capture-baseline")?.addEventListener("click", () => {
    void captureBaseline();
  });
  planningPanel.querySelector<HTMLButtonElement>("#delete-baseline")?.addEventListener("click", () => {
    void deleteSelectedBaseline();
  });
  planningPanel.querySelector<HTMLButtonElement>("#start-simulation")?.addEventListener("click", () => {
    startGanttSimulation(gantt);
  });
  planningPanel.querySelector<HTMLButtonElement>("#discard-simulation")?.addEventListener("click", () => {
    discardGanttSimulation();
  });
  planningPanel.querySelector<HTMLButtonElement>("#apply-simulation")?.addEventListener("click", () => {
    void applyGanttSimulation();
  });
  if (planningViewMode === "timeline" && scheduleAllowed) {
    mustQueryIn<HTMLButtonElement>(planningPanel, "#launch-scheduler").addEventListener("click", () => {
      void launchScheduler();
    });
  }
}

function resolvedWorkloadColumnId(resources: readonly CommunigramProjectViewColumn[]): string | undefined {
  const available = new Set(resources.map((column) => column.id));
  if (workloadColumnId && available.has(workloadColumnId)) {
    return workloadColumnId;
  }
  if (currentView.currentUserColumnId && available.has(currentView.currentUserColumnId)) {
    workloadColumnId = currentView.currentUserColumnId;
    return workloadColumnId;
  }
  workloadColumnId = resources[0]?.id;
  return workloadColumnId;
}

function renderObjectPanel(matrix: CommunigramMatrixProjection): void {
  if (navigatorChromeMode === "classic") {
    renderClassicObjectPanel(matrix);
    return;
  }
  renderBookendObjectPanel(matrix);
}

function renderClassicObjectPanel(matrix: CommunigramMatrixProjection): void {
  const resources = currentView.columns.filter((column) => column.type === "resource");
  const roles = currentView.columns.filter((column) => column.type === "role");
  const selectedRowId = rowIdFromSelection(interaction.selection);

  panelHeader.innerHTML = `
    <div>
      <div class="app-mark">CG</div>
      <h1>Communigram</h1>
    </div>
  `;
  panelContent.innerHTML = `
    <section class="panel-block project-card">
      <div class="project-card-top">
        <div>
          <h2>${escapeHtml(currentView.project.shortName)}</h2>
          <p>${escapeHtml(currentView.project.name)}</p>
        </div>
        <span class="status-chip">${adapter instanceof CommunigramBrowserApi ? "Live" : "Mock"}</span>
      </div>
      <dl class="summary-grid">
        <div><dt>Rows</dt><dd>${matrix.rows.length}</dd></div>
        <div><dt>Columns</dt><dd>${matrix.columns.length}</dd></div>
        <div><dt>Markers</dt><dd>${currentView.markers.length}</dd></div>
        <div><dt>Arrows</dt><dd>${currentView.relationships.length}</dd></div>
      </dl>
    </section>
    <section class="panel-block live-card">
      <div class="panel-title-row">
        <h2>Data source</h2>
        <span>${liveSession ? "session ready" : "mock"}</span>
      </div>
      ${connectionControlsHtml()}
    </section>
    <section class="panel-block">
      <div class="panel-title-row">
        <h2>Projects</h2>
        <span>${projects.length}</span>
      </div>
      <details class="navigator-create" id="new-project-disclosure" ${newProjectOpen ? "open" : ""}>
        <summary>New project</summary>
        <form class="navigator-create-form" id="new-project-form">
          <label>Short name <input name="shortName" required maxlength="32" ${savingKey ? "disabled" : ""}></label>
          <label>Name <input name="name" required ${savingKey ? "disabled" : ""}></label>
          ${projectTemplateSelect()}
          <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>Create project</button>
        </form>
      </details>
      ${selectedProjectActionsMarkup()}
      <div class="row-list">
        ${navigatorMyWorkButton(isMyWorkWorkspace())}
        ${projects.map((project) => projectButton(project, !isMyWorkWorkspace() && project.id === selectedProjectId)).join("")}
      </div>
    </section>
    <section class="panel-block">
      <div class="panel-title-row">
        <h2>Visible rows</h2>
        <span>${matrix.rows.length}</span>
      </div>
      <div class="row-list">
        ${matrix.rows.map((row) => rowListButton(row.id, row.type, row.shortName, row.name, row.id === selectedRowId)).join("")}
      </div>
    </section>
    <section class="panel-block">
      <div class="panel-title-row">
        <h2>People</h2>
        <span>${resources.length}</span>
      </div>
      <ul class="object-list">${resources.map((column) => `<li><span class="resource-swatch"></span>${escapeHtml(column.label)}</li>`).join("")}</ul>
    </section>
    <section class="panel-block">
      <div class="panel-title-row">
        <h2>Roles</h2>
        <span>${roles.length}</span>
      </div>
      <ul class="object-list">${roles.map((column) => `<li><span class="role-swatch"></span>${escapeHtml(column.label)}</li>`).join("")}</ul>
    </section>
  `;

  bindObjectPanelActions();
}

function renderBookendObjectPanel(matrix: CommunigramMatrixProjection): void {
  const resources = currentView.columns.filter((column) => column.type === "resource");
  const roles = currentView.columns.filter((column) => column.type === "role");
  const selectedRowId = rowIdFromSelection(interaction.selection);
  const sourceLabel = adapter instanceof CommunigramBrowserApi ? "Live server" : "Mock data";

  panelHeader.innerHTML = `
    <div class="navigator-header-copy">
      <span class="navigator-kicker">Project navigator</span>
      <h1>${escapeHtml(currentView.project.shortName || "Communigram")}</h1>
      <p>${escapeHtml(currentView.project.name)}</p>
    </div>
  `;
  panelContent.innerHTML = `
    <section class="navigator-project-card">
      <div>
        <span class="navigator-chip ${adapter instanceof CommunigramBrowserApi ? "live" : "mock"}">${sourceLabel}</span>
        <strong>${escapeHtml(currentView.project.shortName)}</strong>
        <p>${escapeHtml(currentView.project.status || "Project")}</p>
      </div>
      <dl class="navigator-summary">
        <div><dt>Rows</dt><dd>${matrix.rows.length}</dd></div>
        <div><dt>Owners</dt><dd>${matrix.columns.length}</dd></div>
        <div><dt>Dots</dt><dd>${currentView.markers.length}</dd></div>
        <div><dt>Arrows</dt><dd>${currentView.relationships.length}</dd></div>
      </dl>
    </section>
    <section class="navigator-block">
      <div class="navigator-section-heading">
        <h2>Projects</h2>
        <span>${projects.length}</span>
      </div>
      <details class="navigator-create" id="new-project-disclosure" ${newProjectOpen ? "open" : ""}>
        <summary>New project</summary>
        <form class="navigator-create-form" id="new-project-form">
          <label>Short name <input name="shortName" required maxlength="32" placeholder="RD-26" ${savingKey ? "disabled" : ""}></label>
          <label>Name <input name="name" required placeholder="Research programme" ${savingKey ? "disabled" : ""}></label>
          ${projectTemplateSelect()}
          <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>${savingKey === "project-create" ? "Creating..." : "Create project"}</button>
        </form>
        ${selectedProjectActionsMarkup()}
      </details>
      <div class="navigator-tree navigator-project-list">
        ${navigatorMyWorkButton(isMyWorkWorkspace())}
        ${
          projects.length
            ? projects.map((project) => navigatorProjectButton(project, !isMyWorkWorkspace() && project.id === selectedProjectId)).join("")
            : `<p class="navigator-empty">No projects loaded. Open a session below.</p>`
        }
      </div>
    </section>
    <section class="navigator-source">
      <div class="navigator-section-heading">
        <h2>Connection</h2>
        <span>${liveSession ? "session ready" : "mock"}</span>
      </div>
      ${connectionControlsHtml()}
    </section>
    <section class="navigator-block">
      <div class="navigator-section-heading">
        <h2>Plan structure</h2>
        <span>${matrix.rows.length}</span>
      </div>
      <div class="navigator-tree">
        ${matrix.rows.map((row) => navigatorRowButton(row, row.id === selectedRowId)).join("")}
      </div>
    </section>
    <section class="navigator-block navigator-library">
      <div class="navigator-section-heading">
        <h2>Owners</h2>
        <span>${resources.length + roles.length}</span>
      </div>
      <div class="navigator-token-grid">
        ${resources.slice(0, 8).map((column) => navigatorToken(column.label, "resource")).join("")}
        ${roles.slice(0, 6).map((column) => navigatorToken(column.label, "role")).join("")}
      </div>
      <p class="navigator-empty">Assign a resource or role from a row's Resources tab to add its column.</p>
    </section>
    ${enterpriseNavigatorMarkup()}
  `;

  bindObjectPanelActions();
}

function renderPanelToggle(): void {
  if (navigatorChromeMode === "classic") {
    panelToggle.textContent = panelCollapsed ? ">" : "<";
    panelToggle.setAttribute("aria-label", panelCollapsed ? "Show object panel" : "Hide object panel");
    panelToggle.setAttribute("title", panelCollapsed ? "Show object panel" : "Hide object panel");
    panelToggle.setAttribute("aria-expanded", String(!panelCollapsed));
    return;
  }

  panelToggle.innerHTML = `
    <span class="navigator-handle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
  `;
  panelToggle.setAttribute("aria-label", panelCollapsed ? "Show projects and connection" : "Hide project navigator");
  panelToggle.setAttribute("title", panelCollapsed ? "Show projects and connection" : "Hide project navigator");
  panelToggle.setAttribute("aria-expanded", String(!panelCollapsed));
}

function bindObjectPanelActions(): void {
  panelContent.querySelectorAll<HTMLButtonElement>("[data-row-id]").forEach((button) => {
    button.addEventListener("click", () => handleHit({ type: "row", rowId: button.dataset.rowId ?? "" }));
  });
  panelContent.querySelectorAll<HTMLButtonElement>("[data-project-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const projectId = button.dataset.projectId;
      if (projectId) {
        void selectProject(projectId);
      }
    });
  });
  panelContent.querySelector<HTMLButtonElement>("#use-mock")?.addEventListener("click", () => {
    adapter = createMockCommunigramApi(sampleProjectView);
    infoMessage = "Mock data mode";
    liveSession = readStoredSession();
    enterpriseTrees = undefined;
    void selectProject(sampleProjectView.project.id);
    void loadEnterpriseTrees();
  });
  panelContent.querySelector<HTMLButtonElement>("#use-live")?.addEventListener("click", () => {
    if (liveSession) {
      void openLiveSession(liveSessionInput(liveSession));
    }
  });
  panelContent.querySelector<HTMLFormElement>("#session-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget as HTMLFormElement);
    void openLiveSession({
      clientBaseUrl: normalizeServerUrl(String(form.get("serverUrl") ?? "")),
      userId: String(form.get("userId") ?? "25").trim(),
      username: String(form.get("username") ?? "admin").trim(),
      database: String(form.get("database") ?? "CGDB").trim(),
    });
  });
  bindNavigatorCreateForms();
}

function bindNavigatorCreateForms(): void {
  panelContent.querySelector<HTMLDetailsElement>("#new-project-disclosure")?.addEventListener("toggle", (event) => {
    newProjectOpen = (event.currentTarget as HTMLDetailsElement).open;
  });
  panelContent.querySelector<HTMLFormElement>("#new-project-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget as HTMLFormElement);
    void createWorkspaceProject(
      String(data.get("shortName") ?? ""),
      String(data.get("name") ?? ""),
      String(data.get("templateId") ?? ""),
    );
  });
  panelContent.querySelector<HTMLButtonElement>("#copy-project")?.addEventListener("click", () => {
    void copyWorkspaceProject(selectedProjectId);
  });
  panelContent.querySelector<HTMLButtonElement>("#delete-project")?.addEventListener("click", () => {
    void deleteWorkspaceProject(selectedProjectId);
  });
  panelContent.querySelector<HTMLDetailsElement>("#enterprise-disclosure")?.addEventListener("toggle", (event) => {
    enterpriseOpen = (event.currentTarget as HTMLDetailsElement).open;
    if (enterpriseOpen && !enterpriseTrees) {
      void loadEnterpriseTrees();
    }
  });
  panelContent.querySelectorAll<HTMLButtonElement>("[data-enterprise-section]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.dataset.enterpriseSection;
      if (next === "resources" || next === "roles" || next === "groups" || next === "calendars" || next === "users") {
        enterpriseSection = next;
        enterpriseEditId = "";
        enterpriseOpen = true;
        render();
      }
    });
  });
  panelContent.querySelector<HTMLFormElement>("#enterprise-create-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    void createEnterpriseItem({
      shortName: String(data.get("shortName") ?? ""),
      name: String(data.get("name") ?? ""),
      parentId: String(data.get("parentId") ?? ""),
      resourceId: String(data.get("resourceId") ?? ""),
      calendarId: String(data.get("calendarId") ?? ""),
      hours: calendarHoursFromForm(data),
    });
  });
  panelContent.querySelectorAll<HTMLButtonElement>("[data-enterprise-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      enterpriseEditId = button.dataset.enterpriseEdit ?? "";
      enterpriseOpen = true;
      render();
    });
  });
  panelContent.querySelector<HTMLButtonElement>("#enterprise-cancel-edit")?.addEventListener("click", () => {
    enterpriseEditId = "";
    render();
  });
  panelContent.querySelectorAll<HTMLButtonElement>("[data-enterprise-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.enterpriseDelete;
      if (!id || !window.confirm("Delete this enterprise item?")) {
        return;
      }
      const form = panelContent.querySelector<HTMLFormElement>("#enterprise-create-form");
      const replacementId = form ? String(new FormData(form).get("replacementId") ?? "") : "";
      void deleteEnterpriseItem(id, replacementId);
    });
  });
  panelContent.querySelector<HTMLFormElement>("#enterprise-member-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget as HTMLFormElement);
    void saveAccessGroupMember(
      String(data.get("groupId") ?? ""),
      String(data.get("userId") ?? ""),
      String(data.get("profileId") ?? ""),
    );
  });
  panelContent.querySelectorAll<HTMLSelectElement>("[data-member-profile]").forEach((select) => {
    select.addEventListener("change", () => {
      void updateAccessGroupMemberProfile(select.dataset.groupId ?? "", select.dataset.userId ?? "", select.value);
    });
  });
  panelContent.querySelectorAll<HTMLButtonElement>("[data-member-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      const groupId = button.dataset.groupId ?? "";
      const userId = button.dataset.userId ?? "";
      if (!groupId || !userId || !window.confirm("Remove this user from the access group?")) {
        return;
      }
      void removeAccessGroupMember(groupId, userId);
    });
  });
}

function connectionControlsHtml(): string {
  const serverUrl = liveSession?.clientBaseUrl ?? "http://localhost:9080/communigram/";
  return `
    <div class="source-actions">
      <button class="secondary-button" id="use-mock" type="button" ${savingKey ? "disabled" : ""}>Use mock</button>
      <button class="secondary-button" id="use-live" type="button" ${savingKey || !liveSession ? "disabled" : ""}>Use live</button>
    </div>
    <form class="session-form" id="session-form">
      <label class="session-span-2">Server <input name="serverUrl" value="${escapeHtml(serverUrl)}"></label>
      <label>User ID <input name="userId" value="${escapeHtml(liveSession?.userId ?? "25")}"></label>
      <label>User <input name="username" value="${escapeHtml(liveSession?.username ?? "admin")}"></label>
      <label>Database <input name="database" value="${escapeHtml(liveSession?.database ?? "CGDB")}"></label>
      <button class="secondary-button session-span-2" type="submit" ${savingKey ? "disabled" : ""}>Open session</button>
    </form>
  `;
}

const calendarHourOptions = [
  ["8-17", "08:00–17:00"],
  ["8-12+13-17", "08:00–12:00 and 13:00–17:00"],
  ["9-17", "09:00–17:00"],
  ["9-12+13-17", "09:00–12:00 and 13:00–17:00"],
  ["8-12", "08:00–12:00"],
  ["13-17", "13:00–17:00"],
  ["off", "Not working"],
] as const;

function calendarHoursFromForm(data: FormData): CalendarHours {
  const day = (name: keyof CalendarHours) => String(data.get(`hours.${name}`) ?? "off");
  return {
    mon: day("mon"),
    tue: day("tue"),
    wed: day("wed"),
    thu: day("thu"),
    fri: day("fri"),
    sat: day("sat"),
    sun: day("sun"),
  };
}

function calendarHoursFields(hours: CalendarHours | undefined): string {
  const current = hours ?? { mon: "8-17", tue: "8-17", wed: "8-17", thu: "8-17", fri: "8-17", sat: "off", sun: "off" };
  const days: Array<[keyof CalendarHours, string]> = [
    ["mon", "Monday"],
    ["tue", "Tuesday"],
    ["wed", "Wednesday"],
    ["thu", "Thursday"],
    ["fri", "Friday"],
    ["sat", "Saturday"],
    ["sun", "Sunday"],
  ];
  return days
    .map(
      ([key, label]) => `
        <label>${label}
          <select name="hours.${key}" ${savingKey ? "disabled" : ""}>
            ${calendarHourOptions
              .map(([value, title]) => `<option value="${value}" ${current[key] === value ? "selected" : ""}>${title}</option>`)
              .join("")}
            ${current[key] === "custom" ? `<option value="custom" selected>Custom</option>` : ""}
          </select>
        </label>`,
    )
    .join("");
}

function projectTemplateSelect(): string {
  return `
    <label>From
      <select name="templateId" ${savingKey ? "disabled" : ""}>
        <option value="">Blank starter (Plan + first task)</option>
        ${projects
          .map(
            (project) =>
              `<option value="${escapeHtml(project.id)}">${escapeHtml(project.shortName || project.id)} — ${escapeHtml(project.name)}</option>`,
          )
          .join("")}
      </select>
    </label>
  `;
}

function selectedProjectActionsMarkup(): string {
  const selected = projects.find((project) => project.id === selectedProjectId);
  if (!selected) {
    return "";
  }
  const busy = Boolean(savingKey);
  return `
    <div class="project-actions">
      <button class="text-button" type="button" id="copy-project" ${busy ? "disabled" : ""}>Copy</button>
      <button class="text-button" type="button" id="delete-project" ${busy || projects.length <= 1 ? "disabled" : ""}>Delete</button>
    </div>
  `;
}

function navigatorMyWorkButton(selected: boolean): string {
  const count = isMyWorkWorkspace()
    ? currentView.lines.filter((line) => line.type === "task").length
    : "";
  return `
    <button
      class="navigator-row-item project my-work ${selected ? "selected" : ""}"
      type="button"
      data-project-id="${MY_WORK_PROJECT_ID}"
    >
      <span class="navigator-row-indent" aria-hidden="true"></span>
      <span class="navigator-row-glyph" aria-hidden="true"></span>
      <span class="navigator-row-text">
        <strong>My work</strong>
        <span>${count === "" ? "You, plus before and after" : `${count} deliverable${count === 1 ? "" : "s"} in context`}</span>
      </span>
    </button>
  `;
}

function navigatorProjectButton(project: CommunigramProjectSummary, selected: boolean): string {
  return `
    <button
      class="navigator-row-item project ${selected ? "selected" : ""}"
      type="button"
      data-project-id="${escapeHtml(project.id)}"
    >
      <span class="navigator-row-indent" aria-hidden="true"></span>
      <span class="navigator-row-glyph" aria-hidden="true"></span>
      <span class="navigator-row-text">
        <strong>${escapeHtml(project.shortName || project.id)}</strong>
        <span>${escapeHtml(project.name)}</span>
      </span>
    </button>
  `;
}

function personalRowLabel(row: CommunigramMatrixProjection["rows"][number]): string {
  return personalRowCaption(row);
}

function navigatorRowButton(row: CommunigramMatrixProjection["rows"][number], selected: boolean): string {
  const typeClass = row.milestone ? "gate" : row.type;
  const typeLabel = personalRowLabel(row);
  const title = displayTitle(row.shortName, row.name);
  return `
    <button
      class="navigator-row-item ${typeClass} ${selected ? "selected" : ""}"
      type="button"
      data-row-id="${escapeHtml(row.id)}"
      style="--row-indent: ${Math.min(row.depth, 4) * 18}px;"
    >
      <span class="navigator-row-indent" aria-hidden="true"></span>
      <span class="navigator-row-glyph" aria-hidden="true"></span>
      <span class="navigator-row-text">
        <strong>${escapeHtml(title)}</strong>
        <span>${typeLabel}</span>
      </span>
    </button>
  `;
}

function navigatorToken(label: string, type: "resource" | "role"): string {
  return `<span class="navigator-token ${type}">${escapeHtml(label)}</span>`;
}

function enterpriseNavigatorMarkup(): string {
  const trees = enterpriseTrees;
  const count =
    (trees?.resources.length ?? 0) +
    (trees?.roles.length ?? 0) +
    (trees?.accessGroups.length ?? 0) +
    (trees?.calendars.length ?? 0) +
    (trees?.users.length ?? 0);
  return `
    <section class="navigator-block navigator-enterprise">
      <details class="navigator-create enterprise-disclosure" id="enterprise-disclosure" ${enterpriseOpen ? "open" : ""}>
        <summary>
          <span>Enterprise</span>
          <small>${enterpriseLoading ? "loading" : count}</small>
        </summary>
        <div class="enterprise-tabs" role="tablist" aria-label="Enterprise trees">
          ${enterpriseTabButton("resources", "Resources", trees?.resources.length ?? 0)}
          ${enterpriseTabButton("roles", "Roles", trees?.roles.length ?? 0)}
          ${enterpriseTabButton("groups", "Groups", trees?.accessGroups.length ?? 0)}
          ${enterpriseTabButton("calendars", "Calendars", trees?.calendars.length ?? 0)}
          ${enterpriseTabButton("users", "Users", trees?.users.length ?? 0)}
        </div>
        ${enterpriseSectionMarkup(trees)}
      </details>
    </section>
  `;
}

function enterpriseTabButton(id: typeof enterpriseSection, label: string, count: number): string {
  return `<button type="button" role="tab" data-enterprise-section="${id}" aria-selected="${enterpriseSection === id}" class="${enterpriseSection === id ? "selected" : ""}">${escapeHtml(label)} <small>${count}</small></button>`;
}

function enterpriseSectionMarkup(trees: EnterpriseTrees | undefined): string {
  if (enterpriseLoading && !trees) {
    return `<p class="navigator-empty">Loading enterprise trees...</p>`;
  }
  if (enterpriseSection === "users") {
    const users = trees?.users ?? [];
    const editing = users.find((user) => user.id === enterpriseEditId);
    const signedInUserId = liveSession?.userId;
    const signedIn = Boolean(editing && signedInUserId && editing.id === signedInUserId);
    const options = resourceLinkOptions(users, trees?.resources ?? [], editing?.id);
    return `
      <div class="enterprise-tree">
        ${
          users.length
            ? users
                .map(
                  (user) => `
                    <div class="enterprise-item ${user.id === enterpriseEditId ? "selected" : ""}">
                      <button type="button" data-enterprise-edit="${escapeHtml(user.id)}">
                        ${escapeHtml(user.name || `User ${user.id}`)}
                        <small>${escapeHtml(user.resourceLabel || "No resource")} · ${(user.memberships ?? []).length} groups</small>
                      </button>
                    </div>`,
                )
                .join("")
            : `<p class="navigator-empty">No users yet.</p>`
        }
      </div>
      <form class="navigator-create-form" id="enterprise-create-form">
        ${
          editing
            ? ""
            : `<label>Name <input name="name" required placeholder="User name" ${savingKey ? "disabled" : ""}></label>`
        }
        <label>Linked resource
          <select name="resourceId" ${savingKey ? "disabled" : ""}>
            <option value="" ${signedIn ? "disabled" : ""}>${signedIn ? "Required for the signed-in user" : "Not linked"}</option>
            ${options
              .map(
                (resource) =>
                  `<option value="${escapeHtml(resource.id)}" ${resource.id === editing?.resourceId ? "selected" : ""} ${resource.disabled ? "disabled" : ""}>${escapeHtml(resource.label)}${resource.takenBy ? ` (linked to ${escapeHtml(resource.takenBy)})` : ""}</option>`,
              )
              .join("")}
          </select>
        </label>
        <p class="navigator-empty">One resource can be linked to only one user.</p>
        <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>${editing ? "Save link" : "Add user"}</button>
        ${editing ? `<button class="text-button" type="button" id="enterprise-cancel-edit">Cancel</button>` : ""}
      </form>
      ${editing ? userMembershipsMarkup(editing, trees) : ""}
    `;
  }
  if (enterpriseSection === "calendars") {
    const calendars = trees?.calendars ?? [];
    const editing = calendars.find((calendar) => calendar.id === enterpriseEditId);
    return `
      <div class="enterprise-tree">
        ${
          calendars.length
            ? calendars
                .map(
                  (calendar) => `
                    <div class="enterprise-item ${calendar.id === enterpriseEditId ? "selected" : ""}">
                      <button type="button" data-enterprise-edit="${escapeHtml(calendar.id)}">${escapeHtml(calendar.name)}${calendar.isDefault ? " (default)" : ""}</button>
                      <button type="button" data-enterprise-delete="${escapeHtml(calendar.id)}" aria-label="Delete ${escapeHtml(calendar.name)}" ${savingKey || calendar.isDefault || calendars.length < 2 ? "disabled" : ""}>×</button>
                    </div>`,
                )
                .join("")
            : `<p class="navigator-empty">No calendars yet.</p>`
        }
      </div>
      <form class="navigator-create-form" id="enterprise-create-form">
        <label>Name <input name="name" required placeholder="${editing ? "Calendar name" : "New calendar"}" value="${escapeHtml(editing?.name ?? "")}" ${savingKey ? "disabled" : ""}></label>
        ${editing ? calendarHoursFields(editing.hours) : ""}
        ${
          editing
            ? `<label>Replace with when deleting
                <select name="replacementId" ${savingKey ? "disabled" : ""}>
                  ${calendars.filter((calendar) => calendar.id !== editing.id).map((calendar) => `<option value="${escapeHtml(calendar.id)}">${escapeHtml(calendar.name)}</option>`).join("")}
                </select>
              </label>`
            : ""
        }
        <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>${editing ? "Save calendar" : "Add calendar"}</button>
        ${editing ? `<button class="text-button" type="button" id="enterprise-cancel-edit">Cancel</button>` : ""}
      </form>
    `;
  }
  if (enterpriseSection === "groups") {
    const groups = trees?.accessGroups ?? [];
    const rows = flattenEnterpriseTree(groups);
    const editing = groups.find((group) => group.id === enterpriseEditId);
    return `
      <div class="enterprise-tree">
        ${
          rows.length
            ? rows
                .map(
                  (row) => `
                    <div class="enterprise-item ${row.item.id === enterpriseEditId ? "selected" : ""}" style="--row-indent: ${row.depth * 14}px;">
                      <button type="button" data-enterprise-edit="${escapeHtml(row.item.id)}">${escapeHtml(enterpriseGroupTitle(row.item))}<small>${(row.item.members ?? []).length} members</small></button>
                      <button type="button" data-enterprise-delete="${escapeHtml(row.item.id)}" aria-label="Delete ${escapeHtml(enterpriseGroupTitle(row.item))}" ${savingKey ? "disabled" : ""}>×</button>
                    </div>`,
                )
                .join("")
            : `<p class="navigator-empty">No access groups yet.</p>`
        }
      </div>
      <form class="navigator-create-form" id="enterprise-create-form">
        <label>Name <input name="name" required placeholder="Access group" value="${escapeHtml(editing?.name ?? "")}" ${savingKey ? "disabled" : ""}></label>
        <label>Parent
          <select name="parentId" ${savingKey ? "disabled" : ""}>
            <option value="">Top level</option>
            ${groups.filter((group) => group.id !== editing?.id).map((group) => `<option value="${escapeHtml(group.id)}" ${group.id === editing?.parentId ? "selected" : ""}>${escapeHtml(group.name)}</option>`).join("")}
          </select>
        </label>
        <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>${editing ? "Save group" : "Add group"}</button>
        ${editing ? `<button class="text-button" type="button" id="enterprise-cancel-edit">Cancel</button>` : ""}
      </form>
      ${editing ? accessGroupMembersMarkup(editing, trees) : ""}
    `;
  }
  const actors = enterpriseSection === "roles" ? (trees?.roles ?? []) : (trees?.resources ?? []);
  const rows = flattenEnterpriseTree(actors);
  const noun = enterpriseSection === "roles" ? "role" : "resource";
  const editing = actors.find((actor) => actor.id === enterpriseEditId);
  return `
    <div class="enterprise-tree">
      ${
        rows.length
          ? rows
              .map(
                (row) => `
                  <div class="enterprise-item ${row.item.type} ${row.item.id === enterpriseEditId ? "selected" : ""}" style="--row-indent: ${row.depth * 14}px;">
                    <button type="button" data-enterprise-edit="${escapeHtml(row.item.id)}">${escapeHtml(enterpriseActorTitle(row.item))}</button>
                    <button type="button" data-enterprise-delete="${escapeHtml(row.item.id)}" aria-label="Delete ${escapeHtml(enterpriseActorTitle(row.item))}" ${savingKey ? "disabled" : ""}>×</button>
                  </div>`,
              )
              .join("")
          : `<p class="navigator-empty">No ${noun}s yet.</p>`
      }
    </div>
    <form class="navigator-create-form" id="enterprise-create-form">
      <label>Short name <input name="shortName" placeholder="ENG" value="${escapeHtml(editing?.shortName ?? "")}" ${savingKey ? "disabled" : ""}></label>
      <label>Name <input name="name" required placeholder="${editing ? "Name" : `New ${noun}`}" value="${escapeHtml(editing && editing.label !== editing.shortName ? editing.label.replace(`${editing.shortName} - `, "") : editing?.label ?? "")}" ${savingKey ? "disabled" : ""}></label>
      <label>Parent
        <select name="parentId" ${savingKey ? "disabled" : ""}>
          <option value="">Top level</option>
          ${actors.filter((actor) => actor.id !== editing?.id).map((actor) => `<option value="${escapeHtml(actor.id)}" ${actor.id === editing?.parentId ? "selected" : ""}>${escapeHtml(enterpriseActorTitle(actor))}</option>`).join("")}
        </select>
      </label>
      ${
        enterpriseSection === "resources"
          ? `<label>Working calendar
              <select name="calendarId" ${savingKey ? "disabled" : ""}>
                <option value="">Default calendar</option>
                ${(trees?.calendars ?? []).map((calendar) => `<option value="${escapeHtml(calendar.id)}" ${calendar.id === editing?.calendarId ? "selected" : ""}>${escapeHtml(calendar.name)}</option>`).join("")}
              </select>
            </label>`
          : ""
      }
      <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>${editing ? `Save ${noun}` : `Add ${noun}`}</button>
      ${editing ? `<button class="text-button" type="button" id="enterprise-cancel-edit">Cancel</button>` : ""}
    </form>
  `;
}

function defaultProjectProfileId(trees: EnterpriseTrees | undefined): string {
  const profiles = trees?.projectProfiles ?? [];
  return profiles.find((profile) => profile.isDefault)?.id ?? profiles[0]?.id ?? "";
}

function projectProfileSelect(trees: EnterpriseTrees | undefined, selectedId: string, name = "profileId"): string {
  const profiles = trees?.projectProfiles ?? [];
  if (!profiles.length) {
    return `<p class="navigator-empty">No project security profiles are available.</p>`;
  }
  const current = selectedId || defaultProjectProfileId(trees);
  return `
    <label>Security profile
      <select name="${escapeHtml(name)}" ${savingKey ? "disabled" : ""}>
        ${profiles
          .map(
            (profile) =>
              `<option value="${escapeHtml(profile.id)}" ${profile.id === current ? "selected" : ""}>${escapeHtml(profile.name || profile.id)}${profile.isDefault ? " (default)" : ""}</option>`,
          )
          .join("")}
      </select>
    </label>
  `;
}

function accessGroupMembersMarkup(group: EnterpriseAccessGroup, trees: EnterpriseTrees | undefined): string {
  const members = group.members ?? [];
  const taken = new Set(members.map((member) => member.userId));
  const available = (trees?.users ?? []).filter((user) => !taken.has(user.id));
  return `
    <section class="enterprise-members">
      <h4>Members</h4>
      ${
        members.length
          ? `<ul class="enterprise-member-list">
              ${members
                .map(
                  (member) => `
                    <li class="enterprise-member">
                      <span>${escapeHtml(member.userName || `User ${member.userId}`)}</span>
                      <label>
                        <select data-member-profile data-group-id="${escapeHtml(group.id)}" data-user-id="${escapeHtml(member.userId)}" ${savingKey ? "disabled" : ""}>
                          ${(trees?.projectProfiles ?? [])
                            .map(
                              (profile) =>
                                `<option value="${escapeHtml(profile.id)}" ${profile.id === member.profileId ? "selected" : ""}>${escapeHtml(profile.name || profile.id)}</option>`,
                            )
                            .join("")}
                        </select>
                      </label>
                      <button type="button" data-member-remove data-group-id="${escapeHtml(group.id)}" data-user-id="${escapeHtml(member.userId)}" aria-label="Remove ${escapeHtml(member.userName || member.userId)}" ${savingKey ? "disabled" : ""}>×</button>
                    </li>`,
                )
                .join("")}
            </ul>`
          : `<p class="navigator-empty">No users in this access group yet.</p>`
      }
      ${
        available.length
          ? `<form class="navigator-create-form" id="enterprise-member-form">
              <input type="hidden" name="groupId" value="${escapeHtml(group.id)}">
              <label>Add user
                <select name="userId" required ${savingKey ? "disabled" : ""}>
                  ${available
                    .map((user) => `<option value="${escapeHtml(user.id)}">${escapeHtml(user.name || `User ${user.id}`)}</option>`)
                    .join("")}
                </select>
              </label>
              ${projectProfileSelect(trees, defaultProjectProfileId(trees))}
              <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>Add member</button>
            </form>`
          : `<p class="navigator-empty">${(trees?.users ?? []).length ? "Every user is already in this group." : "Create a user before assigning members."}</p>`
      }
    </section>
  `;
}

function userMembershipsMarkup(user: EnterpriseUser, trees: EnterpriseTrees | undefined): string {
  const memberships = user.memberships ?? [];
  const taken = new Set(memberships.map((membership) => membership.groupId));
  const available = (trees?.accessGroups ?? []).filter((group) => !taken.has(group.id));
  return `
    <section class="enterprise-members">
      <h4>Access groups</h4>
      ${
        memberships.length
          ? `<ul class="enterprise-member-list">
              ${memberships
                .map(
                  (membership) => `
                    <li class="enterprise-member">
                      <span>${escapeHtml(membership.groupName || membership.groupId)}</span>
                      <label>
                        <select data-member-profile data-group-id="${escapeHtml(membership.groupId)}" data-user-id="${escapeHtml(user.id)}" ${savingKey ? "disabled" : ""}>
                          ${(trees?.projectProfiles ?? [])
                            .map(
                              (profile) =>
                                `<option value="${escapeHtml(profile.id)}" ${profile.id === membership.profileId ? "selected" : ""}>${escapeHtml(profile.name || profile.id)}</option>`,
                            )
                            .join("")}
                        </select>
                      </label>
                      <button type="button" data-member-remove data-group-id="${escapeHtml(membership.groupId)}" data-user-id="${escapeHtml(user.id)}" aria-label="Remove ${escapeHtml(membership.groupName || membership.groupId)}" ${savingKey ? "disabled" : ""}>×</button>
                    </li>`,
                )
                .join("")}
            </ul>`
          : `<p class="navigator-empty">This user is not in an access group yet.</p>`
      }
      ${
        available.length
          ? `<form class="navigator-create-form" id="enterprise-member-form">
              <input type="hidden" name="userId" value="${escapeHtml(user.id)}">
              <label>Add group
                <select name="groupId" required ${savingKey ? "disabled" : ""}>
                  ${available
                    .map((group) => `<option value="${escapeHtml(group.id)}">${escapeHtml(group.name || group.id)}</option>`)
                    .join("")}
                </select>
              </label>
              ${projectProfileSelect(trees, defaultProjectProfileId(trees))}
              <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>Add group</button>
            </form>`
          : `<p class="navigator-empty">${(trees?.accessGroups ?? []).length ? "This user is already in every access group." : "Create an access group first."}</p>`
      }
    </section>
  `;
}

function displayTitle(shortName: string, name: string): string {
  if (!shortName) {
    return name;
  }
  if (!name || name === shortName) {
    return shortName;
  }
  return `${shortName} - ${name}`;
}

function projectButton(project: CommunigramProjectSummary, selected: boolean): string {
  return `
    <button class="row-list-button ${selected ? "selected" : ""}" type="button" data-project-id="${escapeHtml(project.id)}">
      <span class="row-type-pill project">Project</span>
      <span class="row-list-text">
        <strong>${escapeHtml(project.shortName || project.id)}</strong>
        <span>${escapeHtml(project.name)}</span>
      </span>
    </button>
  `;
}

function rowListButton(id: string, type: string, shortName: string, name: string, selected: boolean): string {
  const typeLabel = type === "project" ? "Project" : type === "wbs" ? "WBS" : "Task";
  return `
    <button class="row-list-button ${selected ? "selected" : ""}" type="button" data-row-id="${escapeHtml(id)}">
      <span class="row-type-pill ${escapeHtml(type)}">${typeLabel}</span>
      <span class="row-list-text">
        <strong>${escapeHtml(shortName || id)}</strong>
        <span>${escapeHtml(name)}</span>
      </span>
    </button>
  `;
}

function renderInspector(matrix: CommunigramMatrixProjection): void {
  void matrix;
  inspector.hidden = true;
  inspector.replaceChildren();
}

function showsInspector(selection: MatrixSelection): boolean {
  void selection;
  return false;
}

function renderRowInspector(rowId: string, matrix: CommunigramMatrixProjection): void {
  const line = lineById(rowId);
  const isProject = rowId === currentView.project.id;
  const markers = matrix.markersForRow(rowId);
  const columnLabelById = new Map(matrix.columns.map((column) => [column.id, column.label]));

  inspector.innerHTML = `
    ${inspectorHeader(isProject ? "Project" : line?.milestone ? "Milestone" : line?.type ?? "Row", selectedRowTitle(rowId))}
    ${
      isProject
        ? `
          <dl class="inspector-grid">
            <div><dt>Status</dt><dd>${escapeHtml(currentView.project.status ?? "")}</dd></div>
            <div><dt>Visible markers</dt><dd>${markers.length}</dd></div>
          </dl>
        `
        : line
          ? rowEditForm(line)
          : `<p class="muted-copy">This row is not present in the current project view.</p>`
    }
    <section class="marker-list-section">
      <h3>Visible markers</h3>
      <ul class="marker-list">
        ${
          markers.length
            ? markers
                .map(
                  (marker) =>
                    `<li><span class="marker-kind">${escapeHtml(marker.kind)}</span><span>${escapeHtml(columnLabelById.get(marker.columnId) ?? marker.columnId)}</span></li>`,
                )
                .join("")
            : `<li><span>No markers in the current view</span></li>`
        }
      </ul>
    </section>
    ${
      !isProject && line
        ? `<button class="danger-button" id="delete-line" type="button" ${savingKey === `line:${line.id}` ? "disabled" : ""}>Delete row</button>`
        : ""
    }
  `;

  bindInspectorChrome();
  if (line) {
    bindLineForm(inspector, line);
    const deleteButton = inspector.querySelector<HTMLButtonElement>("#delete-line");
    deleteButton?.addEventListener("click", () => {
      if (confirm(`Delete ${line.shortName || line.name}?`)) {
        void save(`line:${line.id}`, () => adapter.deleteLine(writeProjectId(line.id), line.id), { selection: { type: "none" } });
      }
    });
  }
}

function renderColumnInspector(columnId: string): void {
  const column = currentView.columns.find((candidate) => candidate.id === columnId);
  inspector.innerHTML = `
    ${inspectorHeader(column?.type ?? "Column", column?.label ?? columnId)}
    <dl class="inspector-grid">
      <div><dt>ID</dt><dd>${escapeHtml(columnId)}</dd></div>
      <div><dt>Parent</dt><dd>${escapeHtml(column?.parentId || "None")}</dd></div>
      <div><dt>Sequence</dt><dd>${column?.sequenceNumber ?? ""}</dd></div>
    </dl>
  `;
  bindInspectorChrome();
}

function renderCellInspector(rowId: string, columnId: string): void {
  const marker = currentView.markers.find((candidate) => candidate.rowId === rowId && candidate.columnId === columnId);
  inspector.innerHTML = `
    ${inspectorHeader("Cell", `${selectedRowTitle(rowId)} / ${columnTitle(columnId)}`)}
    ${markerActionPanel(rowId, columnId, marker)}
  `;
  bindInspectorChrome();
  bindMarkerActions(rowId, columnId);
}

function renderMarkerInspector(rowId: string, columnId: string): void {
  const marker = currentView.markers.find((candidate) => candidate.rowId === rowId && candidate.columnId === columnId);
  inspector.innerHTML = `
    ${inspectorHeader(marker?.kind ?? "Marker", `${selectedRowTitle(rowId)} / ${columnTitle(columnId)}`)}
    ${markerActionPanel(rowId, columnId, marker)}
  `;
  bindInspectorChrome();
  bindMarkerActions(rowId, columnId);
}

function renderRelationshipInspector(relationshipId: string): void {
  const relationship = currentView.relationships.find((candidate) => candidate.id === relationshipId);
  inspector.innerHTML = `
    ${inspectorHeader("Relationship", relationshipId)}
    ${
      relationship
        ? `
          <dl class="inspector-grid">
            <div><dt>From</dt><dd>${escapeHtml(selectedRowTitle(relationship.predecessorId))}</dd></div>
            <div><dt>To</dt><dd>${escapeHtml(selectedRowTitle(relationship.successorId))}</dd></div>
          </dl>
          <button class="danger-button" id="delete-relationship" type="button" ${savingKey === `relationship:${relationship.id}` ? "disabled" : ""}>Delete arrow</button>
        `
        : `<p class="muted-copy">This relationship is not present in the current project view.</p>`
    }
  `;
  bindInspectorChrome();
  inspector.querySelector<HTMLButtonElement>("#delete-relationship")?.addEventListener("click", () => {
    if (relationship && confirm("Delete this arrow?")) {
      void save(`relationship:${relationship.id}`, () => adapter.deleteRelationship(writeProjectId(relationship.predecessorId), relationship.id), {
        selection: { type: "none" },
      });
    }
  });
}

function rowEditForm(line: CommunigramProjectViewLine): string {
  const field = (name: Parameters<typeof canEditLineField>[2], markup: string) =>
    canEditLineField(currentView, line.id, name) ? markup : "";
  const accessGroupId = projectAccessGroupId(currentView, line);
  const accessOptions = projectAccessOptions(currentView.accessGroups ?? []);
  return `
    ${
      (line.type === "project" || line.type === "wbs") && canEditLineField(currentView, line.id, "projectStatus")
        ? `<label class="project-lifecycle-field">
            <span>Lifecycle status</span>
            <select id="project-lifecycle-status" ${savingKey === `project-status:${line.id}` ? "disabled" : ""}>
              ${projectStatusOptions
                .map(
                  (option) =>
                    `<option value="${option.value}" ${option.value === normalizedProjectStatus(line.status) ? "selected" : ""}>${option.label}</option>`,
                )
                .join("")}
            </select>
          </label>`
        : ""
    }
    ${
      (line.type === "project" || line.type === "wbs") &&
      canEditLineField(currentView, line.id, "accessGroupId") &&
      accessOptions.length > 0
        ? `<label class="project-access-field">
            <span>Access group</span>
            <select id="project-access-group" ${savingKey === `project-access:${line.id}` ? "disabled" : ""}>
              ${accessOptions
                .map(
                  (option) =>
                    `<option value="${escapeHtml(option.id)}" ${option.id === accessGroupId ? "selected" : ""}>${escapeHtml(option.displayLabel)}</option>`,
                )
                .join("")}
            </select>
            <small>Controls who can open and edit this ${line.type === "project" ? "project" : "branch"}.</small>
          </label>`
        : ""
    }
    ${
      line.type === "project" &&
      canEditLineField(currentView, line.id, "defaultCalendarId") &&
      (currentView.calendars ?? []).length > 0
        ? `<label class="project-calendar-field">
            <span>Default work calendar</span>
            <select id="project-default-calendar" ${savingKey === `project-calendar:${line.id}` ? "disabled" : ""}>
              ${(currentView.calendars ?? [])
                .map(
                  (calendar) =>
                    `<option value="${escapeHtml(calendar.id)}" ${calendar.id === currentView.project.defaultCalendarId ? "selected" : ""}>${escapeHtml(calendar.name || `Calendar ${calendar.id}`)}${calendar.isDefault ? " (enterprise default)" : ""}</option>`,
                )
                .join("")}
            </select>
            <small>New activities inherit this calendar; existing task overrides stay unchanged.</small>
          </label>`
        : ""
    }
    ${
      line.type === "project" && canEditLineField(currentView, line.id, "defaultDurationType")
        ? `<label class="project-duration-type-field">
            <span>Default duration behavior</span>
            <select id="project-default-duration-type" ${savingKey === `project-duration-type:${line.id}` ? "disabled" : ""}>
              ${durationTypeOptions
                .map(
                  (option) =>
                    `<option value="${option.value}" ${option.value === (currentView.project.defaultDurationType ?? "FD_FDAUPT") ? "selected" : ""}>${escapeHtml(option.label)}</option>`,
                )
                .join("")}
            </select>
            <small>${escapeHtml(durationTypeOptions.find((option) => option.value === (currentView.project.defaultDurationType ?? "FD_FDAUPT"))?.description ?? "New activities inherit this scheduling behavior.")}</small>
          </label>`
        : ""
    }
    ${
      line.type === "project" && canEditLineField(currentView, line.id, "automaticWorkStatusReset")
        ? `<section class="project-status-reset-field">
            <div>
              <strong>Scheduled status reset</strong>
              <small>Include this project when stale work signals are reset to neutral.</small>
            </div>
            <label class="compact-switch">
              <input id="project-automatic-status-reset" type="checkbox" role="switch" ${currentView.project.automaticWorkStatusReset ? "checked" : ""} ${savingKey === `project-status-reset:${line.id}` ? "disabled" : ""} aria-label="Include this project in scheduled work-status resets">
              <span aria-hidden="true"></span>
            </label>
          </section>`
        : ""
    }
    ${
      line.type === "project" &&
      canEditLineField(currentView, line.id, "dataDate") &&
      canEditLineField(currentView, line.id, "mustFinishDate")
        ? `<form class="project-schedule-boundaries" id="project-schedule-boundaries">
            <div class="project-boundaries-heading">
              <span>Schedule boundaries</span>
              <small>Dates used by the project scheduler</small>
            </div>
            <div class="project-boundaries-grid">
              <label>
                <span>Data date</span>
                <input name="dataDate" type="date" required value="${dateInputValue(currentView.project.dataDate)}" ${savingKey === `project-boundaries:${line.id}` ? "disabled" : ""}>
              </label>
              <label>
                <span>Required finish</span>
                <input name="mustFinishDate" type="date" value="${dateInputValue(currentView.project.mustFinishDate)}" ${savingKey === `project-boundaries:${line.id}` ? "disabled" : ""}>
              </label>
            </div>
            <small class="project-boundaries-note">The data date moves to the first working time in the project calendar. Leave Required finish empty when the project has no fixed deadline.</small>
            <button class="secondary-button" type="submit" ${savingKey === `project-boundaries:${line.id}` ? "disabled" : ""}>Save schedule dates</button>
          </form>`
        : ""
    }
    ${
      line.type === "task" && canEditLineField(currentView, line.id, "taskType")
        ? `<label class="task-classification-field">
            <span>Activity type</span>
            <select id="task-classification" ${savingKey === `task-type:${line.id}` ? "disabled" : ""}>
              ${taskTypeOptions
                .map(
                  (option) =>
                    `<option value="${option.value}" ${option.value === normalizedTaskType(line) ? "selected" : ""}>${option.label}</option>`,
                )
                .join("")}
            </select>
          </label>`
        : ""
    }
    <form class="edit-form" id="line-form" data-line-id="${escapeHtml(line.id)}">
      ${field("shortName", `<label>Short name <input name="shortName" value="${escapeHtml(line.shortName)}" ${savingKey === `line:${line.id}` ? "disabled" : ""}></label>`)}
      ${field("name", `<label>Name <input name="name" value="${escapeHtml(line.name)}" ${savingKey === `line:${line.id}` ? "disabled" : ""}></label>`)}
      ${field("deliverable", `<label>Deliverable <textarea name="deliverable" ${savingKey === `line:${line.id}` ? "disabled" : ""}>${escapeHtml(line.deliverable)}</textarea></label>`)}
      ${field("requirement", `<label>Requirement <textarea name="requirement" ${savingKey === `line:${line.id}` ? "disabled" : ""}>${escapeHtml(line.requirement)}</textarea></label>`)}
      ${!line.milestone ? field("duration", `<label>Duration <input name="duration" type="number" min="0" step="0.25" value="${line.duration}" ${savingKey === `line:${line.id}` ? "disabled" : ""}></label>`) : ""}
      <button class="secondary-button" type="submit" ${savingKey === `line:${line.id}` ? "disabled" : ""}>Save row</button>
    </form>
  `;
}

function rowAssignmentPanel(line: CommunigramProjectViewLine): string {
  const capabilities = lineCapabilities(currentView, line.id);
  if (!capabilities.editOwner && !capabilities.editParticipants) {
    return "";
  }
  const taskAssignments = line.type === "task" && capabilities.editParticipants;
  const assignmentKindCount = Number(capabilities.editOwner) + (taskAssignments ? 2 : 0);
  return `
    <section class="row-assignment-panel" data-row-id="${escapeHtml(line.id)}">
      <div class="row-assignment-heading">
        <div>
          <span>Matrix columns</span>
          <h3>Resources &amp; roles</h3>
        </div>
        <small>Assigning an unused resource adds its column</small>
      </div>
      ${taskAssignments ? rowAssignmentEffortPanel(line) : ""}
      <div class="assignment-kind-control" role="group" aria-label="Assignment type" style="--assignment-kind-count: ${assignmentKindCount};">
        ${capabilities.editOwner ? `<button type="button" data-assignment-kind="OWNER" aria-pressed="${taskAssignments ? "false" : "true"}">Responsible</button>` : ""}
        ${taskAssignments ? `<button class="active" type="button" data-assignment-kind="PARTICIPANT" aria-pressed="true">Participant</button>` : ""}
        ${taskAssignments ? `<button type="button" data-assignment-kind="INFORMED" aria-pressed="false">Informed</button>` : ""}
      </div>
      <label class="assignment-search">
        <span>Find a resource or role</span>
        <input id="row-column-search" type="search" autocomplete="off" placeholder="Name, ID, resource or role">
      </label>
      <div class="assignment-results" id="row-assignment-results" role="listbox" aria-label="Resources and roles"></div>
      <p class="assignment-result-count" id="assignment-result-count" aria-live="polite"></p>
      <details class="document-link-disclosure assignment-create">
        <summary>Create resource or role</summary>
        <form class="navigator-create-form" id="create-assignment-actor">
          <label>Type
            <select name="type" ${savingKey ? "disabled" : ""}>
              <option value="resource">Resource</option>
              <option value="role">Role</option>
            </select>
          </label>
          <label>Short name <input name="shortName" placeholder="ENG" ${savingKey ? "disabled" : ""}></label>
          <label>Name <input name="name" required placeholder="Engineering" ${savingKey ? "disabled" : ""}></label>
          <button class="secondary-button" type="submit" ${savingKey ? "disabled" : ""}>Create and list</button>
        </form>
      </details>
    </section>
  `;
}

function rowAssignmentEffortPanel(line: CommunigramProjectViewLine): string {
  const columns = new Map(assignmentColumns(currentView).map((column) => [column.id, column]));
  const assignments = currentView.markers
    .filter((marker) => marker.rowId === line.id && marker.kind !== "INFORMED" && columns.has(marker.columnId))
    .sort((left, right) => Number(isOwnerMarkerKind(right.kind)) - Number(isOwnerMarkerKind(left.kind)));
  if (!assignments.length) {
    return `<p class="assignment-effort-empty">Assign a responsible resource or participant to plan effort.</p>`;
  }
  return `
    <div class="assignment-effort-list" aria-label="Assignment effort">
      ${assignments
        .map((marker) => {
          const column = columns.get(marker.columnId)!;
          const saving = savingKey === `workload:${line.id}:${marker.columnId}`;
          const allocation = Math.max(0, (marker.plannedUnitsPerTime ?? 0) * 100);
          const actual = Math.max(0, marker.actualUnits ?? 0);
          const remaining = Math.max(0, marker.remainingUnits ?? (marker.plannedUnits ?? 0) - actual);
          return `
            <form class="assignment-effort-form" data-workload-column-id="${escapeHtml(marker.columnId)}">
              <div class="assignment-effort-title">
                <span class="assignment-swatch ${escapeHtml(column.type)}" aria-hidden="true"></span>
                <div><strong>${escapeHtml(column.label)}</strong><small>${escapeHtml(markerLabel(marker.kind))}</small></div>
              </div>
              <label><span>Planned</span><span class="effort-input"><input name="plannedUnits" type="number" min="0" step="0.25" value="${formatWorkloadNumber(marker.plannedUnits)}" ${saving ? "disabled" : ""}><small>h</small></span></label>
              <label><span>Allocation</span><span class="effort-input"><input name="allocation" type="number" min="0" max="1000" step="5" value="${formatWorkloadNumber(allocation)}" ${saving ? "disabled" : ""}><small>%</small></span></label>
              <div class="assignment-effort-actual"><span>Actual / remaining</span><strong>${formatWorkloadHours(actual)} / ${formatWorkloadHours(remaining)}</strong></div>
              <button class="assignment-effort-save" type="submit" ${saving ? "disabled" : ""}>${saving ? "Saving" : "Save effort"}</button>
            </form>`;
        })
        .join("")}
    </div>`;
}

function canAccessTaskTimesheet(line: CommunigramProjectViewLine): boolean {
  if (line.type !== "task" || !currentView.currentUserColumnId) {
    return false;
  }
  const marker = currentMarker(line.id, currentView.currentUserColumnId);
  return Boolean(marker && marker.kind !== "INFORMED");
}

function taskTimesheetPanel(line: CommunigramProjectViewLine): string {
  if (line.type !== "task") {
    return "";
  }
  const key = taskActivityKey(selectedProjectId, line.id);
  const timesheet = taskTimesheetByRowId.get(key);
  if (taskTimesheetLoading.has(key) && !timesheet) {
    return `<section class="task-timesheet-panel" aria-busy="true"><p class="timesheet-empty">Loading your time...</p></section>`;
  }
  if (!timesheet) {
    return `
      <section class="task-timesheet-panel">
        <button class="secondary-button" id="reload-task-timesheet" type="button">Load my time</button>
      </section>`;
  }

  const entries = timesheet.entries.slice(0, 12);
  const draftCount = timesheet.entries.filter((entry) => entry.status === "DRAFT").length;
  const submittedHours = sumTimesheetHours(timesheet.entries.filter((entry) => entry.status === "SUBMITTED"));
  const acceptedHours = sumTimesheetHours(timesheet.entries.filter((entry) => entry.status === "ACCEPTED"));
  const saving = Boolean(savingKey?.startsWith(`timesheet:${line.id}:`));
  return `
    <section class="task-timesheet-panel">
      <div class="timesheet-heading">
        <div><span>Actual effort</span><h3>My time</h3></div>
        <div class="timesheet-totals" aria-label="Time entry totals">
          <span><strong>${formatWorkloadHours(acceptedHours)}</strong> accepted</span>
          <span><strong>${formatWorkloadHours(submittedHours)}</strong> awaiting review</span>
        </div>
      </div>
      ${
        timesheet.canLogTime
          ? `
            <form class="timesheet-new-form" id="timesheet-new-form">
              <label><span>Work date</span><input name="date" type="date" required max="${todayDateInputValue()}" value="${todayDateInputValue()}" ${saving ? "disabled" : ""}></label>
              <label><span>Hours</span><span class="effort-input"><input name="amount" type="number" min="0.25" max="24" step="0.25" required placeholder="0" ${saving ? "disabled" : ""}><small>h</small></span></label>
              <button class="primary-compact-button" type="submit" ${saving ? "disabled" : ""}>Log time</button>
            </form>`
          : `<p class="timesheet-guidance">Time can be entered only for your own working assignment on this task.</p>`
      }
      ${
        entries.length
          ? `<div class="timesheet-entry-list" aria-label="Recent time entries">
              ${entries.map((entry) => taskTimesheetEntryMarkup(entry, saving)).join("")}
            </div>`
          : `<p class="timesheet-empty">No time has been recorded for this task yet.</p>`
      }
      ${
        draftCount
          ? `<div class="timesheet-submit-row">
              <span>${draftCount} draft ${draftCount === 1 ? "entry" : "entries"}</span>
              <button class="secondary-button" id="submit-task-timesheet" type="button" ${saving ? "disabled" : ""}>Submit for approval</button>
            </div>`
          : ""
      }
      ${timesheet.entries.length > entries.length ? `<p class="timesheet-more">${timesheet.entries.length - entries.length} earlier entries not shown</p>` : ""}
    </section>`;
}

function taskTimesheetEntryMarkup(entry: TaskTimesheetEntry, saving: boolean): string {
  const editable = entry.status === "DRAFT" || entry.status === "REFUSED";
  return `
    <form class="timesheet-entry" data-timesheet-entry-id="${escapeHtml(entry.id)}" data-timesheet-status="${escapeHtml(entry.status)}">
      <div class="timesheet-entry-date"><strong>${escapeHtml(formatTimesheetDate(entry.date))}</strong><span class="timesheet-status">${escapeHtml(timesheetStatusLabel(entry.status))}</span></div>
      ${
        editable
          ? `<label class="timesheet-entry-hours"><span class="effort-input"><input aria-label="Hours" name="amount" type="number" min="0.25" max="24" step="0.25" value="${formatWorkloadNumber(entry.amount)}" ${saving ? "disabled" : ""}><small>h</small></span></label>
             <button class="timesheet-icon-action" type="submit" title="Save hours" aria-label="Save ${escapeHtml(formatTimesheetDate(entry.date))}" ${saving ? "disabled" : ""}>Save</button>
             ${entry.status === "DRAFT" ? `<button class="timesheet-icon-action danger-subtle" type="button" data-delete-timesheet-entry aria-label="Delete ${escapeHtml(formatTimesheetDate(entry.date))}" ${saving ? "disabled" : ""}>Delete</button>` : ""}`
          : `<strong class="timesheet-readonly-hours">${formatWorkloadHours(entry.amount)}</strong>`
      }
      ${entry.status === "REFUSED" ? `<small class="timesheet-refused-note">Revise and save to return this entry to draft.</small>` : ""}
    </form>`;
}

function sumTimesheetHours(entries: readonly TaskTimesheetEntry[]): number {
  return entries.reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
}

function timesheetStatusLabel(status: TaskTimesheetEntry["status"]): string {
  if (status === "SUBMITTED") return "Awaiting review";
  if (status === "ACCEPTED") return "Accepted";
  if (status === "REFUSED") return "Changes requested";
  return "Draft";
}

function todayDateInputValue(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTimesheetDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" }).format(date);
}

function projectTimesheetReviewPanel(line: CommunigramProjectViewLine): string {
  if (line.type !== "project") {
    return "";
  }
  const review = projectTimesheetReviewByProjectId.get(selectedProjectId);
  if (projectTimesheetReviewLoading.has(selectedProjectId) && !review) {
    return `<section class="project-timesheet-review" aria-busy="true"><p class="timesheet-empty">Loading submitted time...</p></section>`;
  }
  if (!review) {
    return `<section class="project-timesheet-review"><button class="secondary-button" id="reload-project-timesheet-review" type="button">Load time review</button></section>`;
  }

  const pending = review.entries.filter((entry) => entry.status === "SUBMITTED");
  const history = review.entries.filter((entry) => entry.status !== "SUBMITTED").slice(0, 12);
  const pendingHours = sumReviewHours(pending);
  return `
    <section class="project-timesheet-review">
      <div class="timesheet-review-heading">
        <div><span>Manager workflow</span><h3>Time review</h3></div>
        <div class="timesheet-review-count" aria-label="Pending time"><strong>${pending.length}</strong><span>${formatWorkloadHours(pendingHours)} pending</span></div>
      </div>
      ${
        pending.length
          ? `<div class="timesheet-review-list" aria-label="Submitted time awaiting review">
              ${pending.map((entry) => projectTimesheetReviewEntryMarkup(entry, true)).join("")}
            </div>`
          : `<div class="timesheet-review-clear"><strong>All caught up</strong><span>There is no submitted time awaiting a decision.</span></div>`
      }
      ${
        history.length
          ? `<details class="timesheet-review-history">
              <summary>Recently reviewed <span>${history.length}</span></summary>
              <div class="timesheet-review-list history">
                ${history.map((entry) => projectTimesheetReviewEntryMarkup(entry, false)).join("")}
              </div>
            </details>`
          : ""
      }
    </section>`;
}

function projectTimesheetReviewEntryMarkup(entry: ProjectTimesheetReviewEntry, pending: boolean): string {
  const saving = savingKey === `timesheet-review:${entry.id}`;
  const statusLabel = entry.status === "ACCEPTED" ? "Accepted" : entry.status === "REFUSED" ? "Returned" : "Awaiting review";
  return `
    <article class="timesheet-review-entry" data-review-status="${escapeHtml(entry.status)}">
      <div class="timesheet-review-entry-main">
        <div class="timesheet-review-person"><strong>${escapeHtml(entry.columnLabel)}</strong><span>${escapeHtml(formatTimesheetDate(entry.date))}</span></div>
        <strong class="timesheet-review-hours">${formatWorkloadHours(entry.amount)}</strong>
      </div>
      <button class="timesheet-review-task" type="button" data-open-time-row="${escapeHtml(entry.rowId)}" title="Open this task">
        <span>${escapeHtml(entry.rowLabel)}</span><small>Open task</small>
      </button>
      ${
        pending
          ? `<div class="timesheet-review-actions">
              <button class="review-return-button" type="button" data-timesheet-decision="REFUSED" data-review-entry-id="${escapeHtml(entry.id)}" ${saving ? "disabled" : ""}>Return</button>
              <button class="review-accept-button" type="button" data-timesheet-decision="ACCEPTED" data-review-entry-id="${escapeHtml(entry.id)}" ${saving ? "disabled" : ""}>${saving ? "Saving" : "Accept"}</button>
            </div>`
          : `<div class="timesheet-review-result"><span>${escapeHtml(statusLabel)}</span>${entry.reviewedByLabel ? `<small>by ${escapeHtml(entry.reviewedByLabel)}</small>` : ""}</div>`
      }
    </article>`;
}

function sumReviewHours(entries: readonly ProjectTimesheetReviewEntry[]): number {
  return entries.reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
}

function markerActionPanel(rowId: string, columnId: string, marker?: CommunigramProjectViewMarker): string {
  return `
    <dl class="inspector-grid">
      <div><dt>Row</dt><dd>${escapeHtml(selectedRowTitle(rowId))}</dd></div>
      <div><dt>Column</dt><dd>${escapeHtml(columnTitle(columnId))}</dd></div>
      <div><dt>Marker</dt><dd>${escapeHtml(marker?.kind ?? "None")}</dd></div>
    </dl>
    <div class="action-grid">
      <button type="button" data-marker-kind="OWNER" ${savingKey === `marker:${rowId}:${columnId}` ? "disabled" : ""}>Owner</button>
      <button type="button" data-marker-kind="PARTICIPANT" ${savingKey === `marker:${rowId}:${columnId}` ? "disabled" : ""}>Participant</button>
      <button type="button" data-marker-kind="INFORMED" ${savingKey === `marker:${rowId}:${columnId}` ? "disabled" : ""}>Informed</button>
      <button class="danger-button" type="button" id="delete-marker" ${!marker || savingKey === `marker:${rowId}:${columnId}` ? "disabled" : ""}>Delete marker</button>
    </div>
  `;
}

function bindInspectorChrome(): void {
  inspector.querySelector<HTMLButtonElement>("#close-inspector")?.addEventListener("click", () => {
    interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined };
    render();
  });
}

function bindLineForm(container: ParentNode, line: CommunigramProjectViewLine): void {
  const form = container.querySelector<HTMLFormElement>("#line-form");
  if (!form) {
    return;
  }
  let lastSaved = lineRequestFromForm(form);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void commitLineForm(form, line, lastSaved, (next) => {
      lastSaved = next;
    });
  });
  form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea").forEach((control) => {
    control.addEventListener("keydown", (event) => {
      const keyboardEvent = event as KeyboardEvent;
      if (keyboardEvent.key === "Enter" && control.tagName !== "TEXTAREA") {
        keyboardEvent.preventDefault();
        void commitLineForm(form, line, lastSaved, (next) => {
          lastSaved = next;
        });
      }
    });
    control.addEventListener("blur", () => {
      void commitLineForm(form, line, lastSaved, (next) => {
        lastSaved = next;
      });
    });
  });
}

async function commitLineForm(
  form: HTMLFormElement,
  line: CommunigramProjectViewLine,
  lastSaved: UpdateLineRequest,
  updateSnapshot: (next: UpdateLineRequest) => void,
): Promise<void> {
  const next = lineRequestFromForm(form);
  if (JSON.stringify(next) === JSON.stringify(lastSaved)) {
    return;
  }
  updateSnapshot(next);
  await save(`line:${line.id}`, () => adapter.updateLine(writeProjectId(line.id), line.id, next), {
    selection: { type: "row", rowId: line.id },
  });
}

function lineRequestFromForm(form: HTMLFormElement): UpdateLineRequest {
  const data = new FormData(form);
  const result: UpdateLineRequest = {};
  for (const field of ["shortName", "name", "deliverable", "requirement"] as const) {
    if (data.has(field)) {
      result[field] = String(data.get(field) ?? "");
    }
  }
  if (data.has("duration")) {
    const duration = Number(data.get("duration"));
    result.duration = Number.isFinite(duration) ? duration : 0;
  }
  return result;
}

function bindMarkerActions(rowId: string, columnId: string): void {
  inspector.querySelectorAll<HTMLButtonElement>("[data-marker-kind]").forEach((button) => {
    button.addEventListener("click", () => {
      const requested = button.dataset.markerKind;
      const kind = requested === "OWNER" ? ownerKindForRow(rowId) : (requested as CommunigramMarkerKind);
      void save(`marker:${rowId}:${columnId}`, () => adapter.setMarker(writeProjectId(rowId), rowId, columnId, kind), {
        selection: { type: "marker", rowId, columnId },
      });
    });
  });
  inspector.querySelector<HTMLButtonElement>("#delete-marker")?.addEventListener("click", () => {
    void save(`marker:${rowId}:${columnId}`, () => adapter.deleteMarker(writeProjectId(rowId), rowId, columnId), {
      selection: { type: "cell", rowId, columnId },
    });
  });
}

function showMarkerMenu(rowId: string, columnId: string, position: { x: number; y: number }): void {
  const marker = currentMarker(rowId, columnId);
  const ownerMarker = Boolean(marker && isOwnerMarkerKind(marker.kind));
  const canEditMarker =
    canChangeMarker(currentView, rowId, "owner") ||
    canChangeMarker(currentView, rowId, "participant") ||
    Boolean(marker && canChangeMarker(currentView, rowId, ownerMarker ? "owner" : "participant"));
  if (
    !canEditMarker &&
    !canUpdateProgressAt(rowId, columnId)
  ) {
    errorMessage = "You do not have permission to change this cell.";
    render();
    return;
  }
  markerMenu = {
    rowId,
    columnId,
    x: position.x,
    y: position.y,
  };
  actionMenu = undefined;
  rowEditor = undefined;
  interaction = {
    ...interaction,
    selection: { type: "cell", rowId, columnId },
    pendingRelationshipSourceId: undefined,
    command: undefined,
  };
  selectionPeekPosition = position;
  errorMessage = "";
  render();
}

function renderMarkerMenu(): void {
  if (!markerMenu || savingKey) {
    markerMenuElement.hidden = true;
    markerMenuElement.replaceChildren();
    return;
  }

  const state = markerMenu;
  const marker = currentMarker(state.rowId, state.columnId);
  const choices = classicMarkerMenuChoices({
    isProjectRow: state.rowId === currentView.project.id,
    line: lineById(state.rowId),
  }).filter((choice) => markerChoiceAllowed(currentView, state.rowId, marker, choice));
  const canUpdateProgress = canUpdateProgressAt(state.rowId, state.columnId);

  markerMenuElement.hidden = false;
  markerMenuElement.style.left = "8px";
  markerMenuElement.style.top = "8px";
  markerMenuElement.innerHTML = `
    <div class="marker-menu-head">
      <span>Cell actions</span>
      <strong>${escapeHtml(columnTitle(state.columnId))}</strong>
      <small>${escapeHtml(selectedRowTitle(state.rowId))}</small>
    </div>
    ${
      choices.length
        ? `<section class="marker-menu-section">
            <div class="marker-menu-section-title">Marker</div>
            <div class="marker-menu-actions">${choices.map((choice) => markerMenuButton(choice, marker, state.rowId)).join("")}</div>
          </section>`
        : ""
    }
    ${canUpdateProgress ? progressStatusForm(state.rowId, state.columnId) : ""}
  `;
  markerMenuElement.scrollTop = 0;
  positionMarkerMenu(state);

  markerMenuElement.querySelectorAll<HTMLButtonElement>("[data-marker-menu-kind]").forEach((button) => {
    button.addEventListener("click", () => {
      const choice = button.dataset.markerMenuKind as MarkerMenuChoice | undefined;
      if (choice) {
        void commitMarkerMenuChoice(state, choice);
      }
    });
  });
  bindProgressStatusForm(state.rowId, state.columnId);
  const targetButton =
    markerMenuElement.querySelector<HTMLButtonElement>(".marker-menu-button.active") ??
    markerMenuElement.querySelector<HTMLButtonElement>("[role='menuitem']");
  targetButton?.focus({ preventScroll: true });
}

function positionActiveMarkerMenu(): void {
  if (markerMenu && !markerMenuElement.hidden) {
    positionMarkerMenu(markerMenu);
  }
}

function positionMarkerMenu(position: ClientPosition): void {
  const viewport = window.visualViewport;
  const viewportLeft = viewport?.offsetLeft ?? 0;
  const viewportTop = viewport?.offsetTop ?? 0;
  const viewportWidth = viewport?.width ?? window.innerWidth;
  const viewportHeight = viewport?.height ?? window.innerHeight;
  const bounds = markerMenuElement.getBoundingClientRect();
  const inset = 8;
  const maximumX = viewportLeft + viewportWidth - bounds.width - inset;
  const maximumY = viewportTop + viewportHeight - bounds.height - inset;
  const x = Math.max(viewportLeft + inset, Math.min(position.x, maximumX));
  const y = Math.max(viewportTop + inset, Math.min(position.y, maximumY));

  markerMenuElement.style.left = `${x}px`;
  markerMenuElement.style.top = `${y}px`;
}

function progressStatusForm(rowId: string, columnId: string): string {
  const current = latestProgressForCell(rowId, columnId)?.status as TaskProgressStatus | undefined;
  const choices: ReadonlyArray<{ status: TaskProgressStatus; label: string }> = [
    { status: "BLUE", label: "In progress" },
    { status: "GREEN", label: "On track" },
    { status: "YELLOW", label: "Needs attention" },
    { status: "RED", label: "Blocked" },
    { status: "RED_CROSS", label: "Cancelled" },
  ];
  return `
    <section class="marker-menu-section progress-menu-section">
      <div class="marker-menu-section-title">My work status <small>shown on this cell</small></div>
      <form class="progress-status-form" id="progress-status-form">
        <div class="progress-status-choices">
          ${choices
            .map(
              ({ status, label }, index) => `
                <label class="progress-status-choice progress-${status.toLowerCase().replace("_", "-")}">
                  <input type="radio" name="progressStatus" value="${status}" ${current === status || ((!current || current === "NONE") && index === 0) ? "checked" : ""}>
                  <span class="progress-status-swatch" aria-hidden="true"></span>
                  <span>${escapeHtml(label)}</span>
                </label>
              `,
            )
            .join("")}
        </div>
        <textarea name="progressComment" rows="2" placeholder="Short update or reason"></textarea>
        <div class="progress-status-actions">
          <button class="progress-clear-button" type="button" data-clear-progress ${current && current !== "NONE" ? "" : "disabled"}>Clear</button>
          <button class="progress-save-button" type="submit">Update cell</button>
        </div>
      </form>
    </section>
  `;
}

function bindProgressStatusForm(rowId: string, columnId: string): void {
  const form = markerMenuElement.querySelector<HTMLFormElement>("#progress-status-form");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const status = String(data.get("progressStatus") ?? "BLUE") as TaskProgressStatus;
    const comment = String(data.get("progressComment") ?? "").trim();
    if ((status === "YELLOW" || status === "RED" || status === "RED_CROSS") && !comment) {
      const textarea = form.elements.namedItem("progressComment") as HTMLTextAreaElement | null;
      textarea?.setCustomValidity("Add a short note explaining this status.");
      textarea?.reportValidity();
      textarea?.addEventListener("input", () => textarea.setCustomValidity(""), { once: true });
      return;
    }
    void commitTaskProgress(rowId, columnId, status, comment);
  });
  form?.querySelector<HTMLButtonElement>("[data-clear-progress]")?.addEventListener("click", () => {
    void commitTaskProgress(rowId, columnId, "NONE", "");
  });
}

function canUpdateProgressAt(rowId: string, columnId: string): boolean {
  const line = lineById(rowId);
  const marker = currentMarker(rowId, columnId);
  const activity = taskActivityByRowId.get(taskActivityKey(selectedProjectId, rowId));
  return Boolean(
    line?.type === "task" &&
      marker &&
      marker.kind !== "INFORMED" &&
      activity?.canUpdateProgress &&
      activity.currentUserColumnId === columnId,
  );
}

function latestProgressForCell(rowId: string, columnId: string): TaskActivityEntry | undefined {
  return taskActivityByRowId
    .get(taskActivityKey(selectedProjectId, rowId))
    ?.entries.filter((entry) => entry.type === "PROGRESS" && entry.actorColumnId === columnId)
    .sort((left, right) => dateTimeValue(right.date) - dateTimeValue(left.date))[0];
}

function showMatrixContextMenu(target: SvgMatrixContextTarget, position: ClientPosition): void {
  switch (target.type) {
    case "row":
      showActionMenu({ type: "row", rowId: target.rowId }, position);
      break;
    case "column":
      showActionMenu({ type: "column", columnId: target.columnId }, position);
      break;
    case "relationship":
      showActionMenu({ type: "relationship", relationshipId: target.relationshipId }, position);
      break;
  }
}

function showGanttContextMenu(target: GanttContextTarget, position: ClientPosition): void {
  switch (target.type) {
    case "row":
      showActionMenu({ type: "row", rowId: target.rowId }, position);
      break;
    case "relationship":
      showActionMenu({ type: "relationship", relationshipId: target.relationshipId }, position);
      break;
  }
}

function showActionMenu(selection: MatrixSelection, position: ClientPosition): void {
  if (selection.type === "cell" || selection.type === "marker") {
    showMarkerMenu(selection.rowId, selection.columnId, position);
    return;
  }
  actionMenu = { selection, x: position.x, y: position.y };
  markerMenu = undefined;
  rowEditor = undefined;
  interaction = { ...interaction, selection, pendingRelationshipSourceId: undefined, command: undefined };
  selectionPeekPosition = position;
  errorMessage = "";
  render();
}

function renderActionMenu(): void {
  if (!actionMenu || savingKey) {
    actionMenuElement.hidden = true;
    actionMenuElement.replaceChildren();
    return;
  }

  const state = actionMenu;
  const actions = contextActionsForSelection(state.selection, currentContextActionOptions(state.selection));
  if (!actions.length) {
    actionMenuElement.hidden = true;
    actionMenuElement.replaceChildren();
    return;
  }

  const position = clampedOverlayPosition(state, 238, Math.min(520, 74 + actions.length * 39));
  actionMenuElement.hidden = false;
  actionMenuElement.style.left = `${position.x}px`;
  actionMenuElement.style.top = `${position.y}px`;
  actionMenuElement.innerHTML = `
    <div class="action-menu-head">
      <span>${escapeHtml(actionMenuKicker(state.selection))}</span>
      <strong>${escapeHtml(selectionTitle(state.selection))}</strong>
    </div>
    <div class="action-menu-actions">
      ${actions.map((action) => actionMenuButton(action)).join("")}
    </div>
  `;
  actionMenuElement.querySelectorAll<HTMLButtonElement>("[data-context-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.contextAction as ContextAction | undefined;
      if (action) {
        void executeContextAction(state.selection, action, { x: state.x, y: state.y });
      }
    });
  });
}

function actionMenuButton(action: ContextAction): string {
  const danger = action === "delete-row" || action === "delete-relationship";
  return `
    <button class="action-menu-button ${danger ? "danger" : ""}" type="button" role="menuitem" data-context-action="${action}">
      <span>${escapeHtml(contextActionLabel(action))}</span>
    </button>
  `;
}

function contextActionLabel(action: ContextAction): string {
  switch (action) {
    case "change-marker":
      return "Change marker";
    case "edit-row":
      return "Details & editing";
    case "plan-row":
      return "Planning & constraints";
    case "validate-row":
      return "Validation & activity";
    case "review-time":
      return "Review submitted time";
    case "view-workload":
      return "View resource workload";
    case "add-wbs":
      return "Add WBS";
    case "add-task":
      return "Add task";
    case "add-milestone":
      return "Add decision gate";
    case "link-from-here":
      return "Link from here";
    case "edit-inputs":
      return "Inputs & documents";
    case "edit-time":
      return "My time";
    case "schedule-project":
      return "Schedule project";
    case "move-row-up":
      return "Move up";
    case "move-row-down":
      return "Move down";
    case "indent-row":
      return "Indent under previous WBS";
    case "outdent-row":
      return "Outdent one level";
    case "copy-row":
      return "Copy row and children";
    case "paste-row":
      return copiedRow ? `Paste ${copiedRow.title}` : "Paste row";
    case "convert-task-to-wbs":
      return "Convert task to WBS";
    case "delete-row":
      return "Delete row";
    case "delete-relationship":
      return "Delete arrow";
  }
}

async function executeContextAction(
  selection: MatrixSelection,
  action: ContextAction,
  position: ClientPosition,
): Promise<void> {
  actionMenu = undefined;
  if (action === "change-marker" && (selection.type === "cell" || selection.type === "marker")) {
    showMarkerMenu(selection.rowId, selection.columnId, position);
    return;
  }
  if (action === "edit-row" && selection.type === "row") {
    rowEditor = { rowId: selection.rowId, x: position.x, y: position.y, section: "details" };
    render();
    return;
  }
  if (action === "link-from-here" && selection.type === "row") {
    startLinkFromHere(selection.rowId, position);
    return;
  }
  if (action === "edit-inputs" && selection.type === "row") {
    rowEditor = { rowId: selection.rowId, x: position.x, y: position.y, section: "inputs" };
    render();
    void loadTaskArtifacts(selection.rowId, true);
    return;
  }
  if (action === "edit-time" && selection.type === "row") {
    rowEditor = { rowId: selection.rowId, x: position.x, y: position.y, section: "time" };
    render();
    void loadTaskTimesheet(selection.rowId, true);
    return;
  }
  if (action === "schedule-project" && selection.type === "row") {
    void launchScheduler();
    return;
  }
  if (
    selection.type === "row" &&
    (action === "add-wbs" || action === "add-task" || action === "add-milestone")
  ) {
    await createChildLine(
      selection.rowId,
      action === "add-wbs" ? "wbs" : action === "add-milestone" ? "milestone" : "task",
      position,
    );
    return;
  }
  if (action === "plan-row" && selection.type === "row" && lineById(selection.rowId)?.type === "task") {
    rowEditor = { rowId: selection.rowId, x: position.x, y: position.y, section: "planning" };
    render();
    return;
  }
  if (action === "validate-row" && selection.type === "row" && lineById(selection.rowId)?.type === "task") {
    rowEditor = { rowId: selection.rowId, x: position.x, y: position.y, section: "validation" };
    render();
    void loadTaskActivity(selection.rowId, true);
    return;
  }
  if (action === "review-time" && selection.type === "row" && selection.rowId === currentView.project.id) {
    rowEditor = { rowId: selection.rowId, x: position.x, y: position.y, section: "time-review" };
    render();
    void loadProjectTimesheetReview();
    return;
  }
  if (action === "view-workload" && selection.type === "column") {
    workloadColumnId = selection.columnId;
    planningViewMode = "workload";
    planningPanelOpen = true;
    schedulerNotice = "";
    applyPlanningPanelLayout();
    render();
    return;
  }
  if (selection.type === "row") {
    const structure = rowStructureOperations(currentView, selection.rowId);
    const moveRequest =
      action === "move-row-up"
        ? structure.moveUp
        : action === "move-row-down"
          ? structure.moveDown
          : action === "indent-row"
            ? structure.indent
            : action === "outdent-row"
              ? structure.outdent
              : undefined;
    if (moveRequest) {
      await save(
        `line-position:${selection.rowId}`,
        () => adapter.moveLine(writeProjectId(selection.rowId), selection.rowId, moveRequest),
        { selection },
      );
      return;
    }
    if (action === "copy-row") {
      copiedRow = {
        projectId: selectedProjectId,
        rowId: selection.rowId,
        title: selectedRowTitle(selection.rowId),
      };
      infoMessage = `Copied ${copiedRow.title}`;
      render();
      return;
    }
    if (action === "paste-row" && copiedRow && canContainRows(currentView, selection.rowId)) {
      const target = pasteTargetRequest(currentView, selection.rowId);
      await save(
        `line-copy:${copiedRow.rowId}`,
        () => adapter.copyLine(writeProjectId(copiedRow!.rowId), copiedRow!.rowId, target),
        { selection },
      );
      return;
    }
    if (action === "convert-task-to-wbs") {
      const line = lineById(selection.rowId);
      if (line && confirm(`Convert ${line.shortName || line.name} to a WBS and keep the task beneath it?`)) {
        await save(
          `line-convert:${selection.rowId}`,
          () => adapter.convertTaskToWbs(writeProjectId(selection.rowId), selection.rowId),
          { selection: { type: "none" } },
        );
      } else {
        render();
      }
      return;
    }
  }
  if (action === "delete-row" && selection.type === "row") {
    await deleteRow(selection.rowId);
    return;
  }
  if (action === "delete-relationship" && selection.type === "relationship") {
    await deleteRelationship(selection.relationshipId);
  }
}

function currentContextActionOptions(selection: MatrixSelection) {
  const selectedRowId = selection.type === "row" ? selection.rowId : undefined;
  const selectedLine = selectedRowId ? lineById(selectedRowId) : undefined;
  const selectedCapabilities = selectedRowId ? lineCapabilities(currentView, selectedRowId) : undefined;
  const selectedColumnId = selection.type === "column" ? selection.columnId : undefined;
  const selectedColumn = selectedColumnId
    ? currentView.columns.find((column) => column.id === selectedColumnId)
    : undefined;
  const copiedLine = copiedRow?.projectId === selectedProjectId ? lineById(copiedRow.rowId) : undefined;
  const structure = selectedRowId ? rowStructureOperations(currentView, selectedRowId) : {};
  return {
    isProjectRow: selectedRowId === currentView.project.id,
    canEdit: Boolean(selectedCapabilities?.editFields.length),
    canPlan: Boolean(
      selectedLine?.type === "task" &&
        selectedCapabilities &&
        hasPlanningAccess(selectedCapabilities.editFields),
    ),
    canValidate: selectedLine?.type === "task",
    canReviewTime: Boolean(
      selectedRowId === currentView.project.id && currentView.capabilities?.approveTimesheets,
    ),
    canCreateWbs: Boolean(selectedRowId && canContainRows(currentView, selectedRowId) && canCreateLine(currentView, selectedRowId, "wbs")),
    canCreateTask: Boolean(selectedRowId && canContainRows(currentView, selectedRowId) && canCreateLine(currentView, selectedRowId, "task")),
    canCreateMilestone: Boolean(
      selectedRowId && canContainRows(currentView, selectedRowId) && canCreateLine(currentView, selectedRowId, "milestone"),
    ),
    canLink: Boolean(
      selectedLine?.type === "task" &&
        canManageRelationship(currentView, { predecessorId: selectedLine.id, successorId: selectedLine.id }),
    ),
    canEditInputs: selectedLine?.type === "task",
    canLogTime: Boolean(selectedLine && canAccessTaskTimesheet(selectedLine)),
    canSchedule: Boolean(selectedRowId === currentView.project.id && canScheduleProject(currentView)),
    canViewWorkload: selectedColumn?.type === "resource",
    canDelete: selectedCapabilities?.delete,
    canDeleteRelationship:
      selection.type === "relationship" ? canEditRelationshipSelection(selection.relationshipId) : undefined,
    canMoveUp: Boolean(selectedCapabilities?.move && structure.moveUp),
    canMoveDown: Boolean(selectedCapabilities?.move && structure.moveDown),
    canIndent: Boolean(selectedCapabilities?.move && structure.indent),
    canOutdent: Boolean(selectedCapabilities?.move && structure.outdent),
    canCopy: Boolean(selectedLine && selectedCapabilities?.copy),
    canPaste: Boolean(
      selectedRowId &&
        copiedLine &&
        canContainRows(currentView, selectedRowId) &&
        canCreateLine(currentView, selectedRowId, copiedLine.type === "wbs" ? "wbs" : copiedLine.milestone ? "milestone" : "task"),
    ),
    canConvertTaskToWbs: Boolean(selectedLine?.type === "task" && !selectedLine.milestone && selectedCapabilities?.convertToWbs),
  };
}

function renderSelectionPeek(matrix: CommunigramMatrixProjection, workflow: MatrixWorkflowPresentation): void {
  void matrix;
  if (isLinkingFromHere()) {
    clearSelectionPeekTimers();
    selectionPeekDismissed = false;
    selectionPeekFading = false;
    const sourceId = interaction.pendingRelationshipSourceId ?? "";
    const rawPosition = selectionPeekPosition ?? defaultPeekPosition();
    const position = clampedOverlayPosition({ x: rawPosition.x + 18, y: rawPosition.y + 18 }, 300, 188);
    paintSelectionPeek(
      peekMarkup(
        "Linking",
        selectedRowTitle(sourceId),
        "Click the successor row to draw the arrow.",
      ),
      position,
      true,
    );
    selectionPeekElement.querySelector(".selection-peek-actions")?.remove();
    selectionPeekElement.insertAdjacentHTML(
      "beforeend",
      `<div class="selection-peek-actions"><button class="selection-peek-action" type="button" data-peek-action="cancel-link">Cancel</button></div>`,
    );
    bindSelectionPeekActions(interaction.selection, position);
    return;
  }
  if (selectionPeekFading) {
    return;
  }
  if (
    !shouldShowSelectionPeek(
      interaction.selection,
      {
        actionMenuOpen: Boolean(actionMenu),
        markerMenuOpen: Boolean(markerMenu),
        rowEditorOpen: Boolean(rowEditor),
        saving: Boolean(savingKey),
      },
      selectionPeekDismissed,
    )
  ) {
    hideSelectionPeek();
    return;
  }

  const options = currentContextActionOptions(interaction.selection);
  const peekActions = peekActionsForSelection(interaction.selection, options);
  const showMore = peekHasMoreActions(interaction.selection, options);
  const rawPosition = selectionPeekPosition ?? defaultPeekPosition();
  const position = clampedOverlayPosition({ x: rawPosition.x + 18, y: rawPosition.y + 18 }, 300, 188);
  paintSelectionPeek(selectionPeekHtml(interaction.selection, workflow, peekActions, showMore), position, false);
  bindSelectionPeekActions(interaction.selection, position);
  if (selectionPeekHideTimer === undefined && selectionPeekFadeTimer === undefined) {
    scheduleSelectionPeekHide();
  }
}

function selectionPeekHtml(
  selection: MatrixSelection,
  workflow: MatrixWorkflowPresentation,
  peekActions: readonly ContextAction[],
  showMore: boolean,
): string {
  switch (selection.type) {
    case "row": {
      const line = lineById(selection.rowId);
      const type = selection.rowId === currentView.project.id ? "Project" : line?.milestone ? "Decision gate" : line?.type === "wbs" ? "WBS / subproject" : "Task";
      const detail = line ? rowScheduleSummary(line) : currentView.project.status;
      return peekMarkup(type, selectedRowTitle(selection.rowId), detail || "Double-click the row to edit", peekActions, showMore);
    }
    case "column": {
      const column = currentView.columns.find((candidate) => candidate.id === selection.columnId);
      return peekMarkup(
        column?.type === "role" ? "Role" : "Resource",
        columnTitle(selection.columnId),
        column?.parentId ? `Parent: ${columnTitle(column.parentId)}` : "Top-level owner column",
        peekActions,
        showMore,
      );
    }
    case "cell": {
      const marker = currentMarker(selection.rowId, selection.columnId);
      const status = workflow.cells.find(
        (candidate) => candidate.rowId === selection.rowId && candidate.columnId === selection.columnId,
      );
      return peekMarkup(
        status?.summary ?? "Cell",
        `${selectedRowTitle(selection.rowId)} / ${columnTitle(selection.columnId)}`,
        status?.detail ?? (marker ? `Marker: ${marker.kind}` : "Add who owns or participates here"),
        peekActions,
        showMore,
      );
    }
    case "marker": {
      const marker = currentMarker(selection.rowId, selection.columnId);
      const status = workflow.cells.find(
        (candidate) => candidate.rowId === selection.rowId && candidate.columnId === selection.columnId,
      );
      return peekMarkup(
        status?.summary ?? marker?.kind ?? "Marker",
        `${selectedRowTitle(selection.rowId)} / ${columnTitle(selection.columnId)}`,
        status?.detail ?? "Change or remove this participation",
        peekActions,
        showMore,
      );
    }
    case "relationship": {
      const crossLink = crossLinkById(selection.relationshipId);
      if (crossLink) {
        return peekMarkup("Cross-project arrow", crossLinkTitle(crossLink), "Remove this cross-project link", peekActions, showMore);
      }
      const title = relationshipTitleForSelectionId(selection.relationshipId);
      return peekMarkup("Arrow", title, "Remove this dependency", peekActions, showMore);
    }
    case "none":
      return "";
  }
}

function peekMarkup(
  kicker: string,
  title: string,
  detail: string,
  peekActions: readonly ContextAction[] = [],
  showMore = false,
): string {
  const buttons = [
    ...peekActions.map((action) => {
      const danger = action === "delete-row" || action === "delete-relationship";
      return `<button class="selection-peek-action ${danger ? "danger" : ""}" type="button" data-peek-action="${action}">${escapeHtml(peekActionLabel(action))}</button>`;
    }),
    showMore
      ? `<button class="selection-peek-action" type="button" data-peek-action="more-actions">More</button>`
      : "",
  ].filter(Boolean);
  return `
    <div class="selection-peek-kicker">${escapeHtml(kicker)}</div>
    <strong>${escapeHtml(title)}</strong>
    <span>${escapeHtml(detail)}</span>
    ${buttons.length ? `<div class="selection-peek-actions">${buttons.join("")}</div>` : ""}
  `;
}

function peekActionLabel(action: ContextAction): string {
  switch (action) {
    case "edit-row":
      return "Edit";
    case "plan-row":
      return "Plan";
    case "change-marker":
      return "Change marker";
    case "delete-relationship":
      return "Delete arrow";
    case "view-workload":
      return "Workload";
    case "add-wbs":
      return "Add WBS";
    case "add-task":
      return "Add task";
    case "add-milestone":
      return "Add gate";
    case "link-from-here":
      return "Link from here";
    default:
      return contextActionLabel(action);
  }
}

function clearSelectionPeekTimers(): void {
  if (selectionPeekHideTimer !== undefined) {
    window.clearTimeout(selectionPeekHideTimer);
    selectionPeekHideTimer = undefined;
  }
  if (selectionPeekFadeTimer !== undefined) {
    window.clearTimeout(selectionPeekFadeTimer);
    selectionPeekFadeTimer = undefined;
  }
}

function hideSelectionPeek(): void {
  selectionPeekFading = false;
  selectionPeekElement.hidden = true;
  selectionPeekElement.classList.remove("is-fading", "is-interactive");
  selectionPeekElement.replaceChildren();
}

function dismissSelectionPeek(): void {
  clearSelectionPeekTimers();
  selectionPeekDismissed = true;
  hideSelectionPeek();
}

function revealSelectionPeek(): void {
  clearSelectionPeekTimers();
  selectionPeekDismissed = false;
  selectionPeekFading = false;
  selectionPeekElement.classList.remove("is-fading");
  scheduleSelectionPeekHide();
}

function scheduleSelectionPeekHide(): void {
  if (selectionPeekHideTimer !== undefined) {
    window.clearTimeout(selectionPeekHideTimer);
  }
  selectionPeekHideTimer = window.setTimeout(() => {
    selectionPeekHideTimer = undefined;
    if (isLinkingFromHere()) {
      return;
    }
    startSelectionPeekFade();
  }, SELECTION_PEEK_VISIBLE_MS);
}

function startSelectionPeekFade(): void {
  selectionPeekFading = true;
  selectionPeekDismissed = true;
  selectionPeekElement.classList.remove("is-interactive");
  selectionPeekElement.classList.add("is-fading");
  selectionPeekFadeTimer = window.setTimeout(() => {
    selectionPeekFadeTimer = undefined;
    selectionPeekFading = false;
    hideSelectionPeek();
  }, SELECTION_PEEK_FADE_MS);
}

function paintSelectionPeek(html: string, position: ClientPosition, interactive: boolean): void {
  selectionPeekElement.style.transition = "none";
  selectionPeekElement.hidden = false;
  selectionPeekElement.style.left = `${position.x}px`;
  selectionPeekElement.style.top = `${position.y}px`;
  selectionPeekElement.innerHTML = html;
  selectionPeekElement.classList.toggle("is-interactive", interactive);
  selectionPeekElement.classList.remove("is-fading");
  void selectionPeekElement.offsetWidth;
  selectionPeekElement.style.transition = "";
}

function bindSelectionPeekActions(selection: MatrixSelection, position: ClientPosition): void {
  selectionPeekElement.querySelectorAll<HTMLButtonElement>("[data-peek-action]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const action = button.dataset.peekAction;
      if (action === "cancel-link") {
        cancelLinkFromHere();
        return;
      }
      if (action === "more-actions") {
        showActionMenu(selection, position);
        return;
      }
      if (action) {
        void executeContextAction(selection, action as ContextAction, position);
      }
    });
  });
}

function openRowDetailsEditor(rowId: string, position: ClientPosition): void {
  if (!editorLineById(rowId) || !lineCapabilities(currentView, rowId).editFields.length) {
    handleHit({ type: "row", rowId }, position);
    return;
  }
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = { rowId, x: position.x, y: position.y, section: "details" };
  interaction = {
    ...interaction,
    selection: { type: "row", rowId },
    pendingRelationshipSourceId: undefined,
    command: undefined,
  };
  selectionPeekPosition = position;
  errorMessage = "";
  render();
}

function renderFloatingEditor(): void {
  if (!rowEditor) {
    floatingEditorElement.hidden = true;
    floatingEditorElement.replaceChildren();
    return;
  }
  const line = editorLineById(rowEditor.rowId);
  if (!line) {
    floatingEditorElement.hidden = true;
    floatingEditorElement.replaceChildren();
    return;
  }

  const section = rowEditor.section;
  const editorWidth = section === "time-review" ? 500 : 420;
  const position = clampedOverlayPosition(rowEditor, editorWidth, Math.min(680, window.innerHeight - 16));
  floatingEditorElement.hidden = false;
  floatingEditorElement.dataset.editorSection = section;
  floatingEditorElement.style.left = `${position.x}px`;
  floatingEditorElement.style.top = `${position.y}px`;
  floatingEditorElement.innerHTML = `
    <header class="floating-editor-header">
      <div>
        <span>${escapeHtml(line.milestone ? "Decision gate" : line.type === "project" ? "Project" : line.type === "wbs" ? "WBS / subproject" : "Task")}</span>
        <strong>${escapeHtml(selectedRowTitle(line.id))}</strong>
      </div>
      <button class="icon-button" id="close-floating-editor" type="button" aria-label="Close editor">x</button>
    </header>
    ${rowEditorTabs(line, section)}
    <div class="floating-editor-section" role="tabpanel">
      ${section === "details" ? rowEditForm(line) : ""}
      ${section === "planning" ? taskPlanningPanel(line) : ""}
      ${section === "validation" ? taskValidationPanel(line) : ""}
      ${section === "inputs" ? taskArtifactsPanel(line) : ""}
      ${section === "resources" ? rowAssignmentPanel(line) : ""}
      ${section === "time" ? taskTimesheetPanel(line) : ""}
      ${section === "time-review" ? projectTimesheetReviewPanel(line) : ""}
      ${section === "details" && lineCapabilities(currentView, line.id).delete ? `<button class="danger-button floating-delete" id="floating-delete-row" type="button" ${savingKey === `line:${line.id}` ? "disabled" : ""}>Delete row</button>` : ""}
    </div>
  `;
  positionFloatingEditor(rowEditor);
  floatingEditorElement.querySelector<HTMLButtonElement>("#close-floating-editor")?.addEventListener("click", () => {
    rowEditor = undefined;
    render();
  });
  floatingEditorElement.querySelector<HTMLButtonElement>("#floating-delete-row")?.addEventListener("click", () => {
    void deleteRow(line.id);
  });
  floatingEditorElement.querySelectorAll<HTMLButtonElement>("[data-editor-section]").forEach((button) => {
    button.addEventListener("click", () => {
      const nextSection = button.dataset.editorSection as RowEditorSection | undefined;
      if (!rowEditor || !nextSection) {
        return;
      }
      rowEditor = { ...rowEditor, section: nextSection };
      render();
      if (nextSection === "validation") {
        void loadTaskActivity(line.id);
      }
      if (nextSection === "inputs") {
        void loadTaskArtifacts(line.id);
      }
      if (nextSection === "time") {
        void loadTaskTimesheet(line.id);
      }
      if (nextSection === "time-review") {
        void loadProjectTimesheetReview();
      }
    });
  });
  floatingEditorElement.querySelectorAll<HTMLDetailsElement>("details").forEach((details) => {
    details.addEventListener("toggle", () => requestAnimationFrame(positionActiveFloatingEditor));
  });
  bindLineForm(floatingEditorElement, line);
  bindProjectLifecycle(floatingEditorElement, line);
  bindProjectAccess(floatingEditorElement, line);
  bindProjectCalendar(floatingEditorElement, line);
  bindProjectDefaultDurationType(floatingEditorElement, line);
  bindProjectAutomaticWorkStatusReset(floatingEditorElement, line);
  bindProjectScheduleBoundaries(floatingEditorElement, line);
  bindTaskClassification(floatingEditorElement, line);
  bindTaskPlanningPanel(floatingEditorElement, line);
  bindTaskValidationPanel(floatingEditorElement, line);
  bindTaskArtifactsPanel(floatingEditorElement, line);
  bindRowAssignmentPanel(floatingEditorElement, line);
  bindAssignmentEffortForms(floatingEditorElement, line);
  bindTaskTimesheetPanel(floatingEditorElement, line);
  bindProjectTimesheetReviewPanel(floatingEditorElement);
}

function bindProjectLifecycle(container: ParentNode, line: CommunigramProjectViewLine): void {
  const select = container.querySelector<HTMLSelectElement>("#project-lifecycle-status");
  if (!select) {
    return;
  }
  const current = normalizedProjectStatus(line.status);
  select.addEventListener("change", () => {
    const next = normalizedProjectStatus(select.value);
    if (next === current) {
      return;
    }
    const scope = line.type === "project" ? "project" : "wbs";
    if (!confirm(projectStatusConfirmation(next, scope))) {
      select.value = current;
      return;
    }
    void commitProjectStatus(line.id, next);
  });
}

async function commitProjectStatus(lineId: string, projectStatus: CommunigramProjectStatus): Promise<void> {
  savingKey = `project-status:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateProjectStatus(writeProjectId(lineId), lineId, projectStatus));
    invalidateProjectActivities(selectedProjectId);
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = `Lifecycle status changed to ${projectStatusOptions.find((option) => option.value === projectStatus)?.label ?? projectStatus}.`;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function bindProjectAccess(container: ParentNode, line: CommunigramProjectViewLine): void {
  const select = container.querySelector<HTMLSelectElement>("#project-access-group");
  if (!select) {
    return;
  }
  const current = projectAccessGroupId(currentView, line);
  select.addEventListener("change", () => {
    const next = select.value;
    if (!next || next === current) {
      return;
    }
    const group = (currentView.accessGroups ?? []).find((candidate) => candidate.id === next);
    if (!group || !confirm(projectAccessConfirmation(group.name, line.type === "project" ? "project" : "wbs"))) {
      select.value = current;
      return;
    }
    void commitProjectAccess(line.id, next, group.name);
  });
}

async function commitProjectAccess(lineId: string, accessGroupId: string, groupName: string): Promise<void> {
  savingKey = `project-access:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateProjectAccessGroup(writeProjectId(lineId), lineId, accessGroupId));
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = `Access group changed to ${groupName}.`;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function bindProjectCalendar(container: ParentNode, line: CommunigramProjectViewLine): void {
  const select = container.querySelector<HTMLSelectElement>("#project-default-calendar");
  if (!select) {
    return;
  }
  const current = currentView.project.defaultCalendarId ?? "";
  select.addEventListener("change", () => {
    const next = select.value;
    if (!next || next === current) {
      return;
    }
    const calendar = (currentView.calendars ?? []).find((candidate) => candidate.id === next);
    if (
      !calendar ||
      !confirm(
        `Use "${calendar.name || `Calendar ${calendar.id}`}" as the project default?\n\nNew activities will inherit this calendar. Existing task-specific calendars will not be changed.`,
      )
    ) {
      select.value = current;
      return;
    }
    void commitProjectCalendar(line.id, next, calendar.name || `Calendar ${calendar.id}`);
  });
}

async function commitProjectCalendar(lineId: string, calendarId: string, calendarName: string): Promise<void> {
  savingKey = `project-calendar:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateProjectCalendar(writeProjectId(), calendarId));
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = `Project default calendar changed to ${calendarName}.`;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function bindProjectDefaultDurationType(container: ParentNode, line: CommunigramProjectViewLine): void {
  const select = container.querySelector<HTMLSelectElement>("#project-default-duration-type");
  if (!select) {
    return;
  }
  const current = currentView.project.defaultDurationType ?? "FD_FDAUPT";
  select.addEventListener("change", () => {
    const next = durationTypeOptions.find((option) => option.value === select.value);
    if (!next || next.value === current) {
      return;
    }
    if (
      !confirm(
        `Use "${next.label}" for newly created activities?\n\nExisting tasks keep their current duration behavior.`,
      )
    ) {
      select.value = current;
      return;
    }
    void commitProjectDefaultDurationType(line.id, next.value, next.label);
  });
}

async function commitProjectDefaultDurationType(
  lineId: string,
  durationType: CommunigramProjectView["project"]["defaultDurationType"],
  label: string,
): Promise<void> {
  if (!durationType) {
    return;
  }
  savingKey = `project-duration-type:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateProjectDefaultDurationType(writeProjectId(), durationType));
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = `New activities will use ${label}.`;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function bindProjectAutomaticWorkStatusReset(container: ParentNode, line: CommunigramProjectViewLine): void {
  const toggle = container.querySelector<HTMLInputElement>("#project-automatic-status-reset");
  if (!toggle) {
    return;
  }
  const current = Boolean(currentView.project.automaticWorkStatusReset);
  toggle.addEventListener("change", () => {
    if (toggle.checked === current) {
      return;
    }
    void commitProjectAutomaticWorkStatusReset(line.id, toggle.checked);
  });
}

async function commitProjectAutomaticWorkStatusReset(lineId: string, enabled: boolean): Promise<void> {
  savingKey = `project-status-reset:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateProjectAutomaticWorkStatusReset(writeProjectId(), enabled));
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = enabled
      ? "This project is included in scheduled work-status resets."
      : "This project is excluded from scheduled work-status resets.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function bindProjectScheduleBoundaries(container: ParentNode, line: CommunigramProjectViewLine): void {
  const form = container.querySelector<HTMLFormElement>("#project-schedule-boundaries");
  if (!form) {
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const dataDate = String(data.get("dataDate") ?? "");
    const mustFinishDate = String(data.get("mustFinishDate") ?? "");
    if (!dataDate) {
      errorMessage = "Choose a data date before saving the project schedule.";
      render();
      return;
    }
    if (mustFinishDate && mustFinishDate < dataDate) {
      errorMessage = "Required finish cannot be earlier than the data date.";
      render();
      return;
    }
    if (
      dataDate === dateInputValue(currentView.project.dataDate) &&
      mustFinishDate === dateInputValue(currentView.project.mustFinishDate)
    ) {
      infoMessage = "The project schedule dates are already up to date.";
      render();
      return;
    }
    void commitProjectScheduleBoundaries(line.id, dataDate, mustFinishDate);
  });
}

async function commitProjectScheduleBoundaries(
  lineId: string,
  dataDate: string,
  mustFinishDate: string,
): Promise<void> {
  savingKey = `project-boundaries:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateProjectScheduleBoundaries(writeProjectId(), { dataDate, mustFinishDate }));
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = mustFinishDate
      ? `Project scheduling window saved through ${mustFinishDate}.`
      : "Project data date saved; no required finish is set.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function bindTaskClassification(container: ParentNode, line: CommunigramProjectViewLine): void {
  const select = container.querySelector<HTMLSelectElement>("#task-classification");
  if (!select) {
    return;
  }
  const current = normalizedTaskType(line);
  select.addEventListener("change", () => {
    const next = select.value === "FINISH_MILESTONE" ? "FINISH_MILESTONE" : "STANDARD";
    if (next === current) {
      return;
    }
    if (!confirm(taskTypeConfirmation(next))) {
      select.value = current;
      return;
    }
    void commitTaskType(line.id, next);
  });
}

async function commitTaskType(lineId: string, taskType: "STANDARD" | "FINISH_MILESTONE"): Promise<void> {
  savingKey = `task-type:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateTaskType(writeProjectId(lineId), lineId, taskType));
    invalidateProjectActivities(selectedProjectId);
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = taskType === "FINISH_MILESTONE" ? "Task converted to a decision gate." : "Decision gate converted to a task.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function positionActiveFloatingEditor(): void {
  if (rowEditor && !floatingEditorElement.hidden) {
    positionFloatingEditor(rowEditor);
  }
}

function positionFloatingEditor(position: ClientPosition): void {
  const viewport = window.visualViewport;
  const viewportLeft = viewport?.offsetLeft ?? 0;
  const viewportTop = viewport?.offsetTop ?? 0;
  const viewportWidth = viewport?.width ?? window.innerWidth;
  const viewportHeight = viewport?.height ?? window.innerHeight;
  const bounds = floatingEditorElement.getBoundingClientRect();
  const inset = 8;
  const maximumX = viewportLeft + viewportWidth - bounds.width - inset;
  const maximumY = viewportTop + viewportHeight - bounds.height - inset;
  const x = Math.max(viewportLeft + inset, Math.min(position.x + 10, maximumX));
  const y = Math.max(viewportTop + inset, Math.min(position.y + 10, maximumY));

  floatingEditorElement.style.left = `${x}px`;
  floatingEditorElement.style.top = `${y}px`;
}

function rowEditorTabs(line: CommunigramProjectViewLine, section: RowEditorSection): string {
  const tabs: Array<{ id: RowEditorSection; label: string }> = [
    { id: "details", label: "Details" },
    ...(line.type === "task" ? ([{ id: "planning", label: "Planning" }] as const) : []),
    ...(line.type === "task" ? ([{ id: "validation", label: "Validation" }] as const) : []),
    ...(line.type === "task" ? ([{ id: "inputs", label: "Inputs" }] as const) : []),
    { id: "resources", label: "Resources" },
    ...(canAccessTaskTimesheet(line) ? ([{ id: "time", label: "My time" }] as const) : []),
    ...(line.type === "project" && currentView.capabilities?.approveTimesheets
      ? ([{ id: "time-review", label: "Time review" }] as const)
      : []),
  ];
  return `
    <div class="floating-editor-tabs" role="tablist" aria-label="Row editor sections">
      ${tabs
        .map(
          (tab) => `
            <button type="button" role="tab" data-editor-section="${tab.id}"
              aria-selected="${tab.id === section}" class="${tab.id === section ? "selected" : ""}">
              ${escapeHtml(tab.label)}
            </button>
          `,
        )
        .join("")}
    </div>
  `;
}

function taskPlanningPanel(line: CommunigramProjectViewLine): string {
  if (line.type !== "task") {
    return "";
  }
  const capabilities = lineCapabilities(currentView, line.id);
  const editable = (field: Parameters<typeof canEditLineField>[2]) => capabilities.editFields.includes(field);
  const constraintType = normalizedConstraintType(line.constraintType);
  const constraintNeedsDate = constraintRequiresDate(constraintType);
  const saving = savingKey === `planning:${line.id}`;
  const canEditPlanning = hasPlanningAccess(capabilities.editFields);
  const calendars = currentView.calendars ?? [];
  const selectedCalendarId =
    line.calendarId ??
    currentView.project.defaultCalendarId ??
    calendars.find((calendar) => calendar.isDefault)?.id ??
    calendars[0]?.id ??
    "";
  const initiatorResources = (currentView.availableColumns ?? currentView.columns).filter(
    (column) => column.type === "resource",
  );
  return `
    <section class="task-planning-panel">
      ${taskExecutionPanel(line)}
      <div class="planning-editor-heading">
        <div><span>Task plan</span><h3>Dates &amp; constraints</h3></div>
        <strong class="planning-criticality ${line.critical ? "critical" : "flexible"}">${line.critical ? "Critical" : "Has float"}</strong>
      </div>
      <form class="task-planning-form" id="task-planning-form">
        ${
          line.milestone
            ? ""
            : `<label><span>Duration</span><div class="planning-number-field"><input name="duration" type="number" min="0" step="0.25" value="${line.duration}" ${editable("duration") ? "" : "disabled"} ${saving ? "disabled" : ""}><small>work days</small></div></label>`
        }
        <div class="planning-date-pair">
          <label><span>Planned start</span><input name="plannedStartDate" type="date" value="${dateInputValue(line.plannedStartDate)}" ${editable("plannedStartDate") ? "" : "disabled"} ${saving ? "disabled" : ""}></label>
          <label><span>Planned finish</span><input name="plannedFinishDate" type="date" value="${dateInputValue(line.plannedFinishDate)}" ${editable("plannedFinishDate") ? "" : "disabled"} ${saving ? "disabled" : ""}></label>
        </div>
        <div class="planning-constraint-fields">
          <label><span>Scheduling constraint</span><select name="constraintType" ${editable("constraintType") ? "" : "disabled"} ${saving ? "disabled" : ""}>
            ${constraintOptions.map((option) => `<option value="${option.value}" ${option.value === constraintType ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}
          </select></label>
          <label><span>Constraint date</span><input name="constraintDate" type="date" value="${dateInputValue(line.constraintDate)}" data-constraint-date ${editable("constraintDate") && constraintNeedsDate ? "" : "disabled"} ${saving ? "disabled" : ""}></label>
        </div>
        <fieldset class="planning-context-fields">
          <legend>Task setup</legend>
          <label><span>Working calendar</span><select name="calendarId" data-planning-context="calendar" ${editable("calendarId") && calendars.length ? "" : "disabled"} ${saving ? "disabled" : ""}>
            ${
              calendars.length
                ? calendars
                    .map(
                      (calendar) =>
                        `<option value="${escapeHtml(calendar.id)}" ${calendar.id === selectedCalendarId ? "selected" : ""}>${escapeHtml(calendar.name || `Calendar ${calendar.id}`)}${calendar.id === currentView.project.defaultCalendarId ? " (project default)" : calendar.isDefault ? " (default)" : ""}</option>`,
                    )
                    .join("")
                : `<option value="">No calendar available</option>`
            }
          </select></label>
          <label><span>Initiator</span><select name="initiatorColumnId" data-planning-context="initiator" ${editable("initiatorColumnId") && initiatorResources.length ? "" : "disabled"} ${saving ? "disabled" : ""}>
            <option value="" disabled ${line.initiatorColumnId ? "" : "selected"}>Choose initiator</option>
            ${initiatorResources
              .map(
                (resource) =>
                  `<option value="${escapeHtml(resource.id)}" ${resource.id === line.initiatorColumnId ? "selected" : ""}>${escapeHtml(resource.label)}</option>`,
              )
              .join("")}
          </select></label>
          <label class="planning-equation-field"><span>Work equation</span><select name="durationType" data-planning-context="equation" title="Controls what remains fixed when resource assignments change" ${editable("durationType") && !line.milestone ? "" : "disabled"} ${saving ? "disabled" : ""}>
            ${durationTypeOptions
              .map(
                (option) =>
                  `<option value="${option.value}" title="${escapeHtml(option.description)}" ${option.value === normalizedDurationType(line.durationType) ? "selected" : ""}>${escapeHtml(option.label)}</option>`,
              )
              .join("")}
          </select></label>
        </fieldset>
        <fieldset class="planning-posture-fields">
          <legend>Planning posture</legend>
          <label><span>Risk</span><select name="riskLevel" data-planning-level="risk" ${editable("riskLevel") ? "" : "disabled"} ${saving ? "disabled" : ""}>
            ${riskOptions.map((option) => `<option value="${option.value}" ${option.value === normalizedRiskLevel(line.riskLevel) ? "selected" : ""}>${option.label}</option>`).join("")}
          </select></label>
          <label><span>Necessity</span><select name="necessityLevel" data-planning-level="necessity" ${editable("necessityLevel") ? "" : "disabled"} ${saving ? "disabled" : ""}>
            ${necessityOptions.map((option) => `<option value="${option.value}" ${option.value === normalizedNecessityLevel(line.necessityLevel) ? "selected" : ""}>${option.label}</option>`).join("")}
          </select></label>
          <label><span>Leveling priority</span><select name="levelingPriority" data-planning-level="priority" ${editable("levelingPriority") ? "" : "disabled"} ${saving ? "disabled" : ""}>
            ${levelingPriorityOptions.map((option) => `<option value="${option.value}" ${option.value === normalizedLevelingPriority(line.levelingPriority) ? "selected" : ""}>${option.label}</option>`).join("")}
          </select></label>
        </fieldset>
        ${
          canEditPlanning
            ? `<div class="planning-save-row"><p>Save the plan, then schedule the project to recalculate the network.</p><button class="secondary-button" type="submit" ${saving ? "disabled" : ""}>${saving ? "Saving..." : "Save planning"}</button></div>`
            : `<p class="planning-guidance">Your project profile allows you to view, but not change, this task plan.</p>`
        }
      </form>
      ${
        canScheduleProject(currentView)
          ? `<div class="planning-schedule-row">
              <button class="secondary-button" id="schedule-from-planning" type="button" ${savingKey === "schedule" ? "disabled" : ""}>${savingKey === "schedule" ? "Scheduling..." : "Schedule project"}</button>
              <p>Recalculates dates from the saved plan, constraints, and arrows.</p>
            </div>`
          : ""
      }
      <div class="planning-calculated" aria-label="Calculated schedule">
        <div class="planning-calculated-heading"><span>Scheduler output</span><small>read only</small></div>
        <dl>
          <div><dt>Scheduled start</dt><dd>${escapeHtml(formatPlanningDate(line.startDate))}</dd></div>
          <div><dt>Scheduled finish</dt><dd>${escapeHtml(formatPlanningDate(line.finishDate))}</dd></div>
          <div><dt>Total float</dt><dd>${escapeHtml(formatFloatHours(line.totalFloat))}</dd></div>
          <div><dt>Free float</dt><dd>${escapeHtml(formatFloatHours(line.freeFloat))}</dd></div>
          <div><dt>Baseline start</dt><dd>${escapeHtml(formatPlanningDate(line.baselineStartDate))}</dd></div>
          <div><dt>Baseline finish</dt><dd>${escapeHtml(formatPlanningDate(line.baselineFinishDate))}</dd></div>
        </dl>
      </div>
    </section>
  `;
}

function taskExecutionPanel(line: CommunigramProjectViewLine): string {
  const capabilities = lineCapabilities(currentView, line.id);
  const editable = (field: Parameters<typeof canEditLineField>[2]) => capabilities.editFields.includes(field);
  const canEditAny = ["status", "expectedFinishDate", "remainingDuration", "atCompleteDuration"].some((field) =>
    editable(field as Parameters<typeof canEditLineField>[2]),
  );
  const saving = savingKey === `execution:${line.id}`;
  const status = normalizedTaskExecutionStatus(line.status);
  return `
    <section class="task-execution-panel" aria-labelledby="task-execution-title">
      <div class="task-execution-heading">
        <div><span>Execution &amp; forecast</span><h3 id="task-execution-title">Activity progress</h3></div>
        <strong class="execution-status-badge" data-status="${status}">${escapeHtml(taskExecutionStatusOptions.find((option) => option.value === status)?.label ?? "Not started")}</strong>
      </div>
      <form class="task-execution-form" id="task-execution-form">
        <fieldset class="execution-status-control">
          <legend>Lifecycle</legend>
          ${taskExecutionStatusOptions
            .map(
              (option) => `
                <label data-execution-status="${option.value}">
                  <input type="radio" name="status" value="${option.value}" ${option.value === status ? "checked" : ""} ${editable("status") && !saving ? "" : "disabled"}>
                  <span>${escapeHtml(option.label)}</span>
                </label>`,
            )
            .join("")}
        </fieldset>
        <div class="execution-forecast-fields">
          <label>
            <span>Expected finish</span>
            <input name="expectedFinishDate" type="date" value="${dateInputValue(line.expectedFinishDate)}" ${editable("expectedFinishDate") && !saving ? "" : "disabled"}>
          </label>
          ${
            line.milestone
              ? ""
              : `<label>
                  <span>Remaining</span>
                  <div class="planning-number-field"><input name="remainingDuration" type="number" min="0" step="0.25" value="${line.remainingDuration ?? line.duration}" ${editable("remainingDuration") && !saving ? "" : "disabled"}><small>work days</small></div>
                </label>
                <label>
                  <span>At completion</span>
                  <div class="planning-number-field"><input name="atCompleteDuration" type="number" min="0" step="0.25" value="${line.atCompleteDuration ?? line.duration}" ${editable("atCompleteDuration") && !saving ? "" : "disabled"}><small>work days</small></div>
                </label>`
          }
        </div>
        <dl class="execution-actual-dates" aria-label="Recorded activity dates">
          <div><dt>Actual start</dt><dd>${escapeHtml(formatPlanningDate(line.actualStartDate))}</dd></div>
          <div><dt>Actual finish</dt><dd>${escapeHtml(formatPlanningDate(line.actualFinishDate))}</dd></div>
        </dl>
        ${
          canEditAny
            ? `<div class="execution-save-row"><small>Updates the live forecast; scheduled dates remain planner-controlled.</small><button class="secondary-button" type="submit" ${saving ? "disabled" : ""}>${saving ? "Saving..." : "Save progress"}</button></div>`
            : `<p class="planning-guidance">This activity's responsible person controls progress and forecast updates.</p>`
        }
      </form>
    </section>
  `;
}

function bindTaskPlanningPanel(container: HTMLElement, line: CommunigramProjectViewLine): void {
  bindTaskExecutionPanel(container, line);
  container.querySelector<HTMLButtonElement>("#schedule-from-planning")?.addEventListener("click", () => {
    void launchScheduler();
  });
  const form = container.querySelector<HTMLFormElement>("#task-planning-form");
  if (!form) {
    return;
  }
  const constraintSelect = form.querySelector<HTMLSelectElement>("select[name='constraintType']");
  const constraintDate = form.querySelector<HTMLInputElement>("input[name='constraintDate']");
  const canEditConstraintDate = lineCapabilities(currentView, line.id).editFields.includes("constraintDate");
  const effectiveCalendarId =
    line.calendarId ??
    currentView.project.defaultCalendarId ??
    currentView.calendars?.find((calendar) => calendar.isDefault)?.id ??
    currentView.calendars?.[0]?.id ??
    "";
  const syncConstraintDate = () => {
    if (!constraintDate) {
      return;
    }
    const needsDate = constraintRequiresDate(constraintSelect?.value);
    constraintDate.disabled = Boolean(savingKey) || !canEditConstraintDate || !needsDate;
    constraintDate.required = canEditConstraintDate && needsDate;
    if (!needsDate) {
      constraintDate.value = "";
    }
  };
  constraintSelect?.addEventListener("change", syncConstraintDate);
  syncConstraintDate();
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const values: TaskPlanningFormValues = {
      duration: String(data.get("duration") ?? line.duration),
      durationType: String(data.get("durationType") ?? line.durationType ?? "FD_FDAUPT"),
      plannedStartDate: String(data.get("plannedStartDate") ?? ""),
      plannedFinishDate: String(data.get("plannedFinishDate") ?? ""),
      constraintType: String(data.get("constraintType") ?? line.constraintType ?? "CS_NULL"),
      constraintDate: String(data.get("constraintDate") ?? ""),
      riskLevel: String(data.get("riskLevel") ?? line.riskLevel ?? "NORMAL"),
      necessityLevel: String(data.get("necessityLevel") ?? line.necessityLevel ?? "NORMAL"),
      levelingPriority: String(data.get("levelingPriority") ?? line.levelingPriority ?? "NORMAL"),
      calendarId: String(
        data.get("calendarId") ??
          line.calendarId ??
          currentView.project.defaultCalendarId ??
          currentView.calendars?.find((calendar) => calendar.isDefault)?.id ??
          currentView.calendars?.[0]?.id ??
          "",
      ),
      initiatorColumnId: String(data.get("initiatorColumnId") ?? line.initiatorColumnId ?? ""),
    };
    if (
      values.plannedStartDate &&
      values.plannedFinishDate &&
      values.plannedFinishDate < values.plannedStartDate
    ) {
      errorMessage = "Planned finish cannot be before planned start.";
      render();
      return;
    }
    if (constraintRequiresDate(values.constraintType) && canEditConstraintDate && !values.constraintDate) {
      errorMessage = "Choose a date for this scheduling constraint.";
      render();
      return;
    }
    const update = taskPlanningUpdate(values, lineCapabilities(currentView, line.id).editFields);
    void commitTaskPlanning(line.id, omitUnchangedTaskSetup(update, line, effectiveCalendarId));
  });
}

function bindTaskExecutionPanel(container: HTMLElement, line: CommunigramProjectViewLine): void {
  const form = container.querySelector<HTMLFormElement>("#task-execution-form");
  if (!form) {
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const values: TaskExecutionFormValues = {
      status: String(data.get("status") ?? normalizedTaskExecutionStatus(line.status)),
      expectedFinishDate: String(data.get("expectedFinishDate") ?? line.expectedFinishDate ?? ""),
      remainingDuration: String(data.get("remainingDuration") ?? line.remainingDuration ?? line.duration),
      atCompleteDuration: String(data.get("atCompleteDuration") ?? line.atCompleteDuration ?? line.duration),
    };
    try {
      const request = taskExecutionUpdate(values, lineCapabilities(currentView, line.id).editFields);
      if (Object.keys(request).length > 0) {
        void commitTaskExecution(line.id, request);
      }
    } catch (error) {
      errorMessage = messageFromError(error);
      render();
    }
  });
}

async function commitTaskExecution(
  lineId: string,
  request: ReturnType<typeof taskExecutionUpdate>,
): Promise<void> {
  savingKey = `execution:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateTaskExecution(writeProjectId(lineId), lineId, request));
    invalidateProjectActivities(selectedProjectId);
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = "Activity progress and forecast saved.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function commitTaskPlanning(lineId: string, request: UpdateLineRequest): Promise<void> {
  savingKey = `planning:${lineId}`;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.updateLine(writeProjectId(lineId), lineId, request));
    invalidateProjectActivities(selectedProjectId);
    interaction = { ...interaction, selection: { type: "row", rowId: lineId }, command: undefined };
    infoMessage = "Task planning saved. Run Schedule to recalculate dependent dates.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function taskArtifactsPanel(line: CommunigramProjectViewLine): string {
  if (line.type !== "task") {
    return "";
  }
  const key = taskActivityKey(selectedProjectId, line.id);
  const artifacts = taskArtifactsByRowId.get(key);
  if (taskArtifactsLoading.has(key) && !artifacts) {
    return `<section class="task-artifacts-panel" aria-busy="true"><p class="artifacts-empty">Loading inputs...</p></section>`;
  }
  if (!artifacts) {
    return `
      <section class="task-artifacts-panel">
        <button class="secondary-button" id="reload-task-artifacts" type="button">Load inputs</button>
      </section>
    `;
  }
  const supporting = artifacts.documents.filter((document) => !document.deliverable);
  const produced = artifacts.documents.filter((document) => document.deliverable);
  const attachedDocumentIds = new Set(artifacts.documents.map((document) => document.id));
  const attachableDocuments = artifacts.availableDocuments.filter((document) => !attachedDocumentIds.has(document.id));
  return `
    <section class="task-artifacts-panel">
      <div class="artifacts-heading">
        <div><span>Task inputs</span><h3>Requirements</h3></div>
        <small>${artifacts.requirements.length} ${artifacts.requirements.length === 1 ? "requirement" : "requirements"}</small>
      </div>
      <div class="requirement-list">
        ${artifacts.requirements.length
          ? artifacts.requirements.map((requirement) => taskRequirementMarkup(line.id, requirement, artifacts.canEditRequirements)).join("")
          : `<p class="artifacts-empty">No detailed requirements have been added.</p>`}
      </div>
      ${artifacts.canEditRequirements ? newTaskRequirementMarkup(line.id) : `<p class="artifacts-guidance">Your project profile allows you to view, but not edit, these requirements.</p>`}
      <div class="artifacts-heading document-heading">
        <div><span>Linked files</span><h3>Documents</h3></div>
        <small>${artifacts.documents.length} attached</small>
      </div>
      ${taskDocumentGroupMarkup(line.id, "Supporting documentation", supporting, artifacts.canManageDocuments)}
      ${taskDocumentGroupMarkup(line.id, "Produced deliverables", produced, artifacts.canManageDocuments)}
      ${artifacts.canManageDocuments ? taskDocumentAssignmentMarkup(line.id, attachableDocuments) : `<p class="artifacts-guidance">Your project profile allows you to view, but not change, these document assignments.</p>`}
    </section>
  `;
}

function taskRequirementMarkup(
  rowId: string,
  requirement: TaskRequirementArtifact,
  editable: boolean,
): string {
  const saving = savingKey === `requirement:${rowId}:${requirement.id}`;
  return `
    <form class="requirement-item" data-requirement-id="${escapeHtml(requirement.id)}">
      <label><span>Title</span><input name="title" value="${escapeHtml(requirement.title)}" ${editable ? "" : "readonly"} ${saving ? "disabled" : ""}></label>
      <label><span>Detail</span><textarea name="description" rows="2" ${editable ? "" : "readonly"} ${saving ? "disabled" : ""}>${escapeHtml(requirement.description)}</textarea></label>
      ${editable ? `
        <div class="requirement-actions">
          <button class="text-button" type="submit" ${saving ? "disabled" : ""}>${saving ? "Saving..." : "Save"}</button>
          <button class="text-button danger-text" type="button" data-delete-requirement ${saving ? "disabled" : ""}>Delete</button>
        </div>
      ` : ""}
    </form>
  `;
}

function newTaskRequirementMarkup(rowId: string): string {
  const saving = savingKey === `requirement:${rowId}:new`;
  return `
    <form class="requirement-item requirement-new" id="new-task-requirement">
      <strong>Add requirement</strong>
      <label><span>Title</span><input name="title" placeholder="Required input" ${saving ? "disabled" : ""}></label>
      <label><span>Detail</span><textarea name="description" rows="2" placeholder="What must be available or satisfied?" ${saving ? "disabled" : ""}></textarea></label>
      <button class="secondary-button" type="submit" ${saving ? "disabled" : ""}>${saving ? "Adding..." : "Add requirement"}</button>
    </form>
  `;
}

function taskDocumentGroupMarkup(
  rowId: string,
  label: string,
  documents: TaskArtifacts["documents"],
  editable: boolean,
): string {
  return `
    <div class="document-group">
      <h4>${escapeHtml(label)}</h4>
      ${documents.length
        ? `<ul class="document-list">${documents.map((document) => taskDocumentMarkup(rowId, document, editable)).join("")}</ul>`
        : `<p class="artifacts-empty">None attached.</p>`}
    </div>
  `;
}

function taskDocumentMarkup(
  rowId: string,
  document: TaskArtifacts["documents"][number],
  editable: boolean,
): string {
  const meta = [document.version ? `v${document.version}` : "", document.author].filter(Boolean).join(" · ");
  const safeLocation = /^https?:\/\//i.test(document.location) ? document.location : "";
  const storedFileId = storedBrowserFileId(document.location);
  const jackrabbitLocation = isJackrabbitDocumentLocation(document.location);
  const saving = savingKey === `document:${rowId}:${document.assignmentId}`;
  return `
    <li data-document-assignment-id="${escapeHtml(document.assignmentId)}">
      <div><strong>${escapeHtml(document.name || "Untitled document")}</strong>${meta ? `<small>${escapeHtml(meta)}</small>` : ""}</div>
      <div class="document-item-actions">
        ${storedFileId ? `<button class="text-button" type="button" data-open-stored-file="${escapeHtml(storedFileId)}" ${saving ? "disabled" : ""}>Open</button>` : ""}
        ${jackrabbitLocation ? `<button class="text-button" type="button" data-open-document-location="${escapeHtml(document.location)}" ${saving ? "disabled" : ""}>Open</button>` : ""}
        ${!storedFileId && !jackrabbitLocation && safeLocation ? `<a href="${escapeHtml(safeLocation)}" target="_blank" rel="noreferrer" aria-label="Open ${escapeHtml(document.name)}">Open</a>` : ""}
        ${editable ? `
          <select data-document-classification aria-label="Use of ${escapeHtml(document.name)}" ${saving ? "disabled" : ""}>
            <option value="supporting" ${document.deliverable ? "" : "selected"}>Supporting</option>
            <option value="deliverable" ${document.deliverable ? "selected" : ""}>Deliverable</option>
          </select>
          <button class="document-detach-button" type="button" data-detach-document
            aria-label="Detach ${escapeHtml(document.name)}" title="Detach document" ${saving ? "disabled" : ""}>×</button>
        ` : ""}
      </div>
    </li>
  `;
}

function taskDocumentAssignmentMarkup(
  rowId: string,
  documents: TaskArtifacts["availableDocuments"],
): string {
  const saving = savingKey === `document:${rowId}:new`;
  return `
    <div class="document-assignment-tools">
      ${documents.length ? `
        <form class="document-attach-form" id="attach-project-document">
          <strong>Attach project document</strong>
          <div class="document-form-row">
            <select name="documentId" aria-label="Project document" required ${saving ? "disabled" : ""}>
              <option value="">Choose document</option>
              ${documents.map((document) => `<option value="${escapeHtml(document.id)}">${escapeHtml(document.name || "Untitled document")}${document.version ? ` · v${escapeHtml(document.version)}` : ""}</option>`).join("")}
            </select>
            ${documentUseSelect(saving)}
            <button class="secondary-button" type="submit" ${saving ? "disabled" : ""}>Attach</button>
          </div>
        </form>
      ` : ""}
      <form class="document-upload-form" id="upload-task-document">
        <strong>Upload file</strong>
        <label><span>File</span><input name="file" type="file" required ${saving ? "disabled" : ""}></label>
        <div class="document-form-row">
          ${documentUseSelect(saving)}
          <button class="secondary-button" type="submit" ${saving ? "disabled" : ""}>${saving ? "Uploading..." : "Upload"}</button>
        </div>
      </form>
      <details class="document-link-disclosure">
        <summary>Add document link</summary>
        <form class="document-link-form" id="add-document-link">
          <label><span>Name</span><input name="name" required placeholder="Document name" ${saving ? "disabled" : ""}></label>
          <label><span>Web address</span><input name="location" type="url" required placeholder="https://" ${saving ? "disabled" : ""}></label>
          <div class="document-form-row">
            <label><span>Version</span><input name="version" value="1" ${saving ? "disabled" : ""}></label>
            ${documentUseSelect(saving)}
            <button class="secondary-button" type="submit" ${saving ? "disabled" : ""}>Add link</button>
          </div>
        </form>
      </details>
    </div>
  `;
}

function documentUseSelect(disabled: boolean): string {
  return `
    <label class="document-use-field"><span>Use as</span><select name="deliverable" ${disabled ? "disabled" : ""}>
      <option value="false">Supporting</option>
      <option value="true">Deliverable</option>
    </select></label>
  `;
}

function bindTaskArtifactsPanel(container: HTMLElement, line: CommunigramProjectViewLine): void {
  container.querySelector<HTMLButtonElement>("#reload-task-artifacts")?.addEventListener("click", () => {
    void loadTaskArtifacts(line.id, true);
  });
  container.querySelectorAll<HTMLFormElement>(".requirement-item[data-requirement-id]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const requirementId = form.dataset.requirementId;
      if (requirementId) {
        void commitTaskRequirement(line.id, requirementId, requirementFormData(form));
      }
    });
    form.querySelector<HTMLButtonElement>("[data-delete-requirement]")?.addEventListener("click", () => {
      const requirementId = form.dataset.requirementId;
      if (requirementId && window.confirm("Delete this task requirement?")) {
        void removeTaskRequirement(line.id, requirementId);
      }
    });
  });
  const newForm = container.querySelector<HTMLFormElement>("#new-task-requirement");
  newForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    void commitTaskRequirement(line.id, undefined, requirementFormData(newForm));
  });
  container.querySelector<HTMLFormElement>("#attach-project-document")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    void commitTaskDocument(line.id, {
      documentId: String(data.get("documentId") ?? ""),
      deliverable: String(data.get("deliverable")) === "true",
    });
  });
  container.querySelector<HTMLFormElement>("#upload-task-document")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const file = (form.elements.namedItem("file") as HTMLInputElement | null)?.files?.[0];
    if (!file) {
      errorMessage = "Choose a file to upload.";
      render();
      return;
    }
    void uploadTaskDocument(line.id, file, String(data.get("deliverable")) === "true");
  });
  container.querySelector<HTMLFormElement>("#add-document-link")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    void commitTaskDocument(line.id, {
      name: String(data.get("name") ?? "").trim(),
      location: String(data.get("location") ?? "").trim(),
      version: String(data.get("version") ?? "").trim(),
      deliverable: String(data.get("deliverable")) === "true",
    });
  });
  container.querySelectorAll<HTMLButtonElement>("[data-open-stored-file]").forEach((button) => {
    button.addEventListener("click", () => {
      const fileId = button.dataset.openStoredFile;
      if (fileId) {
        void openStoredBrowserFile(fileId);
      }
    });
  });
  container.querySelectorAll<HTMLButtonElement>("[data-open-document-location]").forEach((button) => {
    button.addEventListener("click", () => {
      const location = button.dataset.openDocumentLocation;
      if (location) {
        void openJackrabbitDocument(location);
      }
    });
  });
  container.querySelectorAll<HTMLSelectElement>("[data-document-classification]").forEach((select) => {
    select.addEventListener("change", () => {
      const item = select.closest<HTMLElement>("[data-document-assignment-id]");
      const assignmentId = item?.dataset.documentAssignmentId;
      if (assignmentId) {
        void reclassifyTaskDocument(line.id, assignmentId, select.value === "deliverable");
      }
    });
  });
  container.querySelectorAll<HTMLButtonElement>("[data-detach-document]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.closest<HTMLElement>("[data-document-assignment-id]");
      const assignmentId = item?.dataset.documentAssignmentId;
      if (assignmentId && window.confirm("Detach this document from the task?")) {
        void detachTaskDocument(line.id, assignmentId);
      }
    });
  });
}

function requirementFormData(form: HTMLFormElement): { title: string; description: string } {
  const data = new FormData(form);
  return {
    title: String(data.get("title") ?? "").trim(),
    description: String(data.get("description") ?? "").trim(),
  };
}

function taskValidationPanel(line: CommunigramProjectViewLine): string {
  if (line.type !== "task") {
    return "";
  }
  const key = taskActivityKey(selectedProjectId, line.id);
  const activity = taskActivityByRowId.get(key);
  if (taskActivityLoading.has(key) && !activity) {
    return `
      <section class="task-validation-panel" aria-busy="true">
        <div class="validation-heading"><div><span>Deliverable</span><h3>Validation</h3></div></div>
        <p class="validation-loading">Loading activity...</p>
      </section>
    `;
  }
  if (!activity) {
    return `
      <section class="task-validation-panel">
        <div class="validation-heading"><div><span>Deliverable</span><h3>Validation</h3></div></div>
        <button class="secondary-button" id="reload-task-activity" type="button">Load activity</button>
      </section>
    `;
  }
  const entries = activity.entries.slice(0, 12);
  const receiverActions = activity.receiverActions ?? [];
  const saving = savingKey === `validation:${line.id}`;
  return `
    <section class="task-validation-panel" data-validation-state="${activity.state}">
      <div class="validation-heading">
        <div><span>Deliverable</span><h3>Validation</h3></div>
        <div class="validation-state-block">
          <strong class="validation-state">${escapeHtml(validationStateLabel(activity.state))}</strong>
          <small>${escapeHtml(validationProgress(activity))}</small>
        </div>
      </div>
      ${
        activity.canRequestValidation
          ? `
            <form class="validation-request-form" id="validation-request-form">
              <label>
                <span>${activity.canRestartValidation ? "New validation message" : "Message to receivers"}</span>
                <textarea name="validationComment" rows="2" required placeholder="What is ready for review?" ${saving ? "disabled" : ""}></textarea>
              </label>
              <button class="secondary-button validation-send-button" type="submit" ${saving ? "disabled" : ""}>
                ${saving ? "Sending..." : activity.canRestartValidation ? "Send again" : "Send for validation"}
              </button>
            </form>
          `
          : activity.receiverCount === 0
            ? `<p class="validation-guidance">Draw an arrow to a receiver task before sending this deliverable.</p>`
            : `<p class="validation-guidance">The responsible person sends this deliverable to its receivers.</p>`
      }
      ${
        receiverActions.length
          ? `
            <div class="validation-decisions" aria-label="Your receiver decisions">
              ${receiverActions.map((action) => receiverDecisionMarkup(line, action)).join("")}
            </div>
          `
          : ""
      }
      ${
        entries.length
          ? `
            <ol class="validation-timeline" aria-label="Validation activity">
              ${entries.map((entry) => taskActivityEntryMarkup(entry)).join("")}
            </ol>
            ${activity.entries.length > entries.length ? `<p class="validation-more">${activity.entries.length - entries.length} earlier events not shown</p>` : ""}
          `
          : `<p class="validation-empty">No validation activity yet.</p>`
      }
    </section>
  `;
}

function receiverDecisionMarkup(
  line: CommunigramProjectViewLine,
  action: NonNullable<TaskValidationActivity["receiverActions"]>[number],
): string {
  const saving = savingKey === `validation-decision:${line.id}:${action.relationshipId}`;
  if (!action.canRespond) {
    return `
      <div class="validation-decision-card" data-decision-status="${escapeHtml(action.status)}">
        <div class="validation-decision-heading">
          <span>Your review for</span>
          <strong>${escapeHtml(action.successorLabel)}</strong>
        </div>
        <span class="validation-decision-status">${escapeHtml(validationStateLabel(action.status))}</span>
      </div>
    `;
  }
  return `
    <div class="validation-decision-card" data-relationship-id="${escapeHtml(action.relationshipId)}">
      <div class="validation-decision-heading">
        <span>Your review for</span>
        <strong>${escapeHtml(action.successorLabel)}</strong>
      </div>
      <textarea rows="2" aria-label="Receiver comment for ${escapeHtml(action.successorLabel)}"
        placeholder="Optional when accepting; required for changes" ${saving ? "disabled" : ""}></textarea>
      <div class="validation-decision-actions">
        <button class="secondary-button" type="button" data-validation-decision="APPROVED" ${saving ? "disabled" : ""}>Accept</button>
        <button class="secondary-button danger-subtle" type="button" data-validation-decision="CHANGES_REQUESTED" ${saving ? "disabled" : ""}>Request changes</button>
      </div>
    </div>
  `;
}

function taskActivityEntryMarkup(entry: TaskActivityEntry): string {
  const actor = entry.actorColumnId ? columnTitle(entry.actorColumnId) : "";
  const meta = [actor, formatActivityDate(entry.date)].filter(Boolean).join(" · ");
  const message = legacyMessageText(entry.message);
  return `
    <li class="validation-event" data-event-status="${escapeHtml(entry.status)}">
      <span class="validation-event-mark" aria-hidden="true"></span>
      <div>
        <strong>${escapeHtml(activityEntryLabel(entry))}</strong>
        ${meta ? `<small>${escapeHtml(meta)}</small>` : ""}
        ${message ? `<p>${escapeHtml(message)}</p>` : ""}
      </div>
    </li>
  `;
}

function bindTaskValidationPanel(container: HTMLElement, line: CommunigramProjectViewLine): void {
  container.querySelector<HTMLButtonElement>("#reload-task-activity")?.addEventListener("click", () => {
    void loadTaskActivity(line.id, true);
  });
  container.querySelector<HTMLFormElement>("#validation-request-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const comment = String(new FormData(form).get("validationComment") ?? "").trim();
    if (!comment) {
      errorMessage = "Add a short message before sending the deliverable for validation.";
      render();
      return;
    }
    void sendTaskValidationRequest(line.id, comment);
  });
  container.querySelectorAll<HTMLButtonElement>("[data-validation-decision]").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest<HTMLElement>(".validation-decision-card");
      const relationshipId = card?.dataset.relationshipId ?? "";
      const decision = button.dataset.validationDecision as TaskValidationDecision | undefined;
      const comment = card?.querySelector<HTMLTextAreaElement>("textarea")?.value.trim() ?? "";
      if (!relationshipId || !decision) {
        return;
      }
      if (decision === "CHANGES_REQUESTED" && !comment) {
        errorMessage = "Explain what needs to change before sending the decision.";
        render();
        return;
      }
      void sendTaskValidationDecision(line.id, relationshipId, decision, comment);
    });
  });
}

async function loadTaskActivity(lineId: string, force = false): Promise<void> {
  const key = taskActivityKey(selectedProjectId, lineId);
  if (taskActivityLoading.has(key) || (!force && taskActivityByRowId.has(key))) {
    return;
  }
  taskActivityLoading.add(key);
  render();
  try {
    taskActivityByRowId.set(key, await adapter.loadTaskActivity(writeProjectId(lineId), lineId));
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    taskActivityLoading.delete(key);
    render();
  }
}

async function loadTaskArtifacts(lineId: string, force = false): Promise<void> {
  const key = taskActivityKey(selectedProjectId, lineId);
  if (taskArtifactsLoading.has(key) || (!force && taskArtifactsByRowId.has(key))) {
    return;
  }
  taskArtifactsLoading.add(key);
  render();
  try {
    taskArtifactsByRowId.set(key, await adapter.loadTaskArtifacts(writeProjectId(lineId), lineId));
  } catch (error) {
    errorMessage = `Task inputs could not be loaded: ${messageFromError(error)}`;
  } finally {
    taskArtifactsLoading.delete(key);
    render();
  }
}

async function commitTaskRequirement(
  lineId: string,
  requirementId: string | undefined,
  request: { title: string; description: string },
): Promise<void> {
  if (!request.title && !request.description) {
    errorMessage = "Add a requirement title or description before saving.";
    render();
    return;
  }
  const projectId = selectedProjectId;
  const key = `requirement:${lineId}:${requirementId ?? "new"}`;
  savingKey = key;
  errorMessage = "";
  render();
  try {
    const result = requirementId
      ? await adapter.updateTaskRequirement(projectId, lineId, requirementId, request)
      : await adapter.createTaskRequirement(projectId, lineId, request);
    currentView = result.view;
    taskArtifactsByRowId.set(taskActivityKey(projectId, lineId), result.artifacts);
    infoMessage = requirementId ? "Requirement updated." : "Requirement added.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function removeTaskRequirement(lineId: string, requirementId: string): Promise<void> {
  const projectId = selectedProjectId;
  savingKey = `requirement:${lineId}:${requirementId}`;
  errorMessage = "";
  render();
  try {
    const result = await adapter.deleteTaskRequirement(projectId, lineId, requirementId);
    currentView = result.view;
    taskArtifactsByRowId.set(taskActivityKey(projectId, lineId), result.artifacts);
    infoMessage = "Requirement deleted.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function commitTaskDocument(lineId: string, request: TaskDocumentWriteRequest): Promise<void> {
  const projectId = selectedProjectId;
  savingKey = `document:${lineId}:new`;
  errorMessage = "";
  render();
  try {
    const result = await adapter.createTaskDocument(projectId, lineId, request);
    currentView = result.view;
    taskArtifactsByRowId.set(taskActivityKey(projectId, lineId), result.artifacts);
    infoMessage = request.contentBase64
      ? "File uploaded and attached."
      : request.documentId
        ? "Project document attached."
        : "Document link added.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function uploadTaskDocument(lineId: string, file: File, deliverable: boolean): Promise<void> {
  if (file.size > 8 * 1024 * 1024) {
    errorMessage = "Uploaded files must be 8 MB or smaller.";
    render();
    return;
  }
  try {
    const contentBase64 = await fileToBase64(file);
    await commitTaskDocument(lineId, {
      name: file.name,
      contentBase64,
      deliverable,
    });
  } catch (error) {
    errorMessage = messageFromError(error);
    render();
  }
}

async function openJackrabbitDocument(location: string): Promise<void> {
  if (!adapter.fetchDocument) {
    errorMessage = "Opening repository files needs the live browser API.";
    render();
    return;
  }
  try {
    const file = await adapter.fetchDocument(location);
    const url = URL.createObjectURL(file.blob);
    window.open(url, "_blank", "noopener");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    errorMessage = messageFromError(error);
    render();
  }
}

async function openStoredBrowserFile(fileId: string): Promise<void> {
  if (!adapter.fetchStoredFile) {
    errorMessage = "Opening uploaded files needs the live browser API.";
    render();
    return;
  }
  try {
    const file = await adapter.fetchStoredFile(fileId);
    const url = URL.createObjectURL(file.blob);
    window.open(url, "_blank", "noopener");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    errorMessage = messageFromError(error);
    render();
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error("The file could not be read."));
    reader.readAsDataURL(file);
  });
}

async function createAssignmentActor(
  lineId: string,
  type: string,
  request: CreateEnterpriseActorRequest,
): Promise<void> {
  const name = request.name.trim();
  if (!name) {
    errorMessage = "Give the new resource or role a name.";
    render();
    return;
  }
  savingKey = `assignment-create:${lineId}`;
  errorMessage = "";
  render();
  try {
    const payload = { shortName: request.shortName?.trim() || undefined, name };
    const result = type === "role" ? await adapter.createRole(payload) : await adapter.createResource(payload);
    enterpriseTrees = result.trees;
    currentView = await loadWorkspaceView(selectedProjectId);
    infoMessage = `${type === "role" ? "Role" : "Resource"} created. Assign it below to add the column.`;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function reclassifyTaskDocument(
  lineId: string,
  assignmentId: string,
  deliverable: boolean,
): Promise<void> {
  const projectId = selectedProjectId;
  savingKey = `document:${lineId}:${assignmentId}`;
  errorMessage = "";
  render();
  try {
    const result = await adapter.updateTaskDocument(projectId, lineId, assignmentId, { deliverable });
    currentView = result.view;
    taskArtifactsByRowId.set(taskActivityKey(projectId, lineId), result.artifacts);
    infoMessage = deliverable ? "Document marked as a produced deliverable." : "Document marked as supporting material.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function detachTaskDocument(lineId: string, assignmentId: string): Promise<void> {
  const projectId = selectedProjectId;
  savingKey = `document:${lineId}:${assignmentId}`;
  errorMessage = "";
  render();
  try {
    const result = await adapter.deleteTaskDocument(projectId, lineId, assignmentId);
    currentView = result.view;
    taskArtifactsByRowId.set(taskActivityKey(projectId, lineId), result.artifacts);
    infoMessage = "Document detached from the task.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function ensureProjectActivities(projectId: string): Promise<void> {
  if (!projectId || projectActivityLoaded.has(projectId) || projectActivityLoading.has(projectId)) {
    return;
  }
  projectActivityLoading.add(projectId);
  try {
    const activities = await adapter.loadProjectActivities(projectId);
    for (const activity of activities) {
      taskActivityByRowId.set(taskActivityKey(projectId, activity.rowId), activity);
    }
    workflowEntryReplayProjectIds.add(projectId);
  } catch (error) {
    errorMessage = `Activity status could not be loaded: ${messageFromError(error)}`;
  } finally {
    projectActivityLoading.delete(projectId);
    projectActivityLoaded.add(projectId);
    render();
  }
}

function activitiesForProject(projectId: string): Map<string, TaskValidationActivity> {
  const result = new Map<string, TaskValidationActivity>();
  const prefix = `${projectId}\n`;
  for (const [key, activity] of taskActivityByRowId) {
    if (key.startsWith(prefix)) {
      result.set(activity.rowId, activity);
    }
  }
  return result;
}

function invalidateProjectActivities(projectId: string | undefined): void {
  if (!projectId) {
    return;
  }
  projectActivityLoaded.delete(projectId);
  const prefix = `${projectId}\n`;
  for (const key of [...taskActivityByRowId.keys()]) {
    if (key.startsWith(prefix)) {
      taskActivityByRowId.delete(key);
    }
  }
}

function showWorkflowPulse(projectId: string, pulse: WorkflowPulse): void {
  workflowPulseByProject.set(projectId, pulse);
  window.setTimeout(() => {
    if (workflowPulseByProject.get(projectId) === pulse) {
      workflowPulseByProject.delete(projectId);
      render();
    }
  }, 1800);
}

async function sendTaskValidationRequest(lineId: string, comment: string): Promise<void> {
  const projectId = writeProjectId(lineId);
  savingKey = `validation:${lineId}`;
  errorMessage = "";
  render();
  try {
    const result = await adapter.requestTaskValidation(projectId, lineId, comment);
    currentView = await adoptWorkspaceView(result.view);
    taskActivityByRowId.set(taskActivityKey(selectedProjectId, lineId), result.activity);
    rowEditor = undefined;
    showWorkflowPulse(projectId, { rowId: lineId, kind: "DELIVERED" });
    infoMessage = "Deliverable sent to receivers for validation.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function sendTaskValidationDecision(
  lineId: string,
  relationshipId: string,
  decision: TaskValidationDecision,
  comment: string,
): Promise<void> {
  const projectId = writeProjectId(lineId);
  savingKey = `validation-decision:${lineId}:${relationshipId}`;
  errorMessage = "";
  render();
  try {
    const result = await adapter.respondToTaskValidation(projectId, lineId, relationshipId, decision, comment);
    currentView = await adoptWorkspaceView(result.view);
    taskActivityByRowId.set(taskActivityKey(selectedProjectId, lineId), result.activity);
    rowEditor = undefined;
    showWorkflowPulse(projectId, { rowId: lineId, relationshipId, kind: decision });
    infoMessage = decision === "APPROVED" ? "Deliverable accepted." : "Changes requested from the deliverable owner.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function commitTaskProgress(
  lineId: string,
  columnId: string,
  status: TaskProgressStatus,
  comment: string,
): Promise<void> {
  const projectId = writeProjectId(lineId);
  savingKey = `progress:${lineId}:${columnId}`;
  markerMenu = undefined;
  errorMessage = "";
  render();
  try {
    const result = await adapter.updateTaskProgress(projectId, lineId, columnId, status, comment);
    currentView = await adoptWorkspaceView(result.view);
    taskActivityByRowId.set(taskActivityKey(selectedProjectId, lineId), result.activity);
    if (status !== "NONE") {
      showWorkflowPulse(projectId, { rowId: lineId, kind: progressWorkflowState(status) });
    }
    interaction = { ...interaction, selection: { type: "marker", rowId: lineId, columnId }, command: undefined };
    infoMessage = status === "NONE" ? "Work status cleared." : "Work status updated on the selected cell.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function progressWorkflowState(status: TaskProgressStatus): "WORKING" | "AT_RISK" | "BLOCKED" {
  if (status === "YELLOW") {
    return "AT_RISK";
  }
  if (status === "RED" || status === "RED_CROSS") {
    return "BLOCKED";
  }
  return "WORKING";
}

function taskActivityKey(projectId: string, lineId: string): string {
  return `${projectId}\n${lineId}`;
}

function formatActivityDate(value?: string): string {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function dateTimeValue(value?: string): number {
  if (!value) {
    return 0;
  }
  const valueAsTime = new Date(value).getTime();
  return Number.isNaN(valueAsTime) ? 0 : valueAsTime;
}

function legacyMessageText(value: string): string {
  if (!value) {
    return "";
  }
  const template = document.createElement("template");
  template.innerHTML = value;
  return (template.content.textContent ?? "").replace(/\s+/g, " ").trim();
}

type RowAssignmentKind = "OWNER" | "PARTICIPANT" | "INFORMED";

function bindRowAssignmentPanel(container: HTMLElement, line: CommunigramProjectViewLine): void {
  const panel = container.querySelector<HTMLElement>(".row-assignment-panel");
  const search = panel?.querySelector<HTMLInputElement>("#row-column-search");
  const results = panel?.querySelector<HTMLElement>("#row-assignment-results");
  const resultCount = panel?.querySelector<HTMLElement>("#assignment-result-count");
  if (!panel || !search || !results || !resultCount) {
    return;
  }

  let assignmentKind: RowAssignmentKind = line.type === "task" && lineCapabilities(currentView, line.id).editParticipants
    ? "PARTICIPANT"
    : "OWNER";

  const renderOptions = () => {
    const allMatches = matchingAssignmentColumns(currentView, line.id, search.value, Number.MAX_SAFE_INTEGER);
    const visibleMatches = allMatches.slice(0, 12);
    results.innerHTML = visibleMatches.length
      ? visibleMatches.map((column) => rowAssignmentOption(line.id, column)).join("")
      : `<p class="assignment-empty">No matching resources or roles</p>`;
    resultCount.textContent = allMatches.length > visibleMatches.length
      ? `Showing ${visibleMatches.length} of ${allMatches.length}. Refine the search to see more.`
      : `${allMatches.length} ${allMatches.length === 1 ? "match" : "matches"}`;
    results.querySelectorAll<HTMLButtonElement>("[data-row-column-id]").forEach((button) => {
      button.addEventListener("click", () => {
        const columnId = button.dataset.rowColumnId;
        if (!columnId) {
          return;
        }
        const permission = assignmentKind === "OWNER" ? "owner" : "participant";
        if (!canChangeMarker(currentView, line.id, permission)) {
          errorMessage = `You do not have permission to change the ${permission} assignments on this row.`;
          render();
          return;
        }
        const kind = assignmentKind === "OWNER" ? ownerKindForRow(line.id) : assignmentKind;
        void save(`marker:${line.id}:${columnId}`, () => adapter.setMarker(writeProjectId(line.id), line.id, columnId, kind), {
          selection: { type: "marker", rowId: line.id, columnId },
        });
      });
    });
  };

  panel.querySelectorAll<HTMLButtonElement>("[data-assignment-kind]").forEach((button) => {
    button.addEventListener("click", () => {
      assignmentKind = button.dataset.assignmentKind as RowAssignmentKind;
      panel.querySelectorAll<HTMLButtonElement>("[data-assignment-kind]").forEach((candidate) => {
        const active = candidate === button;
        candidate.classList.toggle("active", active);
        candidate.setAttribute("aria-pressed", String(active));
      });
    });
  });
  search.addEventListener("input", renderOptions);
  panel.querySelector<HTMLFormElement>("#create-assignment-actor")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    void createAssignmentActor(line.id, String(data.get("type") ?? "resource"), {
      shortName: String(data.get("shortName") ?? ""),
      name: String(data.get("name") ?? ""),
    });
  });
  renderOptions();
}

function bindAssignmentEffortForms(container: HTMLElement, line: CommunigramProjectViewLine): void {
  container.querySelectorAll<HTMLFormElement>(".assignment-effort-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const columnId = form.dataset.workloadColumnId;
      if (!columnId) {
        return;
      }
      const values = new FormData(form);
      const plannedUnits = numericFormValue(values.get("plannedUnits"));
      const allocationPercent = numericFormValue(values.get("allocation"));
      if (plannedUnits === undefined || allocationPercent === undefined || plannedUnits < 0 || allocationPercent < 0) {
        errorMessage = "Planned effort and allocation must be zero or greater.";
        render();
        return;
      }
      void save(
        `workload:${line.id}:${columnId}`,
        () =>
          adapter.updateMarkerWorkload(writeProjectId(line.id), line.id, columnId, {
            plannedUnits,
            plannedUnitsPerTime: allocationPercent / 100,
          }),
        { selection: { type: "marker", rowId: line.id, columnId } },
      );
    });
  });
}

function bindTaskTimesheetPanel(container: HTMLElement, line: CommunigramProjectViewLine): void {
  container.querySelector<HTMLButtonElement>("#reload-task-timesheet")?.addEventListener("click", () => {
    void loadTaskTimesheet(line.id, true);
  });
  container.querySelector<HTMLFormElement>("#timesheet-new-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget as HTMLFormElement);
    const date = String(data.get("date") ?? "").trim();
    const amount = numericFormValue(data.get("amount"));
    if (!date || amount === undefined || amount <= 0 || amount > 24) {
      errorMessage = "Choose a work date and enter between 0.25 and 24 hours.";
      render();
      return;
    }
    void commitTaskTimesheetOperation(
      line.id,
      "new",
      () => adapter.createTaskTimesheetEntry(writeProjectId(line.id), line.id, { date, amount }),
      "Time recorded as a draft.",
    );
  });
  container.querySelectorAll<HTMLFormElement>(".timesheet-entry[data-timesheet-entry-id]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const entryId = form.dataset.timesheetEntryId;
      const amount = numericFormValue(new FormData(form).get("amount"));
      if (!entryId || amount === undefined || amount <= 0 || amount > 24) {
        errorMessage = "Worked hours must be between 0.25 and 24.";
        render();
        return;
      }
      void commitTaskTimesheetOperation(
        line.id,
        entryId,
        () => adapter.updateTaskTimesheetEntry(writeProjectId(line.id), line.id, entryId, { amount }),
        "Time entry updated.",
      );
    });
    form.querySelector<HTMLButtonElement>("[data-delete-timesheet-entry]")?.addEventListener("click", () => {
      const entryId = form.dataset.timesheetEntryId;
      if (!entryId || !confirm("Delete this draft time entry?")) {
        return;
      }
      void commitTaskTimesheetOperation(
        line.id,
        entryId,
        () => adapter.deleteTaskTimesheetEntry(writeProjectId(line.id), line.id, entryId),
        "Draft time entry deleted.",
      );
    });
  });
  container.querySelector<HTMLButtonElement>("#submit-task-timesheet")?.addEventListener("click", () => {
    void commitTaskTimesheetOperation(
      line.id,
      "submit",
      () => adapter.submitTaskTimesheet(writeProjectId(line.id), line.id),
      "Draft time submitted for approval.",
    );
  });
}

async function loadTaskTimesheet(lineId: string, force = false): Promise<void> {
  const key = taskActivityKey(selectedProjectId, lineId);
  if (taskTimesheetLoading.has(key) || (!force && taskTimesheetByRowId.has(key))) {
    return;
  }
  taskTimesheetLoading.add(key);
  render();
  try {
    taskTimesheetByRowId.set(key, await adapter.loadTaskTimesheet(writeProjectId(lineId), lineId));
  } catch (error) {
    errorMessage = `Your time entries could not be loaded: ${messageFromError(error)}`;
  } finally {
    taskTimesheetLoading.delete(key);
    render();
  }
}

async function commitTaskTimesheetOperation(
  lineId: string,
  operationId: string,
  operation: () => Promise<TaskTimesheetWriteResult>,
  successMessage: string,
): Promise<void> {
  const projectId = selectedProjectId;
  savingKey = `timesheet:${lineId}:${operationId}`;
  errorMessage = "";
  render();
  try {
    const result = await operation();
    currentView = await adoptWorkspaceView(result.view);
    taskTimesheetByRowId.set(taskActivityKey(projectId, lineId), result.timesheet);
    infoMessage = successMessage;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function bindProjectTimesheetReviewPanel(container: HTMLElement): void {
  container.querySelector<HTMLButtonElement>("#reload-project-timesheet-review")?.addEventListener("click", () => {
    void loadProjectTimesheetReview(true);
  });
  container.querySelectorAll<HTMLButtonElement>("[data-timesheet-decision][data-review-entry-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const entryId = button.dataset.reviewEntryId;
      const decision = button.dataset.timesheetDecision as ProjectTimesheetDecision | undefined;
      if (!entryId || (decision !== "ACCEPTED" && decision !== "REFUSED")) return;
      void commitProjectTimesheetDecision(entryId, decision);
    });
  });
  container.querySelectorAll<HTMLButtonElement>("[data-open-time-row]").forEach((button) => {
    button.addEventListener("click", () => {
      const rowId = button.dataset.openTimeRow;
      const line = rowId ? lineById(rowId) : undefined;
      if (!rowEditor || !rowId || !line) return;
      revealRowInMatrix(rowId);
      interaction = { ...interaction, selection: { type: "row", rowId } };
      rowEditor = { ...rowEditor, rowId, section: "details" };
      render();
    });
  });
}

async function loadProjectTimesheetReview(force = false): Promise<void> {
  const projectId = selectedProjectId;
  if (projectTimesheetReviewLoading.has(projectId) || (!force && projectTimesheetReviewByProjectId.has(projectId))) {
    return;
  }
  projectTimesheetReviewLoading.add(projectId);
  render();
  try {
    projectTimesheetReviewByProjectId.set(projectId, await adapter.loadProjectTimesheetReview(projectId));
  } catch (error) {
    errorMessage = `Submitted time could not be loaded: ${messageFromError(error)}`;
  } finally {
    projectTimesheetReviewLoading.delete(projectId);
    render();
  }
}

async function commitProjectTimesheetDecision(
  entryId: string,
  decision: ProjectTimesheetDecision,
): Promise<void> {
  const projectId = selectedProjectId;
  const entry = projectTimesheetReviewByProjectId.get(projectId)?.entries.find((candidate) => candidate.id === entryId);
  savingKey = `timesheet-review:${entryId}`;
  errorMessage = "";
  render();
  try {
    const result: ProjectTimesheetReviewWriteResult = await adapter.decideProjectTimesheetEntry(
      projectId,
      entryId,
      decision,
    );
    currentView = result.view;
    projectTimesheetReviewByProjectId.set(projectId, result.review);
    if (entry) taskTimesheetByRowId.delete(taskActivityKey(projectId, entry.rowId));
    infoMessage = decision === "ACCEPTED" ? "Time accepted and actual effort updated." : "Time returned for revision.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function revealRowInMatrix(rowId: string): void {
  let parentId = lineById(rowId)?.parentId;
  while (parentId) {
    collapsedRowIds.delete(parentId);
    if (parentId === currentView.project.id) break;
    parentId = lineById(parentId)?.parentId;
  }
}

function rowAssignmentOption(rowId: string, column: CommunigramProjectViewColumn): string {
  const marker = currentMarker(rowId, column.id);
  const path = assignmentColumnPath(column, assignmentColumns(currentView));
  const detail = [column.type === "role" ? "Role" : "Resource", path].filter(Boolean).join(" · ");
  return `
    <button class="assignment-option ${marker ? "assigned" : ""}" type="button" role="option"
      data-row-column-id="${escapeHtml(column.id)}" data-testid="assignment-${escapeHtml(column.id)}">
      <span class="assignment-swatch ${escapeHtml(column.type)}" aria-hidden="true"></span>
      <span class="assignment-option-copy">
        <strong>${escapeHtml(column.label)}</strong>
        <small>${escapeHtml(detail)}</small>
      </span>
      ${marker ? `<span class="assignment-marker-kind">${escapeHtml(markerLabel(marker.kind))}</span>` : `<span class="assignment-add" aria-hidden="true">+</span>`}
    </button>
  `;
}

function markerLabel(kind: CommunigramMarkerKind): string {
  if (kind === "RESPONSIBLE" || kind === "WBS_OWNER" || kind === "MILESTONE_OWNER") {
    return "Responsible";
  }
  return kind === "INFORMED" ? "Informed" : "Participant";
}

function rowScheduleSummary(line: CommunigramProjectViewLine): string {
  if (line.milestone) {
    return "Milestone / decision gate";
  }
  return `${line.duration}d${line.critical ? " · critical" : ""}`;
}

function actionMenuKicker(selection: MatrixSelection): string {
  switch (selection.type) {
    case "row":
      return "Row";
    case "relationship":
      return "Arrow";
    case "column":
      return "Column";
    case "cell":
    case "marker":
      return "Cell";
    default:
      return "Selection";
  }
}

function selectionTitle(selection: MatrixSelection): string {
  switch (selection.type) {
    case "row":
      return selectedRowTitle(selection.rowId);
    case "column":
      return columnTitle(selection.columnId);
    case "cell":
    case "marker":
      return `${selectedRowTitle(selection.rowId)} / ${columnTitle(selection.columnId)}`;
    case "relationship": {
      const crossLink = crossLinkById(selection.relationshipId);
      if (crossLink) {
        return crossLinkTitle(crossLink);
      }
      return relationshipTitleForSelectionId(selection.relationshipId);
    }
    default:
      return "";
  }
}

function clampedOverlayPosition(position: ClientPosition, width: number, height: number): ClientPosition {
  return {
    x: Math.max(8, Math.min(position.x + 10, window.innerWidth - width - 8)),
    y: Math.max(8, Math.min(position.y + 10, window.innerHeight - height - 8)),
  };
}

function defaultPeekPosition(): ClientPosition {
  const rect = matrixHost.getBoundingClientRect();
  return { x: rect.left + 24, y: rect.top + 24 };
}

async function deleteRow(rowId: string): Promise<void> {
  const line = lineById(rowId);
  if (!lineCapabilities(currentView, rowId).delete) {
    errorMessage = "You do not have permission to delete this row.";
    render();
    return;
  }
  if (!line || !confirm(`Delete ${line.shortName || line.name}?`)) {
    render();
    return;
  }
  rowEditor = undefined;
  await save(`line:${line.id}`, () => adapter.deleteLine(writeProjectId(line.id), line.id), { selection: { type: "none" } });
}

async function deleteRelationship(relationshipId: string): Promise<void> {
  if (!canEditRelationshipSelection(relationshipId)) {
    errorMessage = "You do not have permission to delete this relationship.";
    render();
    return;
  }
  const crossLink = crossLinkById(relationshipId);
  if (crossLink) {
    if (confirm("Delete this cross-project arrow?")) {
      actionMenu = undefined;
      await deleteCrossProjectRelationship(crossLink);
    } else {
      render();
    }
    return;
  }
  const parsedRelationship = parseRelationshipSelectionId(relationshipId);
  if (parsedRelationship.side === "secondary") {
    if (!selectedSecondaryProjectId || !secondaryView) {
      errorMessage = "Open a second live project before deleting right-side arrows.";
      render();
      return;
    }
    const secondaryProjectId = selectedSecondaryProjectId;
    const relationship = secondaryView.relationships.find((candidate) => candidate.id === parsedRelationship.relationshipId);
    if (!relationship || !confirm("Delete this right-side arrow?")) {
      render();
      return;
    }
    await saveSecondary(
      `secondary-relationship:${relationship.id}`,
      () => adapter.deleteRelationship(secondaryProjectId, relationship.id),
      { selection: { type: "none" } },
    );
    return;
  }
  const relationship = currentView.relationships.find((candidate) => candidate.id === parsedRelationship.relationshipId);
  if (!relationship || !confirm("Delete this arrow?")) {
    render();
    return;
  }
  await save(`relationship:${relationship.id}`, () => adapter.deleteRelationship(writeProjectId(relationship.predecessorId), relationship.id), {
    selection: { type: "none" },
  });
}

function crossLinkTitle(link: BackToBackCrossLink): string {
  return `${backToBackRowTitle(link.from)} -> ${backToBackRowTitle(link.to)}`;
}

function relationshipTitleForSelectionId(selectionId: string): string {
  const parsed = parseRelationshipSelectionId(selectionId);
  const view = parsed.side === "secondary" ? backToBackSecondaryView() : currentView;
  const relationship = view.relationships.find((candidate) => candidate.id === parsed.relationshipId);
  if (!relationship) {
    return selectionId;
  }
  const title = parsed.side === "secondary" ? secondaryRowTitle : selectedRowTitle;
  return `${title(relationship.predecessorId)} -> ${title(relationship.successorId)}`;
}

function canEditRelationshipSelection(selectionId: string): boolean {
  const crossLink = crossLinkById(selectionId);
  if (crossLink) {
    const fromView = crossLink.from.side === "primary" ? currentView : backToBackSecondaryView();
    const toView = crossLink.to.side === "primary" ? currentView : backToBackSecondaryView();
    return (
      canManageRelationship(fromView, { predecessorId: crossLink.from.rowId, successorId: crossLink.from.rowId }) ||
      canManageRelationship(toView, { predecessorId: crossLink.to.rowId, successorId: crossLink.to.rowId })
    );
  }
  const parsed = parseRelationshipSelectionId(selectionId);
  const view = parsed.side === "secondary" ? backToBackSecondaryView() : currentView;
  const relationship = view.relationships.find((candidate) => candidate.id === parsed.relationshipId);
  return canManageRelationship(view, relationship);
}

function backToBackRowTitle(reference: BackToBackCrossLink["from"]): string {
  if (reference.side === "primary") {
    return selectedRowTitle(reference.rowId);
  }
  return secondaryRowTitle(reference.rowId);
}

function secondaryRowTitle(rowId: string): string {
  const view = backToBackSecondaryView();
  if (rowId === view.project.id) {
    return `${view.project.shortName} - ${view.project.name}`;
  }
  const line = view.lines.find((candidate) => candidate.id === rowId);
  return line ? `${line.shortName} - ${line.name}` : rowId;
}

function markerMenuButton(choice: MarkerMenuChoice, marker: CommunigramProjectViewMarker | undefined, rowId: string): string {
  const active = isActiveMarkerChoice(choice, marker);
  const className = `marker-menu-button ${active ? "active" : ""} ${choice === "NOTHING" ? "danger" : ""}`;
  return `
    <button class="${className}" type="button" role="menuitem" data-marker-menu-kind="${choice}">
      <span class="${markerMenuGlyphClass(choice, rowId)}" aria-hidden="true"></span>
      <span>${escapeHtml(markerMenuLabel(choice))}</span>
    </button>
  `;
}

function markerChoiceAllowed(
  view: CommunigramProjectView,
  rowId: string,
  marker: CommunigramProjectViewMarker | undefined,
  choice: MarkerMenuChoice,
): boolean {
  if (choice === "OWNER") {
    return canChangeMarker(view, rowId, "owner");
  }
  if (choice === "PARTICIPANT" || choice === "INFORMED") {
    return canChangeMarker(view, rowId, "participant");
  }
  return !marker || canChangeMarker(view, rowId, isOwnerMarkerKind(marker.kind) ? "owner" : "participant");
}

function isOwnerMarkerKind(kind: CommunigramMarkerKind): boolean {
  return kind === "RESPONSIBLE" || kind === "WBS_OWNER" || kind === "MILESTONE_OWNER";
}

async function commitMarkerMenuChoice(
  state: { rowId: string; columnId: string },
  choice: MarkerMenuChoice,
): Promise<void> {
  markerMenu = undefined;
  if (choice === "NOTHING") {
    if (!currentMarker(state.rowId, state.columnId)) {
      interaction = { ...interaction, selection: { type: "cell", rowId: state.rowId, columnId: state.columnId } };
      render();
      return;
    }
    await save(`marker:${state.rowId}:${state.columnId}`, () => adapter.deleteMarker(writeProjectId(state.rowId), state.rowId, state.columnId), {
      selection: { type: "cell", rowId: state.rowId, columnId: state.columnId },
    });
    return;
  }

  const kind = choice === "OWNER" ? ownerKindForRow(state.rowId) : choice;
  await save(`marker:${state.rowId}:${state.columnId}`, () => adapter.setMarker(writeProjectId(state.rowId), state.rowId, state.columnId, kind), {
    selection: { type: "marker", rowId: state.rowId, columnId: state.columnId },
  });
}

function markerMenuLabel(choice: MarkerMenuChoice): string {
  switch (choice) {
    case "OWNER":
      return "Responsible";
    case "PARTICIPANT":
      return "Participant";
    case "INFORMED":
      return "Informed";
    case "NOTHING":
      return "Nothing";
  }
}

function markerMenuGlyphClass(choice: MarkerMenuChoice, rowId: string): string {
  if (choice === "OWNER" && ownerKindForRow(rowId) === "MILESTONE_OWNER") {
    return "menu-glyph menu-diamond";
  }
  if (choice === "OWNER") {
    return "menu-glyph menu-large-dot";
  }
  if (choice === "PARTICIPANT") {
    return "menu-glyph menu-small-dot";
  }
  if (choice === "INFORMED") {
    return "menu-glyph menu-circle";
  }
  return "menu-glyph menu-empty";
}

function isActiveMarkerChoice(choice: MarkerMenuChoice, marker: CommunigramProjectViewMarker | undefined): boolean {
  if (choice === "NOTHING") {
    return !marker;
  }
  if (!marker) {
    return false;
  }
  if (choice === "OWNER") {
    return marker.kind === "RESPONSIBLE" || marker.kind === "WBS_OWNER" || marker.kind === "MILESTONE_OWNER";
  }
  return marker.kind === choice;
}

function currentMarker(rowId: string, columnId: string): CommunigramProjectViewMarker | undefined {
  return currentView.markers.find((candidate) => candidate.rowId === rowId && candidate.columnId === columnId);
}

function nextMenuIndex(key: string, currentIndex: number, length: number): number {
  if (key === "Home") {
    return 0;
  }
  if (key === "End") {
    return length - 1;
  }
  if (key === "ArrowUp") {
    return (currentIndex - 1 + length) % length;
  }
  return (currentIndex + 1) % length;
}

function inspectorHeader(kicker: string, title: string): string {
  return `
    <header class="inspector-header">
      <div>
        <div class="project-kicker">${escapeHtml(kicker)}</div>
        <h2>${escapeHtml(title)}</h2>
      </div>
      <button class="icon-button" id="close-inspector" type="button" aria-label="Close inspector">x</button>
    </header>
  `;
}

function relationshipIsDrawable(predecessorId: string, successorId: string): boolean {
  const matrix = projectCommunigramMatrix(currentView, { collapsedRowIds, collapsedColumnIds });
  return Boolean(
    currentView.relationships.some(
      (relationship) => relationship.predecessorId === predecessorId && relationship.successorId === successorId,
    ) && matrix.relationshipEndpoints({ id: "", predecessorId, successorId }),
  );
}

function existingRelationship(predecessorId: string, successorId: string): CommunigramProjectViewRelationship | undefined {
  return currentView.relationships.find(
    (relationship) => relationship.predecessorId === predecessorId && relationship.successorId === successorId,
  );
}

function isLinkingFromHere(): boolean {
  return interaction.toolMode === "relationship" || Boolean(interaction.pendingRelationshipSourceId);
}

function startLinkFromHere(rowId: string, position?: ClientPosition): void {
  if (lineById(rowId)?.type !== "task") {
    errorMessage = "Arrows start from a task or decision gate.";
    render();
    return;
  }
  if (!canManageRelationship(currentView, { predecessorId: rowId, successorId: rowId })) {
    errorMessage = "You do not have permission to add this relationship.";
    render();
    return;
  }
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  errorMessage = "";
  actionNotice = "";
  if (position) {
    selectionPeekPosition = position;
  }
  interaction = {
    ...interaction,
    toolMode: "relationship",
    selection: { type: "row", rowId },
    pendingRelationshipSourceId: rowId,
    command: undefined,
  };
  render();
}

function cancelLinkFromHere(): void {
  interaction = {
    ...interaction,
    toolMode: "select",
    pendingRelationshipSourceId: undefined,
    command: undefined,
  };
  errorMessage = "";
  render();
}

let lastActivation: { key: string; at: number } | undefined;

function isRepeatedActivation(key: string, windowMs = 450): boolean {
  const now = Date.now();
  const repeated = lastActivation?.key === key && now - lastActivation.at < windowMs;
  lastActivation = { key, at: now };
  return repeated;
}

function handleHit(hit: Parameters<typeof applyMatrixHit>[1], position?: ClientPosition): void {
  const repeatKey =
    hit.type === "row"
      ? `row:${hit.rowId}`
      : hit.type === "cell" || hit.type === "marker"
        ? `cell:${hit.rowId}:${hit.columnId}`
        : undefined;
  if (repeatKey && isRepeatedActivation(repeatKey) && interaction.toolMode === "select" && !isLinkingFromHere()) {
    if (hit.type === "row") {
      openRowDetailsEditor(hit.rowId, position ?? selectionPeekPosition ?? defaultPeekPosition());
      return;
    }
    if (hit.type === "cell" || hit.type === "marker") {
      showMarkerMenu(hit.rowId, hit.columnId, position ?? selectionPeekPosition ?? defaultPeekPosition());
      return;
    }
  }

  const next = applyMatrixHit(interaction, hit);
  navigationFocus = undefined;
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  if (position) {
    selectionPeekPosition = position;
  }
  interaction = next;
  errorMessage = "";
  actionNotice = "";
  revealSelectionPeek();
  render();
  if (next.command) {
    void executeCommand(next.command);
  }
}

function handleRelationshipDrag(predecessorRowId: string, successorRowId: string): void {
  if (!canManageRelationship(currentView, { predecessorId: predecessorRowId, successorId: successorRowId })) {
    errorMessage = "You do not have permission to add this relationship.";
    render();
    return;
  }
  const next = applyRelationshipDrag(interaction, predecessorRowId, successorRowId);
  navigationFocus = undefined;
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  selectionPeekPosition = undefined;
  interaction = next;
  errorMessage = "";
  render();
  if (next.command) {
    void executeCommand(next.command);
  }
}

async function executeCommand(command: InteractionCommand): Promise<void> {
  switch (command.type) {
    case "setMarker": {
      const kind = command.kind === "RESPONSIBLE" ? ownerKindForRow(command.rowId) : command.kind;
      if (!canChangeMarker(currentView, command.rowId, isOwnerMarkerKind(kind) ? "owner" : "participant")) {
        errorMessage = "You do not have permission to change this marker.";
        render();
        return;
      }
      await save(
        `marker:${command.rowId}:${command.columnId}`,
        () => adapter.setMarker(writeProjectId(command.rowId), command.rowId, command.columnId, kind),
        { selection: { type: "marker", rowId: command.rowId, columnId: command.columnId } },
      );
      break;
    }
    case "createRelationship": {
      if (command.predecessorId === command.successorId) {
        errorMessage = "Choose a different row to finish the arrow.";
        render();
        return;
      }
      if (lineById(command.successorId)?.type !== "task" && !lineById(command.successorId)?.milestone) {
        errorMessage = "Arrows connect tasks and decision gates.";
        render();
        return;
      }
      if (existingRelationship(command.predecessorId, command.successorId)) {
        errorMessage = "This arrow already exists.";
        render();
        return;
      }
      if (!canManageRelationship(currentView, { predecessorId: command.predecessorId, successorId: command.successorId })) {
        errorMessage = "You do not have permission to add this relationship.";
        render();
        return;
      }
      await save(
        `relationship:${command.predecessorId}:${command.successorId}`,
        () => adapter.createRelationship(writeProjectId(command.predecessorId), command.predecessorId, command.successorId),
        { selection: { type: "none" } },
      );
      if (!errorMessage) {
        interaction = {
          ...interaction,
          toolMode: "select",
          pendingRelationshipSourceId: undefined,
          command: undefined,
        };
        if (!relationshipIsDrawable(command.predecessorId, command.successorId)) {
          actionNotice = "Arrow added. Give both rows an owner marker to see it on the matrix.";
        }
      }
      break;
    }
    case "createLine":
      if (!canCreateLine(currentView, command.parentId, command.lineType)) {
        errorMessage = "You do not have permission to create this kind of row here.";
        render();
        return;
      }
      await save(
        `line:${command.parentId}`,
        () => adapter.createLine(writeProjectId(command.parentId), {
          type: command.lineType,
          parentId: parentIdForNewLine(command.parentId, command.lineType),
        }),
        { selection: { type: "row", rowId: command.parentId } },
      );
      break;
  }
}

async function save(
  key: string,
  operation: () => Promise<CommunigramProjectView>,
  options: { selection?: MatrixSelection } = {},
): Promise<void> {
  savingKey = key;
  markerMenu = undefined;
  actionMenu = undefined;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await operation());
    invalidateProjectActivities(selectedProjectId);
    if (isMyWorkWorkspace()) {
      for (const projectId of myWorkProjectIds(currentView)) {
        invalidateProjectActivities(projectId);
      }
    }
    if (options.selection) {
      interaction = { ...interaction, selection: options.selection, command: undefined };
    }
  } catch (error) {
    errorMessage = messageFromError(error);
    interaction = { ...interaction, command: undefined };
  } finally {
    savingKey = undefined;
    render();
  }
}

async function saveSecondary(
  key: string,
  operation: () => Promise<CommunigramProjectView>,
  options: { selection?: MatrixSelection } = {},
): Promise<void> {
  savingKey = key;
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  errorMessage = "";
  render();
  try {
    secondaryView = await operation();
    invalidateProjectActivities(selectedSecondaryProjectId);
    if (options.selection) {
      interaction = { ...interaction, selection: options.selection, command: undefined };
    }
  } catch (error) {
    errorMessage = messageFromError(error);
    interaction = { ...interaction, command: undefined };
  } finally {
    savingKey = undefined;
    render();
  }
}

async function saveCrossProjectRelationship(link: BackToBackCrossLink): Promise<void> {
  if (!adapter.createCrossProjectRelationship) {
    deletedBackToBackCrossLinkIds.delete(link.id);
    userBackToBackCrossLinks = [...userBackToBackCrossLinks.filter((candidate) => candidate.id !== link.id), link];
    interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined, command: undefined };
    render();
    return;
  }
  savingKey = `cross-relationship:${link.id}`;
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  selectionPeekPosition = undefined;
  errorMessage = "";
  render();
  try {
    const result = await adapter.createCrossProjectRelationship(link.from.rowId, link.to.rowId);
    const persistedLink = {
      ...link,
      id: `sicpari-cross-${result.id}`,
      relationshipId: result.id,
    };
    deletedBackToBackCrossLinkIds.delete(persistedLink.id);
    userBackToBackCrossLinks = [
      ...userBackToBackCrossLinks.filter((candidate) => candidate.id !== link.id && candidate.id !== persistedLink.id),
      persistedLink,
    ];
    currentView = await loadWorkspaceView(selectedProjectId);
    invalidateProjectActivities(selectedProjectId);
    if (selectedSecondaryProjectId) {
      secondaryView = await adapter.loadProjectView(selectedSecondaryProjectId);
      invalidateProjectActivities(selectedSecondaryProjectId);
    }
    interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined, command: undefined };
  } catch (error) {
    errorMessage = messageFromError(error);
    interaction = { ...interaction, command: undefined };
  } finally {
    savingKey = undefined;
    render();
  }
}

async function deleteCrossProjectRelationship(link: BackToBackCrossLink): Promise<void> {
  if (!link.relationshipId || !adapter.deleteCrossProjectRelationship) {
    userBackToBackCrossLinks = userBackToBackCrossLinks.filter((candidate) => candidate.id !== link.id);
    deletedBackToBackCrossLinkIds.add(link.id);
    interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined, command: undefined };
    render();
    return;
  }
  savingKey = `cross-relationship:${link.relationshipId}`;
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  selectionPeekPosition = undefined;
  errorMessage = "";
  render();
  try {
    await adapter.deleteCrossProjectRelationship(link.relationshipId);
    userBackToBackCrossLinks = userBackToBackCrossLinks.filter((candidate) => candidate.id !== link.id);
    deletedBackToBackCrossLinkIds.add(link.id);
    currentView = await loadWorkspaceView(selectedProjectId);
    invalidateProjectActivities(selectedProjectId);
    if (selectedSecondaryProjectId) {
      secondaryView = await adapter.loadProjectView(selectedSecondaryProjectId);
      invalidateProjectActivities(selectedSecondaryProjectId);
    }
    interaction = { ...interaction, selection: { type: "none" }, pendingRelationshipSourceId: undefined, command: undefined };
  } catch (error) {
    errorMessage = messageFromError(error);
    interaction = { ...interaction, command: undefined };
  } finally {
    savingKey = undefined;
    render();
  }
}

async function loadBackToBackSecondaryProject(
  primaryProjectId: string,
  preferredSecondaryProjectId = selectedSecondaryProjectId,
): Promise<void> {
  if (!backToBackMode) {
    selectedSecondaryProjectId = undefined;
    secondaryView = undefined;
    return;
  }
  const resolved = resolveBackToBackProjectIds(projects, primaryProjectId, preferredSecondaryProjectId);
  selectedSecondaryProjectId = resolved.secondaryProjectId;
  secondaryView = selectedSecondaryProjectId ? await adapter.loadProjectView(selectedSecondaryProjectId) : undefined;
  invalidateProjectActivities(selectedSecondaryProjectId);
}

async function loadEnterpriseTrees(): Promise<void> {
  if (enterpriseLoading) {
    return;
  }
  enterpriseLoading = true;
  try {
    enterpriseTrees = await adapter.loadEnterprise();
  } catch (error) {
    if (!enterpriseTrees) {
      enterpriseTrees = { resources: [], roles: [], accessGroups: [], calendars: [], users: [], projectProfiles: [] };
    }
    errorMessage = messageFromError(error);
  } finally {
    enterpriseLoading = false;
    render();
  }
}

async function createWorkspaceProject(shortName: string, name: string, templateId = ""): Promise<void> {
  const code = shortName.trim();
  const title = name.trim();
  if (!code || !title) {
    errorMessage = "A new project needs a short name and a name.";
    render();
    return;
  }
  savingKey = "project-create";
  errorMessage = "";
  render();
  try {
    const created = await adapter.createProject({
      shortName: code,
      name: title,
      templateId: templateId.trim() || undefined,
    });
    projects = await adapter.loadProjects();
    newProjectOpen = false;
    infoMessage = templateId.trim()
      ? `Created ${created.shortName} from the selected template.`
      : `Created ${created.shortName}.`;
    await selectProject(created.id);
  } catch (error) {
    errorMessage = messageFromError(error);
    savingKey = undefined;
    render();
  }
}

async function copyWorkspaceProject(projectId: string): Promise<void> {
  const source = projects.find((project) => project.id === projectId);
  if (!source || !adapter.copyProject) {
    errorMessage = "This project cannot be copied here.";
    render();
    return;
  }
  const suggestedCode = `${(source.shortName || "PRJ").slice(0, 28)}-C`;
  const code = window.prompt("Short name for the copy", suggestedCode)?.trim();
  if (!code) {
    return;
  }
  const title = window.prompt("Name for the copy", `Copy of ${source.name || source.shortName}`)?.trim();
  if (!title) {
    return;
  }
  savingKey = "project-copy";
  errorMessage = "";
  render();
  try {
    const created = await adapter.copyProject(projectId, { shortName: code, name: title });
    projects = await adapter.loadProjects();
    infoMessage = `Copied ${source.shortName} to ${created.shortName}.`;
    await selectProject(created.id);
  } catch (error) {
    errorMessage = messageFromError(error);
    savingKey = undefined;
    render();
  }
}

async function deleteWorkspaceProject(projectId: string): Promise<void> {
  const source = projects.find((project) => project.id === projectId);
  if (!source || !adapter.deleteProject) {
    errorMessage = "This project cannot be deleted here.";
    render();
    return;
  }
  if (projects.length <= 1) {
    errorMessage = "The last project cannot be deleted.";
    render();
    return;
  }
  if (!window.confirm(`Delete ${source.shortName || source.name}? This cannot be undone.`)) {
    return;
  }
  savingKey = "project-delete";
  errorMessage = "";
  render();
  try {
    const result = await adapter.deleteProject(projectId);
    projects = result.projects;
    infoMessage = `Deleted ${source.shortName}.`;
    const nextId = projects[0]?.id;
    if (nextId) {
      await selectProject(nextId);
    }
  } catch (error) {
    errorMessage = messageFromError(error);
    savingKey = undefined;
    render();
  }
}

async function createEnterpriseItem(request: CreateEnterpriseActorRequest): Promise<void> {
  const name = request.name.trim();
  if (!name && !(enterpriseSection === "users" && enterpriseEditId)) {
    errorMessage = "Give the new item a name.";
    render();
    return;
  }
  savingKey = "enterprise-create";
  errorMessage = "";
  enterpriseOpen = true;
  render();
  try {
    const payload = {
      shortName: request.shortName?.trim() || undefined,
      name,
      parentId: request.parentId?.trim() || undefined,
    };
    if (enterpriseSection === "users") {
      if (enterpriseEditId) {
        enterpriseTrees = await adapter.linkUserResource(enterpriseEditId, request.resourceId?.trim() || "");
        infoMessage = "User resource link saved.";
      } else {
        const result = await adapter.createUser({
          name,
          resourceId: request.resourceId?.trim() || undefined,
        });
        enterpriseTrees = result.trees;
        infoMessage = "User added.";
      }
      currentView = await loadWorkspaceView(selectedProjectId);
      enterpriseEditId = "";
      return;
    }
    if (enterpriseEditId) {
      enterpriseTrees =
        enterpriseSection === "calendars"
          ? await adapter.updateCalendar(enterpriseEditId, { name, hours: request.hours })
          : enterpriseSection === "groups"
            ? await adapter.updateAccessGroup(enterpriseEditId, { name, parentId: payload.parentId })
            : enterpriseSection === "roles"
              ? await adapter.updateRole(enterpriseEditId, payload)
              : await adapter.updateResource(enterpriseEditId, {
                  ...payload,
                  calendarId: request.calendarId?.trim() || "",
                });
      infoMessage = "Enterprise item updated.";
    } else {
      const result =
        enterpriseSection === "calendars"
          ? await adapter.createCalendar({ name })
          : enterpriseSection === "groups"
            ? await adapter.createAccessGroup({ name, parentId: payload.parentId })
            : enterpriseSection === "roles"
              ? await adapter.createRole(payload)
              : await adapter.createResource(payload);
      enterpriseTrees = result.trees;
      infoMessage =
        enterpriseSection === "calendars"
          ? "Calendar added."
          : enterpriseSection === "groups"
            ? "Access group added."
            : enterpriseSection === "roles"
              ? "Role added. Assign it from a row's Resources tab to show the column."
              : "Resource added. Assign it from a row's Resources tab to show the column.";
    }
    currentView = await loadWorkspaceView(selectedProjectId);
    enterpriseEditId = "";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function saveAccessGroupMember(groupId: string, userId: string, profileId: string): Promise<void> {
  if (!groupId || !userId) {
    errorMessage = "Choose a user and an access group.";
    render();
    return;
  }
  savingKey = "enterprise-member";
  errorMessage = "";
  enterpriseOpen = true;
  render();
  try {
    enterpriseTrees = await adapter.addAccessGroupMember(groupId, {
      userId,
      profileId: profileId.trim() || undefined,
    });
    currentView = await loadWorkspaceView(selectedProjectId);
    infoMessage = "Access-group member added.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function updateAccessGroupMemberProfile(groupId: string, userId: string, profileId: string): Promise<void> {
  if (!groupId || !userId || !profileId) {
    return;
  }
  savingKey = "enterprise-member";
  errorMessage = "";
  enterpriseOpen = true;
  render();
  try {
    enterpriseTrees = await adapter.updateAccessGroupMember(groupId, userId, { profileId });
    currentView = await loadWorkspaceView(selectedProjectId);
    infoMessage = "Security profile updated.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function removeAccessGroupMember(groupId: string, userId: string): Promise<void> {
  savingKey = "enterprise-member";
  errorMessage = "";
  enterpriseOpen = true;
  render();
  try {
    enterpriseTrees = await adapter.removeAccessGroupMember(groupId, userId);
    currentView = await loadWorkspaceView(selectedProjectId);
    infoMessage = "Access-group member removed.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function deleteEnterpriseItem(id: string, replacementId = ""): Promise<void> {
  savingKey = `enterprise-delete:${id}`;
  errorMessage = "";
  enterpriseOpen = true;
  render();
  try {
    enterpriseTrees =
      enterpriseSection === "calendars"
        ? await adapter.deleteCalendar(id, replacementId || undefined)
        : enterpriseSection === "groups"
          ? await adapter.deleteAccessGroup(id)
          : id.startsWith("role:")
            ? await adapter.deleteRole(id)
            : await adapter.deleteResource(id);
    currentView = await loadWorkspaceView(selectedProjectId);
    enterpriseEditId = "";
    infoMessage = "Enterprise item deleted.";
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function isMyWorkWorkspace(): boolean {
  return isMyWorkProjectId(selectedProjectId) || isMyWorkProjectId(currentView.project.id);
}

function writeProjectId(rowId?: string): string {
  if (!isMyWorkWorkspace()) return selectedProjectId;
  return projectIdForRow(currentView, rowId) || selectedProjectId;
}

async function loadWorkspaceView(projectId: string): Promise<CommunigramProjectView> {
  const view = await adapter.loadProjectView(projectId);
  return isMyWorkProjectId(projectId) ? personalCommunigram(view) : view;
}

async function adoptWorkspaceView(view: CommunigramProjectView): Promise<CommunigramProjectView> {
  if (!isMyWorkWorkspace()) return view;
  return loadWorkspaceView(MY_WORK_PROJECT_ID);
}

async function selectProject(projectId: string): Promise<void> {
  saveMatrixViewPreferences();
  savingKey = "project";
  ganttSimulation = undefined;
  navigationFocus = undefined;
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  selectionPeekPosition = undefined;
  ganttHorizontalScroll = undefined;
  ganttZoom = 1;
  ganttFit = false;
  workloadHorizontalScroll = undefined;
  progressHorizontalScroll = undefined;
  schedulerNotice = "";
  errorMessage = "";
  render();
  try {
    selectedProjectId = projectId;
    currentView = await loadWorkspaceView(projectId);
    invalidateProjectActivities(projectId);
    if (!isMyWorkProjectId(projectId)) {
      await loadBackToBackSecondaryProject(projectId);
    }
    collapsedRowIds.clear();
    collapsedColumnIds.clear();
    secondaryCollapsedRowIds.clear();
    secondaryCollapsedColumnIds.clear();
    hiddenColumnIds.clear();
    secondaryHiddenColumnIds.clear();
    matrixRowScope = "all";
    restoreMatrixViewPreferences();
    backToBackInitialScrollApplied = false;
    userBackToBackCrossLinks = [];
    deletedBackToBackCrossLinkIds.clear();
    interaction = initialInteractionState();
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function reloadCurrentProject(): Promise<void> {
  savingKey = "reload";
  ganttSimulation = undefined;
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  errorMessage = "";
  render();
  try {
    projects = await adapter.loadProjects();
    currentView = await loadWorkspaceView(selectedProjectId);
    invalidateProjectActivities(selectedProjectId);
    if (!isMyWorkWorkspace()) {
      await loadBackToBackSecondaryProject(selectedProjectId);
    }
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function openLiveSession(input: Omit<CommunigramSessionHeaders, "sessionId">): Promise<void> {
  saveMatrixViewPreferences();
  savingKey = "session";
  ganttSimulation = undefined;
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  selectionPeekPosition = undefined;
  ganttHorizontalScroll = undefined;
  ganttZoom = 1;
  ganttFit = false;
  workloadHorizontalScroll = undefined;
  progressHorizontalScroll = undefined;
  schedulerNotice = "";
  errorMessage = "";
  render();
  try {
    const session = await loginWithApiLog(input);
    liveSession = session;
    storeSession(session);
    adapter = createLiveAdapter(session);
    infoMessage = "Live server mode";
    projects = await adapter.loadProjects();
    enterpriseTrees = undefined;
    await loadEnterpriseTrees();
    const resolvedProjectIds = resolveBackToBackProjectIds(projects, undefined, undefined);
    selectedProjectId = backToBackMode
      ? resolvedProjectIds.primaryProjectId || projects[0]?.id || currentView.project.id
      : MY_WORK_PROJECT_ID;
    currentView = await loadWorkspaceView(selectedProjectId);
    invalidateProjectActivities(selectedProjectId);
    selectedSecondaryProjectId = backToBackMode ? resolvedProjectIds.secondaryProjectId : undefined;
    secondaryView = selectedSecondaryProjectId ? await adapter.loadProjectView(selectedSecondaryProjectId) : undefined;
    invalidateProjectActivities(selectedSecondaryProjectId);
    collapsedRowIds.clear();
    collapsedColumnIds.clear();
    secondaryCollapsedRowIds.clear();
    secondaryCollapsedColumnIds.clear();
    hiddenColumnIds.clear();
    secondaryHiddenColumnIds.clear();
    matrixRowScope = "all";
    restoreMatrixViewPreferences();
    backToBackInitialScrollApplied = false;
    userBackToBackCrossLinks = [];
    deletedBackToBackCrossLinkIds.clear();
    interaction = initialInteractionState();
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function createLiveAdapter(session: CommunigramSessionHeaders): CommunigramBrowserApi {
  return new CommunigramBrowserApi({
    baseUrl: `${apiRequestBase(session.clientBaseUrl)}/browser-api`,
    session,
    renewSession: async (expiredSession) => loginWithApiLog(liveSessionInput(expiredSession)),
    onSessionRenewed: (renewedSession) => {
      liveSession = renewedSession;
      storeSession(renewedSession);
      infoMessage = "Live server mode";
    },
  });
}

async function loginWithApiLog(input: Omit<CommunigramSessionHeaders, "sessionId">): Promise<CommunigramSessionHeaders> {
  const query = new URLSearchParams({
    userId: input.userId,
    dbName: input.database,
    format: "properties",
  });
  const response = await fetch(`${apiRequestBase(input.clientBaseUrl)}/api_log?${query.toString()}`);
  if (!response.ok) {
    throw new Error(`Session check failed: ${response.status} ${response.statusText}`);
  }
  const body = await response.text();
  const properties = new Map(
    body
      .split(/\r?\n/)
      .map((line) => line.split("="))
      .filter(([key, value]) => key && value)
      .map(([key, value]) => [key.trim(), value.trim()] as const),
  );
  const sessionId = properties.get("SESSION_ID");
  const userId = properties.get("USER_ID") ?? input.userId;
  if (!sessionId) {
    throw new Error("Session check did not return a session id.");
  }
  return { ...input, sessionId, userId };
}

function matrixProjection(): CommunigramMatrixProjection {
  return projectCommunigramMatrix(displayedPrimaryView(), { collapsedRowIds, collapsedColumnIds });
}

function displayedPrimaryView(): CommunigramProjectView {
  return matrixView(currentView, { rowScope: matrixRowScope, hiddenColumnIds });
}

function displayedSecondaryView(): CommunigramProjectView {
  return matrixView(backToBackSecondaryView(), {
    rowScope: matrixRowScope,
    hiddenColumnIds: secondaryHiddenColumnIds,
  });
}

function saveMatrixViewPreferences(): void {
  writeMatrixViewPreferences(localStorage, selectedProjectId, currentPrimaryMatrixPreferences());
  if (backToBackMode && selectedSecondaryProjectId) {
    writeMatrixViewPreferences(localStorage, selectedSecondaryProjectId, currentSecondaryMatrixPreferences());
  }
}

function currentPrimaryMatrixPreferences(): StoredMatrixViewPreferences {
  return {
    rowScope: matrixRowScope,
    hiddenColumnIds: [...hiddenColumnIds],
    collapsedRowIds: [...collapsedRowIds],
    collapsedColumnIds: [...collapsedColumnIds],
  };
}

function currentSecondaryMatrixPreferences(): StoredMatrixViewPreferences {
  return {
    rowScope: matrixRowScope,
    hiddenColumnIds: [...secondaryHiddenColumnIds],
    collapsedRowIds: [...secondaryCollapsedRowIds],
    collapsedColumnIds: [...secondaryCollapsedColumnIds],
  };
}

function restoreMatrixViewPreferences(): void {
  const primary = readMatrixViewPreferences(localStorage, selectedProjectId);
  applyPrimaryMatrixPreferences(primary);

  secondaryHiddenColumnIds.clear();
  secondaryCollapsedRowIds.clear();
  secondaryCollapsedColumnIds.clear();
  if (backToBackMode && selectedSecondaryProjectId) {
    const view = backToBackSecondaryView();
    const secondary = readMatrixViewPreferences(localStorage, selectedSecondaryProjectId);
    applySecondaryMatrixPreferences(secondary, view);
  }
  applyMyWorkColumnOverview();
}

function applyMyWorkColumnOverview(): void {
  if (!isMyWorkWorkspace()) return;
  replaceSetValues(collapsedColumnIds, personalCollapsedColumnIds(currentView));
}

function applyPrimaryMatrixPreferences(preferences: StoredMatrixViewPreferences): void {
  matrixRowScope = preferences.rowScope === "my-work" && !currentView.currentUserColumnId ? "all" : preferences.rowScope;
  replaceSetValues(hiddenColumnIds, validIds(preferences.hiddenColumnIds, currentView.columns.map((column) => column.id)));
  replaceSetValues(collapsedRowIds, validIds(preferences.collapsedRowIds, [currentView.project.id, ...currentView.lines.map((line) => line.id)]));
  replaceSetValues(collapsedColumnIds, validIds(preferences.collapsedColumnIds, currentView.columns.map((column) => column.id)));
}

function applySecondaryMatrixPreferences(
  preferences: StoredMatrixViewPreferences,
  view: CommunigramProjectView = backToBackSecondaryView(),
): void {
  replaceSetValues(secondaryHiddenColumnIds, validIds(preferences.hiddenColumnIds, view.columns.map((column) => column.id)));
  replaceSetValues(secondaryCollapsedRowIds, validIds(preferences.collapsedRowIds, [view.project.id, ...view.lines.map((line) => line.id)]));
  replaceSetValues(secondaryCollapsedColumnIds, validIds(preferences.collapsedColumnIds, view.columns.map((column) => column.id)));
}

function validIds(values: readonly string[], available: readonly string[]): string[] {
  const availableIds = new Set(available);
  return values.filter((value) => availableIds.has(value));
}

function backToBackSecondaryView(): CommunigramProjectView {
  return secondaryView ?? createBackToBackPartnerProjectView(currentView);
}

function usesGeneratedBackToBackPartner(): boolean {
  return !secondaryView;
}

function secondaryMatrixHandlers(): SvgMatrixHandlers {
  return {
    toggleRow(rowId) {
      navigationFocus = undefined;
      toggleSetValue(secondaryCollapsedRowIds, rowId);
      saveMatrixViewPreferences();
      render();
    },
    toggleColumn(columnId) {
      navigationFocus = undefined;
      toggleSetValue(secondaryCollapsedColumnIds, columnId);
      saveMatrixViewPreferences();
      render();
    },
    selectRow() {
      selectionPeekPosition = undefined;
    },
    selectColumn() {
      selectionPeekPosition = undefined;
    },
    selectCell() {
      selectionPeekPosition = undefined;
    },
    selectMarker() {
      selectionPeekPosition = undefined;
    },
    selectRelationship(relationshipId, position) {
      handleHit({ type: "relationship", relationshipId: relationshipSelectionId("secondary", relationshipId) }, position);
    },
    createRelationship(predecessorRowId, successorRowId, context) {
      handleBackToBackOrPrimaryRelationshipDrag(predecessorRowId, successorRowId, context);
    },
    openContextMenu(target, position) {
      if (target.type === "relationship") {
        showActionMenu({ type: "relationship", relationshipId: relationshipSelectionId("secondary", target.relationshipId) }, position);
      }
    },
  };
}

function currentBackToBackCrossLinks(): BackToBackCrossLink[] {
  if (!backToBackMode) {
    return [];
  }
  const rightView = backToBackSecondaryView();
  return visibleBackToBackCrossLinks(
    builtInBackToBackCrossLinks(projectCommunigramMatrix(currentView), projectCommunigramMatrix(rightView)),
    userBackToBackCrossLinks,
    deletedBackToBackCrossLinkIds,
  );
}

function builtInBackToBackCrossLinks(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
): BackToBackCrossLink[] {
  if (sicpariMode) {
    return sicpariLiveCrossLinks ?? sicpariCrossLinks;
  }
  return usesGeneratedBackToBackPartner() ? defaultBackToBackCrossLinks(primaryMatrix, secondaryMatrix) : [];
}

function crossLinkById(relationshipId: string): BackToBackCrossLink | undefined {
  return currentBackToBackCrossLinks().find((link) => link.id === relationshipId);
}

function isBackToBackCrossLinkId(relationshipId: string | undefined): boolean {
  return Boolean(relationshipId && crossLinkById(relationshipId));
}

function handleBackToBackOrPrimaryRelationshipDrag(
  predecessorRowId: string,
  successorRowId: string,
  context?: BackToBackRelationshipDragContext,
): void {
  if (backToBackMode) {
    const rightView = backToBackSecondaryView();
    const primaryMatrix = matrixProjection();
    const secondaryMatrix = projectCommunigramMatrix(rightView, {
      collapsedRowIds: secondaryCollapsedRowIds,
      collapsedColumnIds: secondaryCollapsedColumnIds,
    });
    const dragTarget = resolveBackToBackRelationshipDrag(
      new Set(primaryMatrix.rows.map((row) => row.id)),
      new Set(secondaryMatrix.rows.map((row) => row.id)),
      predecessorRowId,
      successorRowId,
      context,
    );
    if (dragTarget.type === "cross") {
      const crossLink = backToBackCrossLinkFromRowReferences(
        primaryMatrix,
        secondaryMatrix,
        { rowId: predecessorRowId, side: dragTarget.sourceSide },
        { rowId: successorRowId, side: dragTarget.targetSide },
      );
      if (!crossLink) {
        return;
      }
      const fromView = crossLink.from.side === "primary" ? currentView : rightView;
      const toView = crossLink.to.side === "primary" ? currentView : rightView;
      const canEditCrossLink =
        canManageRelationship(fromView, { predecessorId: crossLink.from.rowId, successorId: crossLink.from.rowId }) ||
        canManageRelationship(toView, { predecessorId: crossLink.to.rowId, successorId: crossLink.to.rowId });
      if (!canEditCrossLink) {
        errorMessage = "You do not have permission to add this cross-project relationship.";
        render();
        return;
      }
      markerMenu = undefined;
      actionMenu = undefined;
      rowEditor = undefined;
      selectionPeekPosition = undefined;
      void saveCrossProjectRelationship(crossLink);
      return;
    }
    if (dragTarget.type === "secondary") {
      if (!selectedSecondaryProjectId || !secondaryView) {
        errorMessage = "Open a second live project before saving right-side arrows.";
        render();
        return;
      }
      const secondaryProjectId = selectedSecondaryProjectId;
      if (!canManageRelationship(rightView, { predecessorId: predecessorRowId, successorId: successorRowId })) {
        errorMessage = "You do not have permission to add this right-side relationship.";
        render();
        return;
      }
      void saveSecondary(
        `secondary-relationship:${predecessorRowId}:${successorRowId}`,
        () => adapter.createRelationship(secondaryProjectId, predecessorRowId, successorRowId),
        { selection: { type: "none" } },
      );
      return;
    }
    if (dragTarget.type === "unknown") {
      return;
    }
  }
  handleRelationshipDrag(predecessorRowId, successorRowId);
}

function centerBackToBackSeamOnFirstRender(
  primaryMatrix: CommunigramMatrixProjection,
  secondaryMatrix: CommunigramMatrixProjection,
): void {
  if (backToBackInitialScrollApplied || matrixScroll.scrollLeft > 0) {
    return;
  }
  const layout = backToBackStageLayout(primaryMatrix, secondaryMatrix);
  backToBackInitialScrollApplied = true;
  requestAnimationFrame(() => {
    matrixScroll.scrollLeft = Math.max(0, layout.primaryWidth - 96);
  });
}

function selectedRowTitle(rowId: string): string {
  if (rowId === currentView.project.id) {
    return `${currentView.project.shortName} - ${currentView.project.name}`;
  }
  const line = lineById(rowId);
  if (!line) {
    return rowId;
  }
  return `${line.shortName} - ${line.name}`;
}

function columnTitle(columnId: string): string {
  return currentView.columns.find((column) => column.id === columnId)?.label ?? columnId;
}

function lineById(rowId: string): CommunigramProjectViewLine | undefined {
  return currentView.lines.find((candidate) => candidate.id === rowId);
}

function editorLineById(rowId: string): CommunigramProjectViewLine | undefined {
  if (rowId !== currentView.project.id) {
    return lineById(rowId);
  }
  return {
    type: "project",
    id: currentView.project.id,
    parentId: "",
    shortName: currentView.project.shortName,
    name: currentView.project.name,
    status: currentView.project.status ?? "ACTIVE",
    trafficLight: currentView.project.trafficLight ?? "",
    deliverable: currentView.project.deliverable ?? "",
    requirement: currentView.project.requirement ?? "",
    accessGroupId: currentView.project.accessGroupId,
    duration: 0,
    critical: false,
    milestone: false,
    sequenceNumber: 0,
  };
}

function ownerKindForRow(rowId: string): CommunigramMarkerKind {
  if (rowId === currentView.project.id) {
    return "WBS_OWNER";
  }
  const line = lineById(rowId);
  if (line?.type === "wbs") {
    return "WBS_OWNER";
  }
  if (line?.milestone) {
    return "MILESTONE_OWNER";
  }
  return "RESPONSIBLE";
}

async function createChildLine(
  parentRowId: string,
  lineType: "wbs" | "task" | "milestone",
  position: ClientPosition,
): Promise<void> {
  const parentId = parentIdForNewLine(parentRowId, lineType);
  if (!canCreateLine(currentView, parentRowId, lineType) && !canCreateLine(currentView, parentId, lineType)) {
    errorMessage = "You do not have permission to create this kind of row here.";
    render();
    return;
  }
  const before = new Set(currentView.lines.map((line) => line.id));
  const names = defaultCreatedLineNames(lineType);
  savingKey = `line-create:${parentId}`;
  markerMenu = undefined;
  actionMenu = undefined;
  errorMessage = "";
  render();
  try {
    currentView = await adoptWorkspaceView(await adapter.createLine(writeProjectId(parentId), {
      type: lineType,
      parentId,
      shortName: names.shortName,
      name: names.name,
    }));
    invalidateProjectActivities(selectedProjectId);
    let created = currentView.lines.find(
      (line) => !before.has(line.id) && createdLineMatchesType(line, lineType),
    );
    if (created && currentView.currentUserColumnId && (lineType === "task" || lineType === "milestone")) {
      try {
        currentView = await adoptWorkspaceView(await adapter.setMarker(
          writeProjectId(created.id),
          created.id,
          currentView.currentUserColumnId,
          lineType === "milestone" ? "MILESTONE_OWNER" : "RESPONSIBLE",
        ));
        created = currentView.lines.find((line) => line.id === created?.id) ?? created;
      } catch {
        // The row is still usable without an automatic owner marker.
      }
    }
    if (created) {
      rowEditor = { rowId: created.id, x: position.x, y: position.y, section: "details" };
      interaction = { ...interaction, selection: { type: "row", rowId: created.id }, command: undefined };
      infoMessage = `${names.name} added. Give it a name and save.`;
    } else {
      interaction = { ...interaction, selection: { type: "row", rowId: parentRowId }, command: undefined };
      infoMessage = `${names.name} added.`;
    }
  } catch (error) {
    errorMessage = messageFromError(error);
    interaction = { ...interaction, command: undefined };
  } finally {
    savingKey = undefined;
    render();
  }
}

function defaultCreatedLineNames(lineType: "wbs" | "task" | "milestone"): { shortName: string; name: string } {
  if (lineType === "wbs") {
    return { shortName: "WBS", name: "New WBS" };
  }
  if (lineType === "milestone") {
    return { shortName: "MS", name: "New decision gate" };
  }
  return { shortName: "TASK", name: "New task" };
}

function createdLineMatchesType(line: CommunigramProjectViewLine, lineType: "wbs" | "task" | "milestone"): boolean {
  if (lineType === "wbs") {
    return line.type === "wbs";
  }
  if (lineType === "milestone") {
    return line.type === "task" && Boolean(line.milestone);
  }
  return line.type === "task" && !line.milestone;
}

function parentIdForNewLine(rowId: string, lineType: "wbs" | "task" | "milestone"): string {
  if (rowId === currentView.project.id) {
    return currentView.project.id;
  }
  const line = lineById(rowId);
  if (!line) {
    return currentView.project.id;
  }
  if (line.type === "wbs") {
    return line.id;
  }
  if (lineType === "wbs") {
    return line.parentId || currentView.project.id;
  }
  return line.parentId || currentView.project.id;
}

function rowIdFromSelection(selection: MatrixSelection): string | undefined {
  switch (selection.type) {
    case "row":
    case "cell":
    case "marker":
      return selection.rowId;
    default:
      return undefined;
  }
}

function columnIdFromSelection(selection: MatrixSelection): string | undefined {
  switch (selection.type) {
    case "column":
      return selection.columnId;
    case "cell":
    case "marker":
      return selection.columnId;
    default:
      return undefined;
  }
}

function cellFromSelection(selection: MatrixSelection): { rowId: string; columnId: string } | undefined {
  return selection.type === "cell" ? { rowId: selection.rowId, columnId: selection.columnId } : undefined;
}

function markerFromSelection(selection: MatrixSelection): { rowId: string; columnId: string } | undefined {
  return selection.type === "marker" ? { rowId: selection.rowId, columnId: selection.columnId } : undefined;
}

function toggleSetValue(set: Set<string>, value: string): void {
  if (set.has(value)) {
    set.delete(value);
  } else {
    set.add(value);
  }
}

function mustQuery<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing required element: ${selector}`);
  }
  return element;
}

function mustQueryIn<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing required element: ${selector}`);
  }
  return element;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "\"":
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}

function numericFormValue(value: FormDataEntryValue | null): number | undefined {
  const parsed = Number(String(value ?? "").trim());
  return Number.isFinite(parsed) ? parsed : undefined;
}

function formatWorkloadNumber(value: number | undefined): string {
  const normalized = typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : 0;
  return String(Math.round(normalized * 100) / 100);
}

function formatWorkloadHours(value: number | undefined): string {
  return `${formatWorkloadNumber(value)}h`;
}

function formatProgressPercent(value: number): string {
  return `${Math.round(value)}%`;
}

function formatSignedProgressPercent(value: number): string {
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

function progressVarianceClass(value: number): string {
  if (value < -0.5) return "behind";
  if (value > 0.5) return "ahead";
  return "on-plan";
}

function messageFromError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function resolveActivityExperiment(search: string): boolean {
  const query = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  return query.get("activity") === "1" || (query.get("ui") ?? "").includes("activity-hum");
}

function resolveActivityAnimationVariant(search: string): ActivityAnimationVariant {
  const query = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const explicitVariant = query.get("activityVariant") ?? query.get("activityMotion");
  if (explicitVariant === "expressive") {
    return "expressive";
  }
  return (query.get("ui") ?? "").includes("activity-hum-creative") ? "expressive" : "calm";
}

function resolveBackToBackMode(search: string): boolean {
  const query = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  return query.get("dual") === "1" || (query.get("ui") ?? "").includes("back-to-back");
}

function resolveSicpariMode(search: string): boolean {
  const query = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  return query.get("sicpari") === "1" || query.get("demo") === "sicpari";
}

function sameGanttRows(left: GanttModel, right: GanttModel): boolean {
  return left.rows.length === right.rows.length && left.rows.every((row, index) => row.id === right.rows[index]?.id);
}

function canSimulateTask(view: CommunigramProjectView, rowId: string): boolean {
  const fields = lineCapabilities(view, rowId).editFields;
  return fields.includes("plannedStartDate") && fields.includes("plannedFinishDate");
}

function startGanttSimulation(referenceModel: GanttModel): void {
  if (!canScheduleProject(currentView)) {
    errorMessage = "You do not have permission to simulate this project schedule.";
    render();
    return;
  }
  ganttSimulation = {
    projectId: selectedProjectId,
    referenceModel,
    result: createGanttSimulation(referenceModel),
  };
  schedulerNotice = "";
  errorMessage = "";
  markerMenu = undefined;
  actionMenu = undefined;
  rowEditor = undefined;
  render();
}

function moveActiveGanttSimulationTask(rowId: string, start: number): void {
  if (!ganttSimulation || !canSimulateTask(currentView, rowId)) {
    return;
  }
  ganttSimulation = {
    ...ganttSimulation,
    result: moveGanttSimulationTask(
      ganttSimulation.referenceModel,
      ganttSimulation.result,
      rowId,
      start,
    ),
  };
  render();
}

function discardGanttSimulation(): void {
  if (!ganttSimulation) {
    return;
  }
  ganttSimulation = undefined;
  schedulerNotice = "What-if schedule discarded.";
  errorMessage = "";
  render();
}

async function applyGanttSimulation(): Promise<void> {
  const simulation = ganttSimulation;
  if (!simulation || simulation.projectId !== selectedProjectId) {
    return;
  }
  const updates = ganttSimulationUpdates(currentView, simulation.referenceModel, simulation.result);
  if (!updates.length) {
    errorMessage = simulation.result.movedTaskIds.length
      ? "The simulated dates could not be mapped to the saved project calendar. Run Schedule once, then retry."
      : "Move at least one task before applying the what-if schedule.";
    render();
    return;
  }
  const forbidden = updates.find((update) => !canSimulateTask(currentView, update.rowId));
  if (forbidden) {
    errorMessage = "Your project profile does not allow changing every task affected by this simulation.";
    render();
    return;
  }

  savingKey = "simulation:apply";
  schedulerNotice = "";
  errorMessage = "";
  render();
  let savedCount = 0;
  try {
    for (const update of updates) {
      currentView = await adoptWorkspaceView(await adapter.updateLine(writeProjectId(update.rowId), update.rowId, {
        plannedStartDate: update.plannedStartDate,
        plannedFinishDate: update.plannedFinishDate,
      }));
      savedCount += 1;
    }
    currentView = await adapter.scheduleProject(selectedProjectId);
    invalidateProjectActivities(selectedProjectId);
    ganttSimulation = undefined;
    schedulerNotice = `What-if plan applied to ${updates.length} task${updates.length === 1 ? "" : "s"} and recalculated.`;
    ganttHorizontalScroll = undefined;
    workloadHorizontalScroll = undefined;
    progressHorizontalScroll = undefined;
  } catch (error) {
    errorMessage = savedCount
      ? `${messageFromError(error)} ${savedCount} task${savedCount === 1 ? " was" : "s were"} saved before the operation stopped.`
      : messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function simulationFinishLabel(delta: number): string {
  if (Math.abs(delta) < 0.05) {
    return "Finish unchanged";
  }
  const rounded = Number.isInteger(delta) ? String(Math.abs(delta)) : Math.abs(delta).toFixed(1);
  return `Finish ${delta > 0 ? "+" : "-"}${rounded}d`;
}

async function launchScheduler(): Promise<void> {
  if (!canScheduleProject(currentView)) {
    errorMessage = "You do not have permission to schedule this project.";
    render();
    return;
  }
  savingKey = "schedule";
  ganttSimulation = undefined;
  markerMenu = undefined;
  schedulerNotice = "";
  errorMessage = "";
  render();
  try {
    currentView = await adapter.scheduleProject(selectedProjectId);
    schedulerNotice = "Schedule updated from the Communigram server.";
    ganttHorizontalScroll = undefined;
    workloadHorizontalScroll = undefined;
    progressHorizontalScroll = undefined;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function selectBaseline(baselineId: string): Promise<void> {
  savingKey = "baseline:select";
  ganttSimulation = undefined;
  schedulerNotice = "";
  errorMessage = "";
  render();
  try {
    currentView = await adapter.loadProjectView(selectedProjectId, baselineId);
    progressHorizontalScroll = undefined;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function captureBaseline(): Promise<void> {
  if (!canScheduleProject(currentView)) {
    errorMessage = "You do not have permission to manage project baselines.";
    render();
    return;
  }
  savingKey = "baseline:capture";
  schedulerNotice = "";
  errorMessage = "";
  render();
  try {
    currentView = await adapter.createBaseline(selectedProjectId, baselineCaptureLabel(new Date()));
    schedulerNotice = "Current plan captured as a baseline.";
    progressHorizontalScroll = undefined;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

async function deleteSelectedBaseline(): Promise<void> {
  const baselineId = currentView.activeBaselineId;
  const baseline = currentView.baselines?.find((candidate) => candidate.id === baselineId);
  if (!baselineId || !confirm(`Delete ${baseline?.label || "this baseline"}?`)) {
    return;
  }
  savingKey = "baseline:delete";
  schedulerNotice = "";
  errorMessage = "";
  render();
  try {
    currentView = await adapter.deleteBaseline(selectedProjectId, baselineId);
    schedulerNotice = "Baseline deleted.";
    progressHorizontalScroll = undefined;
  } catch (error) {
    errorMessage = messageFromError(error);
  } finally {
    savingKey = undefined;
    render();
  }
}

function baselineCaptureLabel(date: Date): string {
  const day = new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  return `Baseline ${day}`;
}

function baselineOptionLabel(label: string, dataDate?: string): string {
  if (!dataDate) {
    return label || "Baseline";
  }
  const parsed = new Date(dataDate);
  if (Number.isNaN(parsed.getTime())) {
    return label || "Baseline";
  }
  const date = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" }).format(parsed);
  return `${label || "Baseline"} - ${date}`;
}

function changeGanttZoom(action: string | undefined): void {
  if (action === "fit") {
    ganttFit = true;
    ganttHorizontalScroll = 0;
    render();
    return;
  }
  if (action !== "in" && action !== "out") return;
  const previousStage = ganttStageElement;
  const centerRatio = previousStage && previousStage.scrollWidth > 0
    ? (previousStage.scrollLeft + previousStage.clientWidth / 2) / previousStage.scrollWidth
    : 0.5;
  ganttFit = false;
  ganttZoom = clampGanttZoom(ganttZoom * (action === "in" ? 1.25 : 0.8));
  ganttHorizontalScroll = undefined;
  render();
  const nextStage = ganttStageElement;
  if (!nextStage) return;
  const nextScroll = Math.max(0, centerRatio * nextStage.scrollWidth - nextStage.clientWidth / 2);
  nextStage.scrollLeft = nextScroll;
  ganttHorizontalScroll = nextStage.scrollLeft;
}

function clampGanttZoom(value: number): number {
  return Math.max(0.35, Math.min(3, Number.isFinite(value) ? value : 1));
}

function endPlanningResize(): void {
  if (!planningResize) {
    return;
  }
  planningResize = undefined;
  document.body.classList.remove("planning-resizing");
  window.removeEventListener("mousemove", handlePlanningMouseMove);
  if (planningPanelOpen) {
    storePlanningWidth(planningPanelWidth);
  }
}

function handlePlanningMouseMove(event: MouseEvent): void {
  if (!planningResize) {
    return;
  }
  planningPanelWidth = clampPlanningWidth(planningResize.startWidth + planningResize.startX - event.clientX);
  applyPlanningPanelLayout();
}

function endPlanningMouseResize(): void {
  window.removeEventListener("mousemove", handlePlanningMouseMove);
  endPlanningResize();
}

function applyPlanningPanelLayout(): void {
  planningPanelWidth = clampPlanningWidth(planningPanelWidth);
  shell.style.setProperty("--planning-column-width", planningPanelOpen ? `${planningPanelWidth}px` : "0px");
  planningResizer.setAttribute("aria-valuenow", String(Math.round(planningPanelWidth)));
  planningResizer.setAttribute("aria-valuemin", "280");
  planningResizer.setAttribute("aria-valuemax", "720");
}

function clampPlanningWidth(value: number): number {
  return Math.max(280, Math.min(720, value));
}

function readStoredPlanningWidth(): number {
  try {
    const stored = window.localStorage.getItem("communigram.planningPanelWidth");
    const width = stored ? Number(stored) : 360;
    return Number.isFinite(width) ? width : 360;
  } catch {
    return 360;
  }
}

function storePlanningWidth(width: number): void {
  try {
    window.localStorage.setItem("communigram.planningPanelWidth", String(Math.round(width)));
  } catch {
    // Storage can be unavailable in private or embedded browser contexts.
  }
}

function trimSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function apiRequestBase(clientBaseUrl: string): string {
  try {
    const url = new URL(clientBaseUrl, window.location.href);
    if (window.location.port === "5173" && url.pathname.replace(/\/$/, "") === "/communigram") {
      return "/communigram";
    }
  } catch {
    return trimSlash(clientBaseUrl);
  }
  return trimSlash(clientBaseUrl);
}

function normalizeServerUrl(value: string): string {
  const trimmed = value.trim() || "http://localhost:9080/communigram/";
  return `${trimSlash(trimmed)}/`;
}

function shouldUseLiveData(query: URLSearchParams): boolean {
  const live = (query.get("live") ?? "").trim().toLowerCase();
  const mock = (query.get("mock") ?? "").trim().toLowerCase();
  if (mock === "1" || mock === "true") return false;
  if (live === "0" || live === "false") return false;
  return true;
}

function liveSessionInputFromQuery(query: URLSearchParams): Omit<CommunigramSessionHeaders, "sessionId"> | undefined {
  if (!shouldUseLiveData(query) && query.get("live") !== "1") {
    return undefined;
  }
  return resolveLiveSessionInput(query, liveSession);
}

function resolveLiveSessionInput(
  query: URLSearchParams,
  stored?: CommunigramSessionHeaders,
): Omit<CommunigramSessionHeaders, "sessionId"> {
  return {
    clientBaseUrl: normalizeServerUrl(
      query.get("serverUrl") ?? query.get("server") ?? stored?.clientBaseUrl ?? "http://localhost:9080/communigram/",
    ),
    userId: (query.get("userId") ?? stored?.userId ?? "25").trim(),
    username: (query.get("username") ?? query.get("user") ?? stored?.username ?? "admin").trim(),
    database: (query.get("database") ?? query.get("dbName") ?? stored?.database ?? "CGDB").trim(),
  };
}

function liveSessionInput(session: CommunigramSessionHeaders): Omit<CommunigramSessionHeaders, "sessionId"> {
  return {
    clientBaseUrl: session.clientBaseUrl,
    userId: session.userId,
    username: session.username,
    database: session.database,
  };
}

function readStoredSession(): CommunigramSessionHeaders | undefined {
  try {
    const raw = localStorage.getItem("communigram.browserSession");
    return raw ? (JSON.parse(raw) as CommunigramSessionHeaders) : undefined;
  } catch {
    return undefined;
  }
}

function storeSession(session: CommunigramSessionHeaders): void {
  localStorage.setItem("communigram.browserSession", JSON.stringify(session));
}
