/** Errori Firestore raggruppati in quello che conta per chi usa i coupon. */
export type CouponErrorKind = "permission" | "index" | "network" | "other";

export type CouponAction = "load" | "create" | "redeem" | "delete";

export const errorKind = (error: unknown): CouponErrorKind => {
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  switch (code) {
    case "permission-denied":
    case "unauthenticated":
      return "permission";
    // Per le query e quasi sempre un indice composito mancante o ancora in costruzione.
    case "failed-precondition":
      return "index";
    case "unavailable":
    case "deadline-exceeded":
      return "network";
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "network";
  return "other";
};

const MESSAGES: Record<CouponAction, Record<CouponErrorKind, string>> = {
  load: {
    permission: "Questi coupon sono solo per voi due e non riesco a riconoscerti. Prova a uscire e rientrare.",
    index: "Lo scrigno dei coupon si sta ancora sistemando. Riprova tra qualche minuto.",
    network: "La connessione si è presa una pausa. Appena torna, i coupon ricompaiono da soli.",
    other: "Qualcosa si è inceppato nel caricare i coupon. Riapri la pagina tra poco.",
  },
  create: {
    permission: "Il coupon non è partito: non ho il permesso di consegnarlo. Prova a uscire e rientrare.",
    index: "Lo scrigno dei coupon si sta ancora sistemando. Riprova tra qualche minuto.",
    network: "Il coupon è rimasto in tasca: la connessione non risponde. Riprova tra poco.",
    other: "Non sono riuscito a regalare il coupon. Riprova tra poco.",
  },
  redeem: {
    permission: "Questo coupon non si lascia strappare: forse è già stato riscattato o ritirato.",
    index: "Lo scrigno dei coupon si sta ancora sistemando. Riprova tra qualche minuto.",
    network: "Lo strappo non è arrivato: la connessione non risponde. Riprova tra poco.",
    other: "Riscatto non riuscito. Riprova tra poco.",
  },
  delete: {
    permission: "Non si può più ritirare: forse è già stato riscattato.",
    index: "Lo scrigno dei coupon si sta ancora sistemando. Riprova tra qualche minuto.",
    network: "Il coupon è ancora lì: la connessione non risponde. Riprova tra poco.",
    other: "Non sono riuscito a ritirarlo. Riprova tra poco.",
  },
};

export const couponErrorMessage = (action: CouponAction, error: unknown) => MESSAGES[action][errorKind(error)];

export const loadErrorMessage = (kind: CouponErrorKind) => MESSAGES.load[kind];
