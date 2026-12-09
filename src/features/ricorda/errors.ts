import { errorKind, type CouponErrorKind } from "@/features/coupons/errors";

export type RicordaErrorKind = CouponErrorKind;
export type RicordaAction = "load" | "create" | "update" | "seen" | "delete";

const MESSAGES: Record<RicordaAction, Record<RicordaErrorKind, string>> = {
  load: {
    permission: "Queste card sono solo per voi due e non riesco a riconoscerti. Prova a uscire e rientrare.",
    index: "Le card di Ricorda si stanno ancora sistemando. Riprova tra qualche minuto.",
    network: "La connessione si è presa una pausa. Appena torna, le card ricompaiono da soli.",
    other: "Qualcosa si è inceppato nel caricare le card. Riapri la pagina tra poco.",
  },
  create: {
    permission: "Non posso salvare la card: solo Ginevra può creare le card di Ricorda.",
    index: "Le card di Ricorda si stanno ancora sistemando. Riprova tra qualche minuto.",
    network: "La card non è ancora partita: la connessione non risponde. Riprova tra poco.",
    other: "Non sono riuscito a creare la card. Riprova tra poco.",
  },
  update: {
    permission: "Non posso modificare questa card: prova a uscire e rientrare.",
    index: "Le card di Ricorda si stanno ancora sistemando. Riprova tra qualche minuto.",
    network: "La modifica non è partita: la connessione non risponde. Riprova tra poco.",
    other: "Non sono riuscito a salvare le modifiche. Riprova tra poco.",
  },
  seen: {
    permission: "Non riesco a segnare la card come letta.",
    index: "Le card di Ricorda si stanno ancora sistemando. Riprova tra qualche minuto.",
    network: "Connessione assente: riprova tra poco.",
    other: "Qualcosa è andato storto. Riprova tra poco.",
  },
  delete: {
    permission: "Non posso eliminare questa card: prova a uscire e rientrare.",
    index: "Le card di Ricorda si stanno ancora sistemando. Riprova tra qualche minuto.",
    network: "La card è ancora lì: la connessione non risponde. Riprova tra poco.",
    other: "Non sono riuscito a eliminare la card. Riprova tra poco.",
  },
};

export const ricordaErrorMessage = (action: RicordaAction, error: unknown) =>
  MESSAGES[action][errorKind(error)];

export const loadRicordaErrorMessage = (kind: RicordaErrorKind) => MESSAGES.load[kind];
