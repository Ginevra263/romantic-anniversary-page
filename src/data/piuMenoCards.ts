// Mazzo del gioco "Più, Meno o Indifferente?".
// Le caratteristiche usano forme come "sportivo/a", "lo/la", "gli/le":
// formatTrait le adatta al genere del partner del protagonista estratto.
// Protagonista Andrea -> si parla della "tipa di Andrea" (femminile).
// Protagonista Gine   -> si parla del "tipo di Gine" (maschile).

export type Player = "andrea" | "gine";
export type Vote = "piu" | "indiff" | "meno";
export type Outcome = "perfect" | "almost" | "opposite";

export type PiuMenoCard = {
  title: string;
  emoji: string;
  category: string;
};

export const CATEGORIES = [
  { value: "all", label: "Tutte", emoji: "🗂️" },
  { value: "Abitudini & Stile di Vita", label: "Abitudini & Vita", emoji: "☕" },
  { value: "Carattere & Relazione", label: "Carattere & Coppia", emoji: "💕" },
  { value: "Sport & Tempo Libero", label: "Sport & Hobby", emoji: "🎾" },
  { value: "Cibo & Serate", label: "Cibo & Serate", emoji: "🍝" },
  { value: "Red & Green Flags", label: "Red & Green Flags", emoji: "🔥" },
  { value: "Custom", label: "Create da voi", emoji: "✨" },
] as const;

