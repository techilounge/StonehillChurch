/**
 * Icon-text and icon-box blocks take an emoji (or a short text such as "A").
 * New blocks used to start with the word "star", and the inspector suggested
 * typing names like "user", so stored blocks can hold a name that would show
 * as a word (UI-003). Known names are shown as their emoji.
 */
const ICON_NAMES: Record<string, string> = {
  star: "⭐",
  heart: "❤️",
  user: "👤",
  users: "👥",
  calendar: "📅",
  clock: "🕒",
  "map-pin": "📍",
  mappin: "📍",
  location: "📍",
  mail: "✉️",
  email: "✉️",
  phone: "📞",
  book: "📖",
  bible: "📖",
  music: "🎵",
  home: "🏠",
  church: "⛪",
  cross: "✝️",
  check: "✔️",
  info: "ℹ️",
  gift: "🎁",
  globe: "🌐",
  sun: "☀️",
  "hands-helping": "🤝",
  handshake: "🤝",
};

export const DEFAULT_BLOCK_ICON = "⭐";

/** The text to show for a block's icon field. */
export function displayIcon(icon: unknown): string {
  if (typeof icon !== "string") return "";
  const trimmed = icon.trim();
  return ICON_NAMES[trimmed.toLowerCase()] ?? trimmed;
}
