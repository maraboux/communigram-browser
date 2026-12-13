import type { CommunigramProjectViewLine } from "../domain/communigramProjectView";

export type MarkerMenuChoice = "OWNER" | "PARTICIPANT" | "INFORMED" | "NOTHING";

interface ClassicMarkerMenuInput {
  isProjectRow?: boolean;
  line?: Pick<CommunigramProjectViewLine, "type" | "milestone">;
}

export function classicMarkerMenuChoices(input: ClassicMarkerMenuInput): MarkerMenuChoice[] {
  if (input.isProjectRow || input.line?.type === "wbs") {
    return ["OWNER", "NOTHING"];
  }
  if (input.line?.type === "task" && input.line.milestone) {
    return ["OWNER", "INFORMED", "NOTHING"];
  }
  if (input.line?.type === "task") {
    return ["OWNER", "PARTICIPANT", "INFORMED", "NOTHING"];
  }
  return ["OWNER", "NOTHING"];
}
