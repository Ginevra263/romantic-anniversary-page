import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { HeartIcon } from "@/components/CuteIcons";
import FloatingHearts from "@/components/FloatingHearts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "./auth-context";
import { PEOPLE, PROFILES, type Person } from "./people";
import { failureMessage } from "./login/messages";
import { PasswordForm } from "./login/PasswordForm";
import { ProfileCard } from "./login/ProfileCard";
import { UnlockAnimation } from "./login/UnlockAnimation";

interface LoginScreenProps {
  /** true dall'invio della password alla fine dell'animazione di sblocco: il sito aspetta. */
  onUnlockingChange: (unlocking: boolean) => void;
}

/** Prima schermata: scegli il profilo, digita la parola segreta, guarda il lucchetto aprirsi. */
export const LoginScreen = ({ onUnlockingChange }: LoginScreenProps) => {
  const { signIn } = useAuth();
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<Person | null>(null);
  const [pending, setPending] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failures, setFailures] = useState(0);

  const choose = (person: Person | null) => {
    setSelected(person);
    setError(null);
    setFailures(0);
  };

  const handleSubmit = async (password: string) => {
    if (!selected || pending) return;
    setPending(true);
    setError(null);
    onUnlockingChange(true);
    const result = await signIn(selected, password);
    setPending(false);
    // `in` invece di `result.ok`: con strictNullChecks spento il narrowing sul booleano non funziona.
    if ("reason" in result) {
      onUnlockingChange(false);
      setError(failureMessage(result.reason, selected, failures));
      setFailures((n) => n + 1);
      return;
    }
    setUnlocked(true);
  };

  const subtitle = selected
    ? "Dimmi la parola segreta e ti apro 🔐"
    : "Scegli il tuo profilo per entrare nel nostro posticino 💞";

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-background via-primary/5 to-accent/10 px-4 py-10">
      <FloatingHearts />

      <AnimatePresence mode="wait">
        {unlocked && selected ? (
          <UnlockAnimation key="unlock" profile={PROFILES[selected]} onComplete={() => onUnlockingChange(false)} />
        ) : (
          <motion.div
            key="login"
            className="relative z-40 flex w-full max-w-md flex-col items-center"
            exit={{ opacity: 0, scale: reduced ? 1 : 0.94, transition: { duration: 0.25 } }}
          >
            <motion.div
              className="mb-8 flex flex-col items-center text-center"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
            >
              <HeartIcon face className="mb-3 h-14 w-14 animate-heartbeat motion-reduce:animate-none" />
              <h1 className="font-script text-5xl text-primary sm:text-6xl">Toc toc... chi è?</h1>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={subtitle}
                  className="mt-3 max-w-xs font-cute text-base text-muted-foreground sm:text-lg"
                  initial={{ opacity: 0, y: reduced ? 0 : 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduced ? 0 : -6 }}
                  transition={{ duration: 0.2 }}
                >
                  {subtitle}
                </motion.p>
              </AnimatePresence>
            </motion.div>

            <LayoutGroup>
              <motion.div
                layout
                className={cn("grid w-full gap-4 sm:gap-6", selected ? "grid-cols-1 justify-items-center" : "grid-cols-2")}
              >
                <AnimatePresence mode="popLayout">
                  {PEOPLE.filter((p) => !selected || p === selected).map((p, i) => (
                    <ProfileCard
                      key={p}
                      profile={PROFILES[p]}
                      index={i}
                      selected={selected === p}
                      onSelect={() => choose(p)}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>

              <AnimatePresence>
                {selected && (
                  <motion.div key="password" layout className="mt-6 flex w-full flex-col items-center gap-3">
                    <PasswordForm
                      key={selected}
                      pending={pending}
                      error={error}
                      failures={failures}
                      onSubmit={(password) => void handleSubmit(password)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => choose(null)}
                      disabled={pending}
                      className="rounded-full font-cute text-muted-foreground hover:bg-secondary hover:text-primary"
                    >
                      <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                      Cambia profilo
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </LayoutGroup>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
};
