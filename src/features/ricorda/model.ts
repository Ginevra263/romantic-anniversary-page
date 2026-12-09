import type { Timestamp } from "firebase/firestore";
import type { Person } from "@/features/auth/people";
import { THEMES, THEME_IDS, themeOf, type CouponThemeId } from "@/features/coupons/model";

export { THEMES, THEME_IDS, themeOf };
export type CardThemeId = CouponThemeId;

/** Limiti allineati a firestore.rules: se cambiano li, cambiano qui. */
export const RICORDA_LIMITS = {
  title: 80,
  description: 500,
} as const;

export interface RememberCard {
  id: string;
  from: Person;
  to: Person;
  title: string;
  description: string;
  emoji: string;
  theme: CardThemeId;
  createdAt: Timestamp | null;
  seenAt: Timestamp | null;
}

export interface RememberCardDraft {
  title: string;
  description: string;
  emoji: string;
  theme: CardThemeId;
}

export const RICORDA_EMOJIS = [
  "💭",
  "💖",
  "✨",
  "📸",
  "🌙",
  "💌",
  "🧸",
  "🌸",
  "🗝️",
  "🌈",
  "🎶",
  "☕",
  "🫶",
  "💫",
  "📌",
  "🐻",
] as const;

/** Spunti veloci facoltativi per iniziare una card con un tocco. */
export const RICORDA_PROMPTS: readonly Pick<RememberCardDraft, "emoji" | "theme" | "title">[] = [
  { emoji: "💭", theme: "rose", title: "Ricordati che..." },
  { emoji: "📸", theme: "lavender", title: "Ti ricordi quando..." },
  { emoji: "💖", theme: "sunset", title: "Non dimenticare mai" },
  { emoji: "🗝️", theme: "gold", title: "Una cosa importante su di noi" },
  { emoji: "🌙", theme: "sky", title: "Per quando hai una giornata no" },
  { emoji: "✨", theme: "mint", title: "Una cosa che amo di te" },
];

export const isRicordaTitleValid = (title: string) =>
  title.trim().length > 0 && title.trim().length <= RICORDA_LIMITS.title;
