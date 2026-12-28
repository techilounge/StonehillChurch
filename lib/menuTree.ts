import type { MenuItem } from "@/types/menus";

/**
 * Pure helpers for editing a two-level menu (top-level items, each with
 * optional submenu items). None of them mutate the input.
 */

/** Link targets a menu item may use. */
export const MENU_URL_PATTERN = /^(\/(?!\/)|#|https?:\/\/[^\s]+|mailto:[^\s]+|tel:[^\s]+)/i;

export function isAllowedMenuUrl(url: string): boolean {
  return MENU_URL_PATTERN.test(url.trim());
}

export function isExternalMenuUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

/** Add an item at the top level, or as the last submenu item of `parentId`. */
export function addMenuItem(items: MenuItem[], item: MenuItem, parentId?: string | null): MenuItem[] {
  const entry = { ...item, children: [] };
  if (!parentId) return [...items, { ...entry, children: item.children ?? [] }];
  return items.map((parent) =>
    parent.id === parentId ? { ...parent, children: [...parent.children, entry] } : parent,
  );
}

/** Replace an item's fields, keeping where it sits and its submenu items. */
export function updateMenuItem(items: MenuItem[], item: MenuItem): MenuItem[] {
  return items.map((parent) => {
    if (parent.id === item.id) return { ...item, children: parent.children };
    return {
      ...parent,
      children: parent.children.map((child) => (child.id === item.id ? { ...item, children: [] } : child)),
    };
  });
}

export function removeMenuItem(items: MenuItem[], id: string): MenuItem[] {
  return items
    .filter((item) => item.id !== id)
    .map((item) => ({ ...item, children: item.children.filter((child) => child.id !== id) }));
}

/**
 * Whether a top-level item can become a submenu item of the item above it.
 * Items that have their own submenu cannot (menus are two levels deep).
 */
export function canIndentMenuItem(items: MenuItem[], id: string): boolean {
  const index = items.findIndex((item) => item.id === id);
  return index > 0 && items[index].children.length === 0;
}

/** Make a top-level item the last submenu item of the top-level item above it. */
export function indentMenuItem(items: MenuItem[], id: string): MenuItem[] {
  if (!canIndentMenuItem(items, id)) return items;
  const index = items.findIndex((item) => item.id === id);
  const moving = { ...items[index], children: [] };
  return items.flatMap((item, i) => {
    if (i === index) return [];
    if (i === index - 1) return [{ ...item, children: [...item.children, moving] }];
    return [item];
  });
}

/** Move a submenu item to the top level, right after its former parent. */
export function outdentMenuItem(items: MenuItem[], id: string): MenuItem[] {
  return items.flatMap((parent) => {
    const child = parent.children.find((c) => c.id === id);
    if (!child) return [parent];
    return [
      { ...parent, children: parent.children.filter((c) => c.id !== id) },
      { ...child, children: [] },
    ];
  });
}
