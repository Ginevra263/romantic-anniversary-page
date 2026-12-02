import { PROFILES, type Person } from "./people";

const FALLBACK = { name: "Amore", emoji: "💖", gradient: "from-pink-400 to-rose-500" };

/** Nome, emoji e gradiente del profilo; un fallback se l'email non corrisponde a nessuno dei due. */
export const profileLook = (person: Person | null) => (person ? PROFILES[person] : FALLBACK);