export const BUILTIN_CARDS: PiuMenoCard[] = [
  // Abitudini & Stile di Vita
  { title: "Beve tanto caffè durante il giorno", emoji: "☕", category: "Abitudini & Stile di Vita" },
  { title: "Non beve mai il caffè", emoji: "🚫", category: "Abitudini & Stile di Vita" },
  { title: "Fuma le sigarette", emoji: "🚬", category: "Abitudini & Stile di Vita" },
  { title: "Non fuma assolutamente e odia il fumo", emoji: "🚭", category: "Abitudini & Stile di Vita" },
  { title: "Fuma l'IQOS o la sigaretta elettronica", emoji: "💨", category: "Abitudini & Stile di Vita" },
  { title: "Si sveglia prestissimo anche la domenica mattina", emoji: "🌅", category: "Abitudini & Stile di Vita" },
  { title: "Dorme fino a mezzogiorno nel weekend", emoji: "😴", category: "Abitudini & Stile di Vita" },
  { title: "È super ordinato/a e preciso/a in casa", emoji: "🧹", category: "Abitudini & Stile di Vita" },
  { title: "È piuttosto disordinato/a e caotico/a", emoji: "🌪️", category: "Abitudini & Stile di Vita" },
  { title: "Si veste sempre super elegante e curato/a", emoji: "👔", category: "Abitudini & Stile di Vita" },
  { title: "Gira quasi sempre in tuta e sneakers comode", emoji: "👟", category: "Abitudini & Stile di Vita" },
  { title: "Ha il corpo pieno di tatuaggi", emoji: "🐉", category: "Abitudini & Stile di Vita" },
  { title: "Non ha nemmeno un tatuaggio", emoji: "✨", category: "Abitudini & Stile di Vita" },
  { title: "Ama i cani e lo/la fa dormire sul letto", emoji: "🐶", category: "Abitudini & Stile di Vita" },
  { title: "Ha due gatti in casa", emoji: "🐱", category: "Abitudini & Stile di Vita" },
  { title: "Spende tantissimo in shopping e vestiti firmati", emoji: "🛍️", category: "Abitudini & Stile di Vita" },
  { title: "È molto attento/a al risparmio e agli investimenti", emoji: "💰", category: "Abitudini & Stile di Vita" },
  { title: "Mette sempre tantissimo profumo", emoji: "🧴", category: "Abitudini & Stile di Vita" },
  { title: "Guida in modo super sportivo e veloce", emoji: "🏎️", category: "Abitudini & Stile di Vita" },
  { title: "Non ha la patente o odia guidare", emoji: "🚌", category: "Abitudini & Stile di Vita" },
  { title: "Lavora tantissimo anche la sera e nei weekend", emoji: "💼", category: "Abitudini & Stile di Vita" },
  { title: "Sa aggiustare qualsiasi cosa si rompa in casa", emoji: "🛠️", category: "Abitudini & Stile di Vita" },

  // Carattere & Relazione
  { title: "È molto geloso/a e possessivo/a", emoji: "👀", category: "Carattere & Relazione" },
  { title: "Non è minimamente geloso/a di nulla", emoji: "🧊", category: "Carattere & Relazione" },
  { title: "È super romantico/a e sdolcinato/a", emoji: "💕", category: "Carattere & Relazione" },
  { title: "È molto fisico/a e vuole fare coccole tutto il tempo", emoji: "🫂", category: "Carattere & Relazione" },
  { title: "È molto indipendente e vuole i suoi spazi", emoji: "🦅", category: "Carattere & Relazione" },
  { title: "È testardo/a e vuole avere sempre ragione", emoji: "🐐", category: "Carattere & Relazione" },
  { title: "Fa subito pace dopo una discussione facendo battute", emoji: "🕊️", category: "Carattere & Relazione" },
  { title: "Tiene il muso per ore quando si arrabbia", emoji: "😤", category: "Carattere & Relazione" },
  { title: "È l'anima della festa ed è super estroverso/a", emoji: "🪩", category: "Carattere & Relazione" },
  { title: "È timido/a e riservato/a con le persone nuove", emoji: "🤫", category: "Carattere & Relazione" },
  { title: "Fa battute sarcastiche e prende in giro con affetto", emoji: "😏", category: "Carattere & Relazione" },
  { title: "È super permaloso/a se gli/le fai una battuta", emoji: "🌵", category: "Carattere & Relazione" },
  { title: "Pianifica ogni viaggio e giornata nei minimi dettagli", emoji: "📋", category: "Carattere & Relazione" },
  { title: "Organizza tutto all'ultimo secondo improvvisando", emoji: "🎲", category: "Carattere & Relazione" },
  { title: "Piange davanti ai film romantici o tristi", emoji: "🥺", category: "Carattere & Relazione" },
  { title: "Crede tantissimo nell'oroscopo e nel tema natale", emoji: "♈", category: "Carattere & Relazione" },
  { title: "Dice sempre quello che pensa senza nessun filtro", emoji: "💥", category: "Carattere & Relazione" },
  { title: "Va d'accordissimo con i tuoi amici", emoji: "🍻", category: "Carattere & Relazione" },
  { title: "Vuole fare amicizia a tutti i costi con i tuoi genitori", emoji: "🏡", category: "Carattere & Relazione" },

  // Sport & Tempo Libero
  { title: "È super sportivo/a e si allena quasi tutti i giorni", emoji: "🏋️", category: "Sport & Tempo Libero" },
  { title: "Non fa alcuno sport ed è super pantofolaio/a", emoji: "🛋️", category: "Sport & Tempo Libero" },
  { title: "Gioca a Padel o Tennis tutti i weekend", emoji: "🎾", category: "Sport & Tempo Libero" },
  { title: "È tifosissimo/a di calcio e non perde una partita", emoji: "⚽", category: "Sport & Tempo Libero" },
  { title: "Gioca a Beach Volley d'estate in spiaggia", emoji: "🏐", category: "Sport & Tempo Libero" },
  { title: "Ama i giochi da tavolo e le serate giochi in scatola", emoji: "🎲", category: "Sport & Tempo Libero" },
  { title: "È super competitivo/a a carte o a Ping Pong", emoji: "🏓", category: "Sport & Tempo Libero" },
  { title: "Gioca ore ai videogiochi (PlayStation / PC)", emoji: "🎮", category: "Sport & Tempo Libero" },
  { title: "Ama fare trekking faticosi in montagna", emoji: "🥾", category: "Sport & Tempo Libero" },
  { title: "In vacanza vuole stare solo sdraiato/a al mare sul lettino", emoji: "🏖️", category: "Sport & Tempo Libero" },
  { title: "Vuole fare viaggi avventurosi zaino in spalla e tenda", emoji: "⛺", category: "Sport & Tempo Libero" },
  { title: "Guarda film complessi e psicologici (tipo Inception)", emoji: "🎬", category: "Sport & Tempo Libero" },
  { title: "Guarda solo film d'azione, Marvel o fantascienza", emoji: "🦸", category: "Sport & Tempo Libero" },
  { title: "Ama i film horror a luci spente", emoji: "👻", category: "Sport & Tempo Libero" },
  { title: "Ascolta podcast di crescita personale e libri", emoji: "📚", category: "Sport & Tempo Libero" },
  { title: "Guarda reality show trash e gossip in TV", emoji: "📺", category: "Sport & Tempo Libero" },
  { title: "Canta a squarciagola in macchina ogni canzone", emoji: "🎤", category: "Sport & Tempo Libero" },
  { title: "Balla benissimo e ti trascina sempre in pista", emoji: "💃", category: "Sport & Tempo Libero" },
  { title: "Sciare sulla neve è la sua passione invernale", emoji: "⛷️", category: "Sport & Tempo Libero" },

  // Cibo & Serate
  { title: "Sa cucinare benissimo piatti elaborati", emoji: "👨‍🍳", category: "Cibo & Serate" },
  { title: "Non sa cucinare neanche un uovo al tegamino", emoji: "🍳", category: "Cibo & Serate" },
  { title: "Ama la carbonara e la cucina tradizionale romana", emoji: "🍝", category: "Cibo & Serate" },
  { title: "Odia i funghi e li scarta da qualsiasi piatto", emoji: "🍄", category: "Cibo & Serate" },
  { title: "Vorrebbe mangiare Sushi 3 volte a settimana", emoji: "🍣", category: "Cibo & Serate" },
  { title: "È vegetariano/a o vegano/a", emoji: "🥗", category: "Cibo & Serate" },
  { title: "Mangia solo cibo super sano, fit e conta i macros", emoji: "🥦", category: "Cibo & Serate" },
  { title: "È una buona forchetta e assaggia qualsiasi cibo strano", emoji: "🌮", category: "Cibo & Serate" },
  { title: "È schizzinoso/a a tavola e mangia pochissime cose", emoji: "🍽️", category: "Cibo & Serate" },
  { title: "Ama bere buon vino rosso o fare degustazioni", emoji: "🍷", category: "Cibo & Serate" },
  { title: "È completamente astemio/a (non beve mai alcolici)", emoji: "🧃", category: "Cibo & Serate" },
  { title: "Preferisce una birra al pub piuttosto che i locali chic", emoji: "🍺", category: "Cibo & Serate" },
  { title: "Ama andare a ballare in discoteca fino alle 4 di notte", emoji: "🕺", category: "Cibo & Serate" },
  { title: "Alle 22:30 crolla dal sonno sul divano", emoji: "🥱", category: "Cibo & Serate" },
  { title: "Ti ruba il cibo dal piatto al ristorante", emoji: "🍟", category: "Cibo & Serate" },
  { title: "Mangia piccantissimo in ogni piatto", emoji: "🌶️", category: "Cibo & Serate" },

  // Red & Green Flags
  { title: "Arriva sempre con 20 minuti di ritardo", emoji: "⏰", category: "Red & Green Flags" },
  { title: "Spacca il minuto ed è ultra puntuale", emoji: "⏱️", category: "Red & Green Flags" },
  { title: "Manda vocali su WhatsApp da 5 minuti l'uno", emoji: "🎙️", category: "Red & Green Flags" },
  { title: "Risponde ai messaggi dopo 4 ore perché non guarda il telefono", emoji: "📵", category: "Red & Green Flags" },
  { title: "Pubblica ogni singolo momento della giornata su Instagram/TikTok", emoji: "🤳", category: "Red & Green Flags" },
  { title: "Non ha nessun social network (zero Instagram e TikTok)", emoji: "👻", category: "Red & Green Flags" },
  { title: "È rimasto/a in ottimi rapporti di amicizia con l'ex", emoji: "💣", category: "Red & Green Flags" },
  { title: "Si ricorda ogni anniversario e fa regali super pensati", emoji: "🎁", category: "Red & Green Flags" },
  { title: "Si dimentica le date importanti e i compleanni", emoji: "🗓️", category: "Red & Green Flags" },
  { title: "Russa sonoramente tutta la notte", emoji: "🪚", category: "Red & Green Flags" },
  { title: "Ti lascia sempre l'ultimo boccone più buono del piatto", emoji: "🍕", category: "Red & Green Flags" },
  { title: "Fa mille foto prima di iniziare a mangiare al ristorante", emoji: "📸", category: "Red & Green Flags" },
  { title: "Parla tantissimo appena sveglio/a alle 7 di mattina", emoji: "📢", category: "Red & Green Flags" },
  { title: "Chiede scusa subito quando capisce di aver sbagliato", emoji: "💚", category: "Red & Green Flags" },
];

export function formatTrait(rawText: string, protagonist: Player): string {
  const female = protagonist === "andrea";
  return rawText
    .replace(/\blo\/la\b/gi, female ? "la" : "lo")
    .replace(/\bgli\/le\b/gi, female ? "le" : "gli")
    .replace(/([a-zA-ZàèéìòùÀÈÉÌÒÙ]+)o\/a\b/g, (_m, stem: string) => (female ? `${stem}a` : `${stem}o`));
}

export function computeOutcome(a: Vote, b: Vote): Outcome {
  if (a === b) return "perfect";
  if (a === "indiff" || b === "indiff") return "almost";
  return "opposite";
}
