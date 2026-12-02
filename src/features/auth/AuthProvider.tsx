import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut as fbSignOut, type User } from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { auth } from "@/lib/firebase";
import { AuthContext, type AuthState, type SignInResult } from "./auth-context";
import { emailFor, firebasePasswordFrom, personFromEmail, type Person } from "./people";

const WRONG_PASSWORD_CODES = new Set([
  "auth/wrong-password",
  "auth/invalid-credential",
  "auth/invalid-login-credentials",
  "auth/user-not-found",
  "auth/missing-password",
]);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        setLoading(false);
      }),
    [],
  );

  const signIn = useCallback(async (person: Person, password: string): Promise<SignInResult> => {
    if (!password.trim()) return { ok: false, reason: "wrong-password" };
    try {
      await signInWithEmailAndPassword(auth, emailFor(person), firebasePasswordFrom(password));
      return { ok: true };
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : "";
      if (WRONG_PASSWORD_CODES.has(code)) return { ok: false, reason: "wrong-password" };
      if (code === "auth/network-request-failed") return { ok: false, reason: "network" };
      return { ok: false, reason: "unknown" };
    }
  }, []);

  const signOut = useCallback(() => fbSignOut(auth), []);

  const value = useMemo<AuthState>(
    () => ({ loading, user, person: personFromEmail(user?.email), signIn, signOut }),
    [loading, user, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
