import type { MatrixSelection } from "./interactionState";

export type ContextAction =
  | "change-marker"
  | "edit-row"
  | "plan-row"
  | "validate-row"
  | "review-time"
  | "view-workload"
  | "add-wbs"
  | "add-task"
  | "add-milestone"
  | "link-from-here"
  | "edit-inputs"
  | "edit-time"
  | "schedule-project"
  | "move-row-up"
  | "move-row-down"
  | "indent-row"
  | "outdent-row"
  | "copy-row"
  | "paste-row"
  | "convert-task-to-wbs"
  | "delete-row"
  | "delete-relationship";

interface ContextActionOptions {
  isProjectRow: boolean;
  canChangeMarker?: boolean;
  canEdit?: boolean;
  canPlan?: boolean;
  canValidate?: boolean;
  canReviewTime?: boolean;
  canViewWorkload?: boolean;
  canCreateWbs?: boolean;
  canCreateTask?: boolean;
  canCreateMilestone?: boolean;
  canLink?: boolean;
  canEditInputs?: boolean;
  canLogTime?: boolean;
  canSchedule?: boolean;
  canDelete?: boolean;
  canDeleteRelationship?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  canIndent?: boolean;
  canOutdent?: boolean;
  canCopy?: boolean;
  canPaste?: boolean;
  canConvertTaskToWbs?: boolean;
}

export function contextActionsForSelection(
  selection: MatrixSelection,
  options: ContextActionOptions,
): ContextAction[] {
  switch (selection.type) {
    case "cell":
    case "marker":
      return options.canChangeMarker === false ? [] : ["change-marker"];
    case "row":
      return [
        ...(options.canEdit === false ? [] : (["edit-row"] as ContextAction[])),
        ...(options.canPlan ? (["plan-row"] as ContextAction[]) : []),
        ...(options.canValidate ? (["validate-row"] as ContextAction[]) : []),
        ...(options.canReviewTime ? (["review-time"] as ContextAction[]) : []),
        ...(options.canCreateWbs ? (["add-wbs"] as ContextAction[]) : []),
        ...(options.canCreateTask ? (["add-task"] as ContextAction[]) : []),
        ...(options.canCreateMilestone ? (["add-milestone"] as ContextAction[]) : []),
        ...(options.canLink ? (["link-from-here"] as ContextAction[]) : []),
        ...(options.canEditInputs ? (["edit-inputs"] as ContextAction[]) : []),
        ...(options.canLogTime ? (["edit-time"] as ContextAction[]) : []),
        ...(options.canSchedule ? (["schedule-project"] as ContextAction[]) : []),
        ...(options.canMoveUp ? (["move-row-up"] as ContextAction[]) : []),
        ...(options.canMoveDown ? (["move-row-down"] as ContextAction[]) : []),
        ...(options.canIndent ? (["indent-row"] as ContextAction[]) : []),
        ...(options.canOutdent ? (["outdent-row"] as ContextAction[]) : []),
        ...(options.canCopy ? (["copy-row"] as ContextAction[]) : []),
        ...(options.canPaste ? (["paste-row"] as ContextAction[]) : []),
        ...(options.canConvertTaskToWbs ? (["convert-task-to-wbs"] as ContextAction[]) : []),
        ...(options.isProjectRow || options.canDelete === false ? [] : (["delete-row"] as ContextAction[])),
      ];
    case "relationship":
      return options.canDeleteRelationship === false ? [] : ["delete-relationship"];
    case "column":
      return options.canViewWorkload ? ["view-workload"] : [];
    default:
      return [];
  }
}

export function peekActionsForSelection(
  selection: MatrixSelection,
  options: ContextActionOptions,
): ContextAction[] {
  const actions = contextActionsForSelection(selection, options);
  switch (selection.type) {
    case "row": {
      const peek: ContextAction[] = actions.filter((action) => action === "edit-row");
      if (actions.includes("link-from-here") && !actions.includes("add-task") && peek.length < 2) {
        peek.push("link-from-here");
      } else if (actions.includes("plan-row") && peek.length < 2) {
        peek.push("plan-row");
      } else if (actions.includes("add-task") && peek.length < 2) {
        peek.push("add-task");
      } else if (actions.includes("add-wbs") && peek.length < 2) {
        peek.push("add-wbs");
      }
      return peek;
    }
    case "cell":
    case "marker":
      return actions.filter((action) => action === "change-marker");
    case "relationship":
      return actions.filter((action) => action === "delete-relationship");
    case "column":
      return actions.filter((action) => action === "view-workload");
    default:
      return [];
  }
}

export function peekHasMoreActions(
  selection: MatrixSelection,
  options: ContextActionOptions,
): boolean {
  const peek = new Set(peekActionsForSelection(selection, options));
  return contextActionsForSelection(selection, options).some((action) => !peek.has(action));
}
