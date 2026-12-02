import { createContext, useContext } from "react";
import type { User } from "firebase/auth";
import type { Person } from "./people";

export type SignInResult = { ok: true } | { ok: false; reason: "wrong-password" | "network" | "unknown" };

export interface AuthState {
  /** true finche Firebase non ha ripristinato la sessione. */
  loading: boolean;
  user: User | null;
  /** Identita ricavata dall'email dell'utente Firebase. */
  person: Person | null;
  signIn: (person: Person, password: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

export const useAuth = (): AuthState => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth va usato dentro <AuthProvider>");
  return ctx;
};
