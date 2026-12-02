import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAuth } from "./auth-context";
import { LoginScreen } from "./LoginScreen";
import { AuthSplash } from "./login/AuthSplash";

/**
 * Guardiano di tutte le route: splash mentre Firebase ripristina la sessione, login se non
 * c'e nessuno, altrimenti il sito. La URL non cambia, quindi dopo il login si resta sulla
 * route richiesta. Il sito compare solo a fine animazione di sblocco.
 */
export const RequireAuth = ({ children }: { children: ReactNode }) => {
  const { loading, user, person, signOut } = useAuth();
  const reduced = useReducedMotion();
  const [unlocking, setUnlocking] = useState(false);

  // Utente Firebase valido ma non riconosciuto (email diversa dalle due attese): fuori, niente accesso.
  const unknownUser = !loading && !!user && !person;

  useEffect(() => {
    if (unknownUser) void signOut().catch(() => undefined);
  }, [unknownUser, signOut]);

  const view = loading ? "splash" : !user || !person || unlocking ? "login" : "app";

  return (
    <AnimatePresence mode="wait" initial={false}>
      {view === "splash" && <AuthSplash key="splash" />}
      {view === "login" && (
        <motion.div key="login" exit={{ opacity: 0, transition: { duration: reduced ? 0.15 : 0.4 } }}>
          <LoginScreen onUnlockingChange={setUnlocking} />
        </motion.div>
      )}
      {view === "app" && (
        <motion.div
          key="app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0.2 : 0.6 }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
