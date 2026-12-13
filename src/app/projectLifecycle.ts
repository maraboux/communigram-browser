import type { CommunigramProjectStatus } from "../domain/communigramProjectView";

export const projectStatusOptions: readonly { value: CommunigramProjectStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "PLANNED", label: "Planned" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "WHAT_IF", label: "What-if" },
  { value: "ARCHIVED", label: "Archived" },
];

export function normalizedProjectStatus(value: string | undefined): CommunigramProjectStatus {
  const normalized = (value ?? "").trim().toUpperCase().replace(/[ -]+/g, "_");
  return projectStatusOptions.some((option) => option.value === normalized)
    ? (normalized as CommunigramProjectStatus)
    : "ACTIVE";
}

export function projectStatusConfirmation(
  status: CommunigramProjectStatus,
  scope: "project" | "wbs",
): string {
  const label = projectStatusOptions.find((option) => option.value === status)?.label ?? status;
  const branch = scope === "project" ? "the entire project" : "this WBS and its descendants";
  return `Set ${branch} to ${label}? This changes resource availability for the affected branch.`;
}
