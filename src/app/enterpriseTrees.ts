import type { EnterpriseActor, EnterpriseAccessGroup, EnterpriseUser } from "../api/communigramApi";

export interface ResourceLinkOption extends EnterpriseActor {
  disabled: boolean;
  takenBy: string;
}

export interface EnterpriseTreeRow<T> {
  item: T;
  depth: number;
}

export function flattenEnterpriseTree<T extends { id: string; parentId: string; sequenceNumber: number }>(
  items: readonly T[],
): EnterpriseTreeRow<T>[] {
  const byParent = new Map<string, T[]>();
  for (const item of items) {
    const parentId = item.parentId || "";
    const siblings = byParent.get(parentId) ?? [];
    siblings.push(item);
    byParent.set(parentId, siblings);
  }
  for (const siblings of byParent.values()) {
    siblings.sort((left, right) => left.sequenceNumber - right.sequenceNumber || left.id.localeCompare(right.id));
  }
  const rows: EnterpriseTreeRow<T>[] = [];
  const visit = (parentId: string, depth: number, seen: Set<string>) => {
    for (const item of byParent.get(parentId) ?? []) {
      if (seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      rows.push({ item, depth });
      visit(item.id, depth + 1, seen);
    }
  };
  visit("", 0, new Set());
  const visited = new Set(rows.map((row) => row.item.id));
  for (const item of items) {
    if (!visited.has(item.id)) {
      rows.push({ item, depth: 0 });
    }
  }
  return rows;
}

export function storedBrowserFileId(location: string): string | undefined {
  const match = location.match(/\/browser-api\/files\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})(?:\/|$|\?)/);
  return match?.[1];
}

export function isJackrabbitDocumentLocation(location: string): boolean {
  return /^https?:\/\/internal\/?\?id=/i.test(location.trim());
}

export function resourceLinkOptions(
  users: readonly EnterpriseUser[],
  resources: readonly EnterpriseActor[],
  currentUserId?: string,
): ResourceLinkOption[] {
  const takenBy = new Map<string, string>();
  for (const user of users) {
    if (!user.resourceId || user.id === currentUserId) {
      continue;
    }
    takenBy.set(user.resourceId, user.name || `User ${user.id}`);
  }
  return resources.map((resource) => ({
    ...resource,
    disabled: takenBy.has(resource.id),
    takenBy: takenBy.get(resource.id) ?? "",
  }));
}

export function enterpriseActorTitle(actor: EnterpriseActor): string {
  return actor.label || actor.shortName || actor.id;
}

export function enterpriseGroupTitle(group: EnterpriseAccessGroup): string {
  return group.name || group.id;
}
