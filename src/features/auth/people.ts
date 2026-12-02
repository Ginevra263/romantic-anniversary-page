export type Person = "andrea" | "ginevra";

export const PEOPLE: readonly Person[] = ["andrea", "ginevra"] as const;

export interface PersonProfile {
  id: Person;
  name: string;
  emoji: string;
  /** Classi Tailwind del gradiente dell'avatar. */
  gradient: string;
  /** Messaggio di benvenuto dopo lo sblocco. */
  greeting: string;
}

export const PROFILES: Record<Person, PersonProfile> = {
  andrea: {
    id: "andrea",
    name: "Andrea",
    emoji: "🐻",
    gradient: "from-rose-400 to-fuchsia-500",
    greeting: "Bentornato, amore!",
  },
  ginevra: {
    id: "ginevra",
    name: "Ginevra",
    emoji: "🐰",
    gradient: "from-pink-400 to-rose-500",
    greeting: "Bentornata, principessa!",
  },
};

const EMAIL_DOMAIN = "romantic-anniversary.app";

export const emailFor = (person: Person) => `${person}@${EMAIL_DOMAIN}`;

/** La password Firebase e derivata da quella digitata (case-insensitive). */
export const firebasePasswordFrom = (input: string) => `${input.trim().toLowerCase()}-ti-amo`;

export const personFromEmail = (email: string | null | undefined): Person | null => {
  const local = email?.toLowerCase().split("@")[0];
  return PEOPLE.find((p) => p === local) ?? null;
};

export const otherPerson = (person: Person): Person => (person === "andrea" ? "ginevra" : "andrea");
