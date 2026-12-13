import type { MatrixSelection } from "./interactionState";

interface SelectionPeekOverlayState {
  actionMenuOpen: boolean;
  markerMenuOpen: boolean;
  rowEditorOpen: boolean;
  saving: boolean;
}

export const SELECTION_PEEK_VISIBLE_MS = 2000;
export const SELECTION_PEEK_FADE_MS = 800;

export function shouldShowSelectionPeek(
  selection: MatrixSelection,
  overlays: SelectionPeekOverlayState,
  dismissed = false,
): boolean {
  return (
    selection.type !== "none" &&
    !dismissed &&
    !overlays.saving &&
    !overlays.markerMenuOpen &&
    !overlays.actionMenuOpen &&
    !overlays.rowEditorOpen
  );
}
