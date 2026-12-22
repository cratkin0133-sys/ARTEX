export const TASK_SECTION_VALUES = [
  "sessions",
  "overview",
  "graph",
  "broadcast",
  "findings",
  "retests",
  "assets",
  "credentials",
  "coverage",
  "intercept",
  "report",
] as const;

export type TaskTab = (typeof TASK_SECTION_VALUES)[number];

export function isTaskTab(value: string | null): value is TaskTab {
  return value !== null && TASK_SECTION_VALUES.some((section) => section === value);
}

export function taskTabFromSearch(value: string | null): TaskTab {
  return isTaskTab(value) ? value : "sessions";
}
