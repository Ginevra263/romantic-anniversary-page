import type { Timestamp } from "firebase/firestore";
import type { Person } from "@/features/auth/people";

/** Limiti allineati a firestore.rules: se cambiano li, cambiano qui. */
export const LIMITS = {
  title: 80,
  description: 280,
  redeemNote: 200,
} as const;

/**
 * Durata dello strappo al riscatto. Unica fonte: CouponTicket la passa al CSS come
 * variabile `--cp-tear-ms`, CouponsGame la usa per sapere quando lo strappo e finito.
 */
export const TEAR_MS = 1000;

export type CouponStatus = "active" | "redeemed";

export interface Coupon {
  id: string;
  from: Person;
  to: Person;
  title: string;
  description: string;
  emoji: string;
  theme: CouponThemeId;
  createdAt: Timestamp | null;
  status: CouponStatus;
  redeemedAt: Timestamp | null;
  seenAt: Timestamp | null;
  redeemNote: string | null;
  custom: boolean;
}

export interface CouponDraft {
  title: string;
  description: string;
  emoji: string;
  theme: CouponThemeId;
  custom: boolean;
}

export type CouponThemeId = "rose" | "sunset" | "lavender" | "mint" | "sky" | "gold";

export interface CouponTheme {
  id: CouponThemeId;
  label: string;
  /** Classi Tailwind del gradiente del biglietto. */
  gradient: string;
  /** Colore del testo forte sul biglietto. */
  ink: string;
  /** Colore del pallino nel selettore. */
  swatch: string;
}

export const THEMES: Record<CouponThemeId, CouponTheme> = {
  rose: { id: "rose", label: "Rosa", gradient: "from-pink-100 via-rose-50 to-pink-200", ink: "text-rose-600", swatch: "bg-rose-400" },
  sunset: { id: "sunset", label: "Tramonto", gradient: "from-orange-100 via-rose-50 to-pink-200", ink: "text-orange-600", swatch: "bg-orange-400" },
  lavender: { id: "lavender", label: "Lavanda", gradient: "from-purple-100 via-fuchsia-50 to-pink-100", ink: "text-purple-600", swatch: "bg-purple-400" },
  mint: { id: "mint", label: "Menta", gradient: "from-emerald-100 via-teal-50 to-cyan-100", ink: "text-emerald-600", swatch: "bg-emerald-400" },
  sky: { id: "sky", label: "Cielo", gradient: "from-sky-100 via-blue-50 to-indigo-100", ink: "text-sky-600", swatch: "bg-sky-400" },
  gold: { id: "gold", label: "Oro", gradient: "from-amber-100 via-yellow-50 to-orange-100", ink: "text-amber-600", swatch: "bg-amber-400" },
};

export const THEME_IDS = Object.keys(THEMES) as CouponThemeId[];

export const themeOf = (id: string): CouponTheme => THEMES[id as CouponThemeId] ?? THEMES.rose;

export const EMOJIS = ["💖", "🥐", "💆", "🍝", "🎬", "🤗", "🌹", "🍫", "🛁", "🍕", "💋", "🧸", "☕", "🌙", "🎁", "✨"] as const;

/** Idee pronte: un tocco e il coupon e compilato. */
export const PRESETS: readonly Omit<CouponDraft, "custom">[] = [
  { emoji: "🥐", theme: "sunset", title: "Colazione a letto", description: "Cornetto, cappuccino e coccole, servito da me." },
  { emoji: "💆", theme: "lavender", title: "Massaggio di 20 minuti", description: "Schiena, spalle o piedi: scegli tu." },
  { emoji: "🎬", theme: "sky", title: "Il film lo scegli tu", description: "Niente veti, niente lamentele, popcorn compresi." },
  { emoji: "🍝", theme: "gold", title: "Cena cucinata da me", description: "Menu a tua scelta, i piatti li lavo io." },
  { emoji: "🤗", theme: "rose", title: "Abbraccio lunghissimo", description: "Valido in qualsiasi momento, anche nel mezzo di una discussione." },
  { emoji: "🏆", theme: "mint", title: "Vinci una discussione", description: "Hai ragione tu, senza se e senza ma." },
  { emoji: "🛁", theme: "lavender", title: "Serata relax", description: "Bagno caldo, candele e telefono spento." },
  { emoji: "🌹", theme: "rose", title: "Appuntamento a sorpresa", description: "Organizzo tutto io, tu devi solo presentarti." },
  { emoji: "🧹", theme: "mint", title: "Giornata senza faccende", description: "Lavatrice, piatti e spesa li faccio io. Tu hai solo il compito di oziare." },
  { emoji: "💋", theme: "rose", title: "Un bacio quando vuoi", description: "Anche in fila alla posta, anche mentre sto parlando. Nessun preavviso richiesto." },
  { emoji: "🛋️", theme: "lavender", title: "Serata di coccole sul divano", description: "Coperta, serie a tua scelta e io a disposizione come cuscino ufficiale." },
  { emoji: "🚗", theme: "sky", title: "Gita fuori porta a sorpresa", description: "Tu prepari solo lo zaino, al resto penso io. Destinazione segreta fino all'ultimo." },
  { emoji: "☕", theme: "sunset", title: "Colazione fuori", description: "Bar a tua scelta, cornetto e cappuccino offerti, chiacchiere senza guardare l'ora." },
  { emoji: "🍦", theme: "gold", title: "Ti porto il gelato", description: "Gusti a tua scelta, consegna a domicilio, valido anche alle undici di sera." },
  { emoji: "🎧", theme: "sky", title: "Una playlist fatta per te", description: "Canzoni scelte una per una, e per ognuna ti racconto perche c'e." },
  { emoji: "✅", theme: "mint", title: "Un si a qualsiasi cosa", description: "Una richiesta, nessuna obiezione. Entro limiti ragionevoli: niente cuccioli di tigre." },
  { emoji: "💌", theme: "rose", title: "Lettera scritta a mano", description: "Carta vera, penna vera e tutte le cose che non ti dico abbastanza." },
  { emoji: "🌅", theme: "sunset", title: "Passeggiata al tramonto", description: "Mano nella mano, telefono in tasca, finche il cielo non diventa rosa." },
];

export const isTitleValid = (title: string) => title.trim().length > 0 && title.trim().length <= LIMITS.title;
