import type { SignInResult } from "../auth-context";
import type { Person } from "../people";

type FailureReason = Extract<SignInResult, { ok: false }>["reason"];

const wrongPassword = (person: Person): readonly string[] => [
  person === "ginevra" ? "Mmm, non è lei... riprova amore 💕" : "Mmm, non è lui... riprova amore 💕",
  "Quasi! Il cuore ha sbagliato tasto, riprova 💗",
  "Il lucchetto fa i capricci... ritenta 🥺",
];

/** Messaggio tenero per un tentativo fallito; `attempt` fa ruotare le frasi per la password sbagliata. */
export const failureMessage = (reason: FailureReason, person: Person, attempt: number): string => {
  if (reason === "network") return "Internet si è addormentato 😴 Controlla la connessione e riprova.";
  if (reason === "unknown") return "Qualcosa è andato storto 🙈 Riprova tra un attimo.";
  const options = wrongPassword(person);
  return options[attempt % options.length];
};
