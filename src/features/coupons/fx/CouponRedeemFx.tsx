import { useEffect, useMemo, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Confetti, { type ConfettiHandle } from "@/components/piu-meno/Confetti";
import { FxOverlay } from "./FxOverlay";
import { FxTicket, InkFilter, SkipButton, UsedStamp, type FxCoupon } from "./FxArt";
import { LottieFx } from "./LottieFx";
import { preloadLottie } from "./lottie";
import { haptic, useDoneOnce, useSticky, useTimeline, useTimeout, type Step } from "./hooks";

export interface CouponRedeemFxProps {
  open: boolean;
  coupon: { title: string; emoji: string; theme: string } | null;
  onDone: () => void;
}

const ORDER = ["enter", "stamp", "text"] as const;
type Phase = (typeof ORDER)[number];

const STEPS: Step<Phase>[] = [
  [380, "stamp"],
  [820, "text"],
];
/** Il timbro cade in ~120ms: l'impatto (shake, coriandoli, vibrazione) arriva qui. */
const IMPACT_MS = 120;
const DONE_MS = 2250;
const REDUCED_STEPS: Step<Phase>[] = [[60, "text"]];
const REDUCED_DONE_MS = 600;

const MESSAGES = [
  "Promessa mantenuta, cuore pieno 💞",
  "Goditelo: te lo sei proprio meritato",
  "Un altro ricordo bello, insieme 💗",
  "Detto, fatto. Con tutto l'amore",
  "Questo momento è solo vostro ✨",
];

/** Effetto a schermo intero dopo il riscatto: timbro USATO, scossa, cuori. ~2.2s, poi onDone. */
export function CouponRedeemFx({ open, coupon, onDone }: CouponRedeemFxProps) {
  const reduced = useReducedMotion() ?? false;
  const shown = useSticky<FxCoupon>(coupon);
  const visible = open && !!coupon;
  const done = useDoneOnce(open, onDone);
  const { phase } = useTimeline<Phase>(visible, "enter", reduced ? REDUCED_STEPS : STEPS);
  useTimeout(visible, reduced ? REDUCED_DONE_MS : DONE_MS, done);
  const confetti = useRef<ConfettiHandle>(null);

  // Nuovo messaggio a ogni apertura.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const message = useMemo(() => MESSAGES[Math.floor(Math.random() * MESSAGES.length)], [visible]);

  useEffect(() => preloadLottie(["heart-burst"]), []);
  useEffect(() => {
    if (!visible || reduced || phase !== "stamp") return;
    const t = window.setTimeout(() => {
      haptic(28);
      confetti.current?.fire();
    }, IMPACT_MS);
    return () => window.clearTimeout(t);
  }, [visible, phase, reduced]);

  const idx = ORDER.indexOf(phase);
  const at = (p: Phase) => idx >= ORDER.indexOf(p);
  const impact = IMPACT_MS / 1000;

  return (
    <FxOverlay open={visible} label="Coupon riscattato" onTap={done} onEscape={done}>
      <InkFilter />
      <p className="sr-only" role="status" aria-live="polite">
        {at("stamp") && shown ? `Coupon "${shown.title}" riscattato. ${message}` : ""}
      </p>
      {shown && (
        <div className="relative flex w-full flex-1 flex-col items-center justify-center">
          {!reduced && (
            <motion.div
              aria-hidden="true"
              className="fx-glow pointer-events-none absolute left-1/2 top-1/2 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 0.9, scale: at("stamp") ? [1, 1.25, 1.05] : 1 }}
              transition={{ duration: 0.6, delay: at("stamp") ? impact : 0 }}
            />
          )}

          <div className="relative w-[min(86vw,320px)]">
            {/* Cuore Lottie che scoppia sopra al biglietto */}
            {!reduced && at("stamp") && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-[6.5rem] left-1/2 z-10 h-36 w-36 -translate-x-1/2"
              >
                <LottieFx name="heart-burst" play speed={1.1} className="h-full w-full" />
              </div>
            )}

            <motion.div
              className="relative"
              initial={reduced ? { opacity: 0 } : { y: 50, scale: 0.7, opacity: 0, rotate: 5 }}
              animate={
                reduced
                  ? { opacity: 1 }
                  : at("stamp")
                    ? { y: 0, scale: 1, opacity: 1, x: [0, -13, 11, -8, 5, -2, 0], rotate: [-2, -5, 2, -4, 0, -2, -2] }
                    : { y: 0, scale: 1, opacity: 1, rotate: -2 }
              }
              transition={
                reduced
                  ? { duration: 0.2 }
                  : at("stamp")
                    ? { x: { duration: 0.5, delay: impact }, rotate: { duration: 0.5, delay: impact }, default: { type: "spring", stiffness: 260, damping: 18 } }
                    : { type: "spring", stiffness: 260, damping: 18 }
              }
            >
              <FxTicket coupon={shown} caption="Coupon riscattato" used={at("stamp")}>
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <motion.div
                    className="text-rose-600 mix-blend-multiply"
                    initial={reduced ? { opacity: 1, scale: 1, rotate: -12 } : { opacity: 0, scale: 3.2, rotate: -34 }}
                    animate={at("stamp") || reduced ? { opacity: 1, scale: 1, rotate: -12 } : { opacity: 0, scale: 3.2, rotate: -34 }}
                    transition={{ type: "spring", stiffness: 700, damping: 26, mass: 0.9 }}
                  >
                    <UsedStamp />
                  </motion.div>
                </div>
              </FxTicket>
              {/* Lampo all'impatto */}
              {!reduced && at("stamp") && (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[1.4rem] bg-white"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.6, 0] }}
                  transition={{ duration: 0.35, delay: impact }}
                />
              )}
            </motion.div>
          </div>

          <div className="relative mt-10 min-h-[6rem] px-2 text-center">
            {at("text") && (
              <motion.div
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={reduced ? { duration: 0.2 } : { type: "spring", stiffness: 300, damping: 18 }}
              >
                <p className="fx-title font-script text-[2.5rem] font-bold leading-none text-white">Riscattato!</p>
                <p className="fx-title mt-3 font-cute text-lg text-rose-50/95">{message}</p>
              </motion.div>
            )}
          </div>
        </div>
      )}
      {shown && !reduced && <SkipButton onSkip={done} />}
      {!reduced && <Confetti ref={confetti} />}
    </FxOverlay>
  );
}
