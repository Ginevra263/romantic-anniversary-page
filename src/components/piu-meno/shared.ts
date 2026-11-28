import type { CSSProperties } from "react";
import type { Outcome, Player, PiuMenoCard, Vote } from "@/data/piuMenoCards";

// Margini per notch e barra home (servono viewport-fit=cover per valere su iOS).
export const SAFE_TOP: CSSProperties = { paddingTop: "max(0.75rem, env(safe-area-inset-top))" };
export const SAFE_BOTTOM: CSSProperties = { paddingBottom: "max(1rem, env(safe-area-inset-bottom))" };

// ---- Giocatori ----------------------------------------------------------

export const PLAYERS: Record<Player, {
    name: string;
    /** "ad Andrea" / "a Gine" */
    toName: string;
    /** pronome indiretto: "gli" / "le" */
    pronoun: string;
    ready: string;
    first: string;
    gradient: string;
    soft: string;
    text: string;
    ring: string;
}> = {
    andrea: {
        name: "Andrea",
        toName: "ad Andrea",
        pronoun: "gli",
        ready: "pronto",
        first: "primo",
        gradient: "from-sky-400 via-indigo-400 to-violet-500",
        soft: "bg-indigo-50 text-indigo-700 border-indigo-200",
        text: "text-indigo-600",
        ring: "ring-indigo-300",
    },
    gine: {
        name: "Gine",
        toName: "a Gine",
        pronoun: "le",
        ready: "pronta",
        first: "prima",
        gradient: "from-pink-400 via-rose-400 to-fuchsia-500",
        soft: "bg-pink-50 text-pink-700 border-pink-200",
        text: "text-pink-600",
        ring: "ring-pink-300",
    },
};

export const other = (p: Player): Player => (p === "andrea" ? "gine" : "andrea");

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Se la tipa di Andrea..." / "Se il tipo di Gine..." */
export const partnerIntro = (protagonist: Player) =>
    protagonist === "andrea" ? "Se la tipa di Andrea..." : "Se il tipo di Gine...";

/** Domanda sulla carta, vista da tutti e due. */
export const cardQuestion = (protagonist: Player) =>
    `...${PLAYERS[protagonist].toName} piace di più, di meno o è indifferente?`;

/** Testo del ruolo nella schermata di voto. */
export const roleQuestion = (voter: Player, protagonist: Player) => {
    if (voter === protagonist) {
        return protagonist === "andrea"
            ? "Se la tua tipa è così, ti piace di più, meno o è indifferente?"
            : "Se il tuo tipo è così, ti piace di più, meno o è indifferente?";
    }
    return `Secondo te ${PLAYERS[protagonist].toName} piace di più, meno o è indifferente?`;
};

// ---- Voti ---------------------------------------------------------------

export const VOTES: Vote[] = ["piu", "indiff", "meno"];

export const VOTE_META: Record<Vote, {
    label: string;
    symbol: string;
    button: string;
    chip: string;
}> = {
    piu: {
        label: "PIÙ",
        symbol: "+",
        button: "from-emerald-400 to-green-500 shadow-emerald-500/30",
        chip: "bg-emerald-500 text-white",
    },
    indiff: {
        label: "INDIFFERENTE",
        symbol: "=",
        button: "from-amber-300 to-amber-500 shadow-amber-500/30",
        chip: "bg-amber-400 text-amber-950",
    },
    meno: {
        label: "MENO",
        symbol: "−",
        button: "from-rose-400 to-red-500 shadow-red-500/30",
        chip: "bg-red-500 text-white",
    },
};

/** Descrizione sotto il bottone, dal punto di vista di chi vota. */
export const voteHint = (vote: Vote, voter: Player, protagonist: Player) => {
    const own = voter === protagonist;
    const pr = own ? "mi" : PLAYERS[protagonist].pronoun;
    if (vote === "indiff") return own ? "Mi è indifferente" : `${cap(pr)} è indifferente`;
    return `${cap(pr)} piace di ${vote === "piu" ? "più" : "meno"}`;
};

const votePhrase = (v: Vote) =>
    v === "piu" ? "piace di più" : v === "meno" ? "piace di meno" : "è indifferente";

// ---- Esito --------------------------------------------------------------

export const OUTCOME_POINTS: Record<Outcome, number> = { perfect: 1, almost: 0.5, opposite: 0 };

