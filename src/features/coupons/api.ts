import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { otherPerson, type Person } from "@/features/auth/people";
import { errorKind, type CouponErrorKind } from "./errors";
import { LIMITS, themeOf, type Coupon, type CouponDraft } from "./model";

const coupons = collection(db, "coupons");

const toCoupon = (snap: QueryDocumentSnapshot<DocumentData>): Coupon => {
  // "estimate": i timestamp appena scritti hanno subito un valore locale invece di null.
  const d = snap.data({ serverTimestamps: "estimate" });
  return {
    id: snap.id,
    from: d.from,
    to: d.to,
    title: d.title ?? "",
    description: d.description ?? "",
    emoji: d.emoji ?? "💖",
    theme: themeOf(d.theme).id,
    createdAt: d.createdAt ?? null,
    status: d.status === "redeemed" ? "redeemed" : "active",
    redeemedAt: d.redeemedAt ?? null,
    seenAt: d.seenAt ?? null,
    redeemNote: d.redeemNote ?? null,
    custom: d.custom === true,
  };
};

export interface CouponList {
  items: Coupon[];
  /** Vero finche non c'e niente di affidabile da mostrare (nemmeno dalla cache). */
  loading: boolean;
  error: CouponErrorKind | null;
  /** I dati arrivano dalla cache locale: offline o in attesa del server. */
  fromCache: boolean;
}

/** Coupon ricevuti (`to`) o regalati (`from`) dalla persona, piu recenti prima, in tempo reale. */
export const useCoupons = (field: "from" | "to", person: Person | null): CouponList => {
  const [state, setState] = useState<CouponList>({ items: [], loading: true, error: null, fromCache: false });

  useEffect(() => {
    if (!person) {
      setState({ items: [], loading: false, error: null, fromCache: false });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    const q = query(coupons, where(field, "==", person), orderBy("createdAt", "desc"));
    return onSnapshot(
      q,
      // Con i metadati si sa quando il server conferma: un elenco vuoto preso solo dalla cache
      // non vuol dire "nessun coupon", quindi resta in caricamento.
      { includeMetadataChanges: true },
      (snap) => {
        const fromCache = snap.metadata.fromCache;
        setState({
          items: snap.docs.map(toCoupon),
          loading: snap.empty && fromCache,
          error: null,
          fromCache,
        });
      },
      (err) => setState((s) => ({ ...s, loading: false, error: errorKind(err) })),
    );
  }, [field, person]);

  return state;
};

/**
 * La promessa si risolve solo quando il server conferma (offline puo restare in attesa a lungo):
 * la scrittura locale e immediata, quindi la UI non deve aspettarla.
 */
export const createCoupon = (me: Person, draft: CouponDraft) => {
  const title = draft.title.trim();
  if (!title) throw new Error("empty-title");
  return addDoc(coupons, {
    from: me,
    to: otherPerson(me),
    title: title.slice(0, LIMITS.title),
    description: draft.description.trim().slice(0, LIMITS.description),
    emoji: draft.emoji,
    theme: draft.theme,
    createdAt: serverTimestamp(),
    status: "active",
    redeemedAt: null,
    seenAt: null,
    redeemNote: null,
    custom: draft.custom,
  });
};

/** Il destinatario lo segna come visto: le regole lo permettono una volta sola. */
export const markSeen = (id: string) => updateDoc(doc(coupons, id), { seenAt: serverTimestamp() });

/**
 * Riscatto: la nota viaggia nello stesso update (le regole non accettano una nota scritta dopo).
 * `seenAt` non si tocca mai qui: le regole lo accettano solo da null, e una copia vecchia del
 * coupon potrebbe credere null un valore gia scritto da `markSeen`. Lo segna `markSeen`, che
 * resta valido anche dopo il riscatto.
 */
export const redeemCoupon = (id: string, note: string) => {
  const trimmed = note.trim().slice(0, LIMITS.redeemNote);
  return updateDoc(doc(coupons, id), {
    status: "redeemed",
    redeemedAt: serverTimestamp(),
    ...(trimmed ? { redeemNote: trimmed } : {}),
  });
};

/** Chi l'ha regalato puo ritirarlo finche non e stato riscattato. */
export const deleteCoupon = (id: string) => deleteDoc(doc(coupons, id));
