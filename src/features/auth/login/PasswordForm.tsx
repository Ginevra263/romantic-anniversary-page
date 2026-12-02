import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { motion, useAnimationControls, useReducedMotion, type TargetAndTransition } from "framer-motion";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { HeartIcon } from "@/components/CuteIcons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface PasswordFormProps {
  pending: boolean;
  error: string | null;
  /** Cresce a ogni tentativo fallito: fa partire lo shake. */
  failures: number;
  onSubmit: (password: string) => void;
}

const SHAKE: TargetAndTransition = {
  x: [0, -14, 12, -9, 6, -3, 0],
  rotate: [0, -2, 2, -1, 1, 0, 0],
  transition: { duration: 0.55, ease: "easeInOut" },
};

/** Campo password con mostra/nascondi; shake simpatico quando la parola segreta e sbagliata. */
export const PasswordForm = ({ pending, error, failures, onSubmit }: PasswordFormProps) => {
  const reduced = useReducedMotion();
  const controls = useAnimationControls();
  const inputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const inputId = useId();
  const errorId = useId();

  useEffect(() => {
    if (failures === 0) return;
    inputRef.current?.focus();
    inputRef.current?.select();
    if (!reduced) void controls.start(SHAKE);
  }, [failures, reduced, controls]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (password && !pending) onSubmit(password);
  };

  return (
    <motion.div
      className="w-full"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.15 }}
    >
      <motion.form
        animate={controls}
        onSubmit={handleSubmit}
        noValidate
        className="cute-card romantic-shadow w-full space-y-3 p-5"
      >
        <Label htmlFor={inputId} className="block text-center font-cute text-base text-primary">
          La nostra parola segreta 🔐
        </Label>
        <div className="relative">
          <Input
            ref={inputRef}
            id={inputId}
            type={visible ? "text" : "password"}
            autoFocus
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="Shh..."
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            readOnly={pending}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
            className={cn(
              "h-12 rounded-full border-2 pl-5 pr-12 text-base md:text-base",
              error && "border-accent",
            )}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Nascondi la parola segreta" : "Mostra la parola segreta"}
            aria-pressed={visible}
            className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {visible ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        <p id={errorId} aria-live="polite" className="min-h-[1.5rem] text-center text-sm font-medium text-primary">
          {error}
        </p>

        <Button
          type="submit"
          disabled={!password || pending}
          aria-busy={pending}
          className="h-12 w-full rounded-full text-base romantic-shadow"
        >
          {pending ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
              Apro il lucchetto...
            </>
          ) : (
            <>
              <HeartIcon className="mr-2 h-5 w-5" />
              Entra
            </>
          )}
        </Button>
      </motion.form>
    </motion.div>
  );
};
