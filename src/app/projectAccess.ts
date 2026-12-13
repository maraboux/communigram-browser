import type {
  CommunigramAccessGroup,
  CommunigramProjectView,
  CommunigramProjectViewLine,
} from "../domain/communigramProjectView";

export interface ProjectAccessOption extends CommunigramAccessGroup {
  depth: number;
  displayLabel: string;
}

export function projectAccessGroupId(
  view: CommunigramProjectView,
  line: CommunigramProjectViewLine,
): string {
  return line.type === "project" ? view.project.accessGroupId ?? "" : line.accessGroupId ?? "";
}

export function projectAccessOptions(groups: readonly CommunigramAccessGroup[]): ProjectAccessOption[] {
  const byParent = new Map<string, CommunigramAccessGroup[]>();
  const ids = new Set(groups.map((group) => group.id));
  for (const group of groups) {
    const parentId = ids.has(group.parentId) ? group.parentId : "";
    const siblings = byParent.get(parentId) ?? [];
    siblings.push(group);
    byParent.set(parentId, siblings);
  }
  for (const siblings of byParent.values()) {
    siblings.sort((left, right) => left.sequenceNumber - right.sequenceNumber || left.name.localeCompare(right.name));
  }

  const result: ProjectAccessOption[] = [];
  const visited = new Set<string>();
  const visit = (group: CommunigramAccessGroup, depth: number): void => {
    if (visited.has(group.id)) {
      return;
    }
    visited.add(group.id);
    result.push({
      ...group,
      depth,
      displayLabel: `${"\u00a0\u00a0".repeat(depth)}${depth > 0 ? "\u2514 " : ""}${group.name}`,
    });
    for (const child of byParent.get(group.id) ?? []) {
      visit(child, depth + 1);
    }
  };
  for (const root of byParent.get("") ?? []) {
    visit(root, 0);
  }
  for (const group of groups) {
    visit(group, 0);
  }
  return result;
}

export function projectAccessConfirmation(groupName: string, scope: "project" | "wbs"): string {
  const target = scope === "project" ? "the entire project and every subproject" : "this subproject and its descendants";
  return `Change the access group for ${target} to "${groupName}"?\n\nThis can change who is able to open and edit this scope.`;
}
