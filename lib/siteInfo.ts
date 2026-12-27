/**
 * The one place that turns Site Settings into the church's service times and
 * contact details. Every public page reads these values through here, so a
 * change in Settings shows the same everywhere.
 *
 * The fallbacks apply only when a setting is empty. They are the values the
 * pages have always shown in that case; do not change them without the church.
 */

type SettingsLike = Record<string, unknown> | undefined;

function setting(settings: SettingsLike, ...keys: string[]): string {
  for (const key of keys) {
    const value = settings?.[key];
    if (typeof value === "string" && value) return value;
  }
  return "";
}

export const SERVICE_TIME_FALLBACKS = {
  breakfast_service: "Saturdays · 9:00am",
  sabbath_school: "Saturdays · 10:00am",
  divine_worship: "Saturdays · 11:00am",
  prayer_meeting: "Wednesdays · 7:00pm",
  fellowship_meal: "1:00 PM (1st & 3rd Sabbaths)",
} as const;

export type ServiceTimeKey = keyof typeof SERVICE_TIME_FALLBACKS;

export const SERVICE_TIME_LABELS: Record<ServiceTimeKey, string> = {
  breakfast_service: "Breakfast Service",
  sabbath_school: "Sabbath School",
  divine_worship: "Divine Worship",
  prayer_meeting: "Prayer Meeting",
  fellowship_meal: "Fellowship Meal",
};

export const SERVICE_TIME_KEYS = Object.keys(SERVICE_TIME_FALLBACKS) as ServiceTimeKey[];

export function isServiceTimeKey(value: unknown): value is ServiceTimeKey {
  return typeof value === "string" && value in SERVICE_TIME_FALLBACKS;
}

export function getServiceTime(settings: SettingsLike, key: ServiceTimeKey): string {
  if (key === "divine_worship") {
    return setting(settings, "service_times.divine_worship", "service_times.worship_service") || SERVICE_TIME_FALLBACKS.divine_worship;
  }
  return setting(settings, `service_times.${key}`) || SERVICE_TIME_FALLBACKS[key];
}

export function getServiceTimes(settings: SettingsLike) {
  return {
    breakfastService: getServiceTime(settings, "breakfast_service"),
    sabbathSchool: getServiceTime(settings, "sabbath_school"),
    divineWorship: getServiceTime(settings, "divine_worship"),
    prayerMeeting: getServiceTime(settings, "prayer_meeting"),
    fellowshipMeal: getServiceTime(settings, "fellowship_meal"),
  };
}

/** The four weekly services as one block of text, as the visitor pages show them. */
export function serviceTimesText(settings: SettingsLike): string {
  const t = getServiceTimes(settings);
  return `Breakfast Service: ${t.breakfastService}\nSabbath School: ${t.sabbathSchool}\n\nDivine Worship: ${t.divineWorship}\nPrayer Meeting: ${t.prayerMeeting}`;
}

export const CONTACT_FALLBACKS = {
  address: "1487 Stonehill Ridge Road, Spokane, WA 99203",
  phone: "+1-509-555-0117",
  email: "office@stonehillsda.org",
} as const;

export function getContactInfo(settings: SettingsLike) {
  const address = setting(settings, "contact.address") || CONTACT_FALLBACKS.address;
  return {
    address,
    phone: setting(settings, "contact.phone") || CONTACT_FALLBACKS.phone,
    email: setting(settings, "contact.email") || CONTACT_FALLBACKS.email,
    mapUrl:
      setting(settings, "contact.google_maps_url") ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
  };
}

export const GIVING_URL_FALLBACK = "https://adventistgiving.org";

export function getGivingUrl(settings: SettingsLike): string {
  return setting(settings, "giving.url") || GIVING_URL_FALLBACK;
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}
