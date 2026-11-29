import type { SiteSettingsGroup } from "@/types/settings";

export const CRITICAL_SITE_SETTINGS_GROUPS = ["giving", "notifications"] as const satisfies readonly SiteSettingsGroup[];

const criticalGroups = new Set<string>(CRITICAL_SITE_SETTINGS_GROUPS);

type SiteSettingIdentity = {
  key?: unknown;
  group?: unknown;
  critical?: unknown;
};

/**
 * Critical status is derived from trusted identifiers, never only from a
 * client-supplied flag. The explicit flag preserves protection for future or
 * legacy settings that were deliberately marked critical.
 */
export function isCriticalSiteSetting(setting: SiteSettingIdentity): boolean {
  if (setting.critical === true) return true;

  const group = typeof setting.group === "string" ? setting.group.trim() : "";
  if (criticalGroups.has(group)) return true;

  const key = typeof setting.key === "string" ? setting.key.trim() : "";
  return CRITICAL_SITE_SETTINGS_GROUPS.some(
    (criticalGroup) => key === criticalGroup || key.startsWith(`${criticalGroup}.`),
  );
}
