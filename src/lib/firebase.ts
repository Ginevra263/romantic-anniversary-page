import { initializeApp } from "firebase/app";
import { browserLocalPersistence, initializeAuth } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";
import { firebaseConfig } from "./firebase-config";

export const firebaseApp = initializeApp(firebaseConfig);

// Persistenza locale: si resta loggati anche chiudendo il browser.
export const auth = initializeAuth(firebaseApp, { persistence: browserLocalPersistence });

const hasIndexedDb = () => {
  try {
    return typeof indexedDB !== "undefined" && indexedDB !== null;
  } catch {
    return false;
  }
};

/**
 * Cache su IndexedDB condivisa tra le schede: offline si vedono i coupon gia scaricati
 * e le scritture fatte offline sopravvivono a una ricarica. Senza IndexedDB (navigazione
 * privata di alcuni browser) si ripiega sulla cache in memoria.
 */
const createDb = (): Firestore => {
  try {
    return initializeFirestore(firebaseApp, {
      localCache: hasIndexedDb()
        ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
        : memoryLocalCache(),
    });
  } catch {
    // Gia inizializzato (es. ricarica a caldo in sviluppo): si riusa l'istanza esistente.
    return getFirestore(firebaseApp);
  }
};

export const db = createDb();