export const outcomeTitle = (outcome: Outcome, protagonist: Player) => {
    const g = PLAYERS[other(protagonist)].name;
    const p = PLAYERS[protagonist].name;
    if (outcome === "perfect") return `MATCH! ${g} conosce ${p}`;
    if (outcome === "almost") return `Quasi! Fuochino di ${g}`;
    return `Sbagliato in pieno da ${g}`;
};

export const outcomeSubtitle = (real: Vote, guess: Vote, protagonist: Player) =>
    `${cap(PLAYERS[protagonist].toName)} ${votePhrase(real)}, secondo ${PLAYERS[other(protagonist)].name} ${votePhrase(guess)}.`;

// ---- Cronologia e statistiche -------------------------------------------

export type HistoryEntry = {
    id: string;
    ts: number;
    protagonist: Player;
    trait: string;
    emoji: string;
    category: string;
    real: Vote;
    guess: Vote;
    outcome: Outcome;
    points: number;
};

export type StatLine = { points: number; rounds: number; exact: number; pct: number };

const line = (entries: HistoryEntry[]): StatLine => {
    const points = entries.reduce((s, e) => s + e.points, 0);
    const rounds = entries.length;
    return {
        points,
        rounds,
        exact: entries.filter((e) => e.outcome === "perfect").length,
        pct: rounds ? Math.round((points / rounds) * 100) : 0,
    };
};

export const computeStats = (history: HistoryEntry[]) => ({
    total: line(history),
    // Andrea indovina Gine = round in cui la protagonista era Gine
    andreaGuesses: line(history.filter((e) => e.protagonist === "gine")),
    gineGuesses: line(history.filter((e) => e.protagonist === "andrea")),
});

export const formatPoints = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));

// ---- Persistenza --------------------------------------------------------

export const HISTORY_KEY = "piumeno_history_v1";
export const CUSTOM_KEY = "piumeno_custom_v1";
export const SETTINGS_KEY = "piumeno_settings_v1";
export const HISTORY_MAX = 120;

export function loadJSON<T>(key: string, fallback: T, isValid: (v: unknown) => boolean): T {
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return fallback;
        const parsed: unknown = JSON.parse(raw);
        return isValid(parsed) ? (parsed as T) : fallback;
    } catch {
        return fallback;
    }
}

export function saveJSON(key: string, value: unknown) {
    try {
        window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // storage pieno, disattivato o in navigazione privata: il gioco funziona lo stesso
    }
}

// ---- Impostazioni e mazzo -----------------------------------------------

export type DrawMode = "random" | "alternate" | "andrea" | "gine";

export const DRAW_MODES: { value: DrawMode; label: string }[] = [
    { value: "random", label: "Casuale" },
    { value: "alternate", label: "Alternato" },
    { value: "andrea", label: "Solo Andrea" },
    { value: "gine", label: "Solo Gine" },
];

export type Settings = { mode: DrawMode; category: string; muted: boolean };

export const DEFAULT_SETTINGS: Settings = { mode: "random", category: "all", muted: false };

export const cardKey = (c: PiuMenoCard) => `${c.category}|${c.title}`;

export function drawProtagonist(mode: DrawMode, last: Player | null): Player {
    if (mode === "andrea" || mode === "gine") return mode;
    if (mode === "alternate") return last ? other(last) : "andrea";
    return Math.random() < 0.5 ? "andrea" : "gine";
}

/** Estrae una carta senza ripetizioni finché il mazzo filtrato non è esaurito. */
export function drawCard(
    all: PiuMenoCard[],
    category: string,
    used: Set<string>,
    lastKey: string | null,
): { card: PiuMenoCard; used: Set<string> } {
    const filtered = category === "all" ? all : all.filter((c) => c.category === category);
    const pool = filtered.length ? filtered : all;
    let available = pool.filter((c) => !used.has(cardKey(c)));
    let nextUsed = new Set(used);
    if (!available.length) {
        // mazzo esaurito: si rimescola, evitando di ripetere subito l'ultima carta
        pool.forEach((c) => nextUsed.delete(cardKey(c)));
        available = pool.length > 1 ? pool.filter((c) => cardKey(c) !== lastKey) : pool;
    }
    const card = available[Math.floor(Math.random() * available.length)];
    nextUsed = new Set(nextUsed).add(cardKey(card));
    return { card, used: nextUsed };
}
