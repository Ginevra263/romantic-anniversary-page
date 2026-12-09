import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Person } from "@/features/auth/people";
import { errorKind } from "@/features/coupons/errors";
import { type RicordaErrorKind } from "./errors";
import { RICORDA_LIMITS, themeOf, type RememberCard, type RememberCardDraft } from "./model";

const ricordaCollection = collection(db, "ricorda");

const toRememberCard = (snap: QueryDocumentSnapshot<DocumentData>): RememberCard => {
  const d = snap.data({ serverTimestamps: "estimate" });
  return {
    id: snap.id,
    from: d.from === "andrea" ? "andrea" : "ginevra",
    to: d.to === "ginevra" ? "ginevra" : "andrea",
    title: d.title ?? "",
    description: d.description ?? "",
    emoji: d.emoji ?? "💭",
    theme: themeOf(d.theme).id,
    createdAt: d.createdAt ?? null,
    seenAt: d.seenAt ?? null,
  };
};

export interface RicordaList {
  items: RememberCard[];
  loading: boolean;
  error: RicordaErrorKind | null;
  fromCache: boolean;
}

/** Tutte le card di Ricorda (create da Ginevra per Andrea), dalla piu recente, in tempo reale. */
export const useRicordaCards = (enabled: boolean): RicordaList => {
  const [state, setState] = useState<RicordaList>({
    items: [],
    loading: true,
    error: null,
    fromCache: false,
  });

  useEffect(() => {
    if (!enabled) {
      setState({ items: [], loading: false, error: null, fromCache: false });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    const q = query(ricordaCollection, orderBy("createdAt", "desc"));
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const fromCache = snap.metadata.fromCache;
        setState({
          items: snap.docs.map(toRememberCard),
          loading: snap.empty && fromCache,
          error: null,
          fromCache,
        });
      },
      (err) => setState((s) => ({ ...s, loading: false, error: errorKind(err) })),
    );
  }, [enabled]);

  return state;
};

export interface CreatedRicordaCard {
  id: string;
  pending: Promise<void>;
}

/** Solo Ginevra puo creare una nuova card Ricorda per Andrea. */
export const createRicordaCard = (draft: RememberCardDraft): CreatedRicordaCard => {
  const title = draft.title.trim();
  if (!title) throw new Error("empty-title");
  const ref = doc(ricordaCollection);
  const pending = setDoc(ref, {
    from: "ginevra",
    to: "andrea",
    title: title.slice(0, RICORDA_LIMITS.title),
    description: draft.description.trim().slice(0, RICORDA_LIMITS.description),
    emoji: draft.emoji,
    theme: draft.theme,
    createdAt: serverTimestamp(),
    seenAt: null,
  });
  return { id: ref.id, pending };
};

/** Solo Ginevra puo modificare una card Ricorda esistente. */
export const updateRicordaCard = (id: string, draft: RememberCardDraft) => {
  const title = draft.title.trim();
  if (!title) throw new Error("empty-title");
  return updateDoc(doc(ricordaCollection, id), {
    title: title.slice(0, RICORDA_LIMITS.title),
    description: draft.description.trim().slice(0, RICORDA_LIMITS.description),
    emoji: draft.emoji,
    theme: draft.theme,
  });
};

/** Andrea segna una card come vista (una sola volta, come permesso dalle regole). */
export const markRicordaSeen = (id: string) =>
  updateDoc(doc(ricordaCollection, id), { seenAt: serverTimestamp() });

/** Solo Ginevra puo eliminare una card Ricorda. */
export const deleteRicordaCard = (id: string) => deleteDoc(doc(ricordaCollection, id));

/** Numero di card nuove non ancora viste da Andrea, per il badge sul menu. */
export const useUnseenRicordaCount = (person: Person | null): number => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (person !== "andrea") {
      setCount(0);
      return;
    }
    const q = query(ricordaCollection, where("seenAt", "==", null));
    return onSnapshot(
      q,
      (snap) => setCount(snap.size),
      () => setCount(0),
    );
  }, [person]);

  return count;
};
