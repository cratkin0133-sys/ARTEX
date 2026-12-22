import type { NavGroup, NavMainItem, NavMainParentItem } from "./sidebar-items";

function hasSubItems(item: NavMainItem): item is NavMainParentItem {
  return Boolean(item.subItems?.length);
}

function pathMatchesRoute(path: string, route: string): boolean {
  return path === route || path.startsWith(`${route}/`);
}

export function activeSidebarUrl(items: readonly NavGroup[], path: string): string | undefined {
  const urls = items.flatMap((group) =>
    group.items.flatMap((item) => (hasSubItems(item) ? item.subItems.map((subItem) => subItem.url) : [item.url])),
  );

  return urls.filter((url) => pathMatchesRoute(path, url)).sort((left, right) => right.length - left.length)[0];
}
