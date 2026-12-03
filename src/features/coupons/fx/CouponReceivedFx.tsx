import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import Confetti, { type ConfettiHandle } from "@/components/piu-meno/Confetti";
import { FxOverlay } from "./FxOverlay";
import { FxTicket } from "./FxArt";
import { LottieFx } from "./LottieFx";
import { preloadLottie } from "./lottie";
import { haptic, useDoneOnce, useSticky, useTimeline, type Step } from "./hooks";

interface ReceivedCoupon {
  id: string;
  title: string;
  emoji: string;
  theme: string;
  description?: string;
}

export interface CouponReceivedFxProps {
  open: boolean;
  coupons: ReceivedCoupon[];
  senderName: string;
  onDone: () => void;
}

const ORDER = ["arrive", "shake", "open", "burst", "reveal"] as const;
type Phase = (typeof ORDER)[number];

/** Regia: il regalo cade, trema, si apre (Lottie), esplode in cuori, escono i coupon. */
const STEPS: Step<Phase>[] = [
  [650, "shake"],
  [1450, "open"],
  [2130, "burst"],
  [2330, "reveal"],
];
const NO_STEPS: Step<Phase>[] = [];

/** Effetto per chi riceve coupon nuovi. Non si chiude da solo: "Vedi i miei coupon" o Esc chiamano onDone. */
export function CouponReceivedFx({ open, coupons, senderName, onDone }: CouponReceivedFxProps) {
  const reduced = useReducedMotion() ?? false;
  const shown = useSticky(coupons.length ? coupons : null) ?? [];
  const visible = open && coupons.length > 0;
  const done = useDoneOnce(open, onDone);
  const { phase, jump } = useTimeline<Phase>(visible, reduced ? "reveal" : "arrive", reduced ? NO_STEPS : STEPS);
  const [index, setIndex] = useState(0);
  const confetti = useRef<ConfettiHandle>(null);
  const cta = useRef<HTMLButtonElement>(null);
  const burstFired = useRef(false);

  const idx = ORDER.indexOf(phase);
  const at = (p: Phase) => idx >= ORDER.indexOf(p);
  const revealed = at("reveal");
  const n = shown.length;

  useEffect(() => preloadLottie(["gift-box-open", "heart-confetti"]), []);
  useEffect(() => {
    if (visible) {
      setIndex(0);
      burstFired.current = false;
    }
  }, [visible]);
  useEffect(() => {
    if (!visible || reduced || !at("burst") || burstFired.current) return;
    burstFired.current = true;
    haptic(30);
    confetti.current?.fire();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, phase, reduced]);
  useEffect(() => {
    if (!visible || !revealed) return;
    const t = window.setTimeout(() => cta.current?.focus({ preventScroll: true }), reduced ? 50 : 700);
    return () => window.clearTimeout(t);
  }, [visible, revealed, reduced]);

  const go = (d: number) => setIndex((i) => Math.min(n - 1, Math.max(0, i + d)));
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!revealed) return;
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
  };

  const title = `Hai ricevuto ${n} coupon da ${senderName}!`;

  return (
    <FxOverlay
      open={visible}
      label={`Coupon nuovi da ${senderName}`}
      onTap={revealed ? undefined : () => jump("reveal")}
      onEscape={done}
      onKeyDown={onKeyDown}
    >
      <p className="sr-only" role="status" aria-live="polite">
        {revealed ? title : ""}
      </p>

      {/* Raggi di luce dietro a tutto, dall'esplosione in poi */}
      {!reduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[44%] h-[150vmax] w-[150vmax] -translate-x-1/2 -translate-y-1/2"
          initial={{ opacity: 0 }}
          animate={{ opacity: at("burst") ? 1 : 0 }}
          transition={{ duration: 0.6 }}
        >
          <motion.div
            className="fx-rays h-full w-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
          />
        </motion.div>
      )}
      {!reduced && at("burst") && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <LottieFx name="heart-confetti" play cover className="h-full w-full" />
        </div>
      )}

      {/* Intestazione */}
      <div className="relative z-10 mt-[4vh] min-h-[6.5rem] w-full max-w-sm px-2 text-center">
        {revealed ? (
          <motion.h2
            className="fx-title font-script text-[2.3rem] font-bold leading-[1.05] text-white"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -20, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={reduced ? { duration: 0.2 } : { type: "spring", stiffness: 300, damping: 17 }}
          >
            {title}
          </motion.h2>
        ) : (
          <motion.p
            className="fx-title font-cute text-xl font-semibold text-white/95"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: [0, 1, 0.75, 1], y: 0 }}
            transition={{ duration: 1.4, delay: 0.3 }}
          >
            C'è una sorpresa per te… 💝
          </motion.p>
        )}
      </div>

      {/* Palco: regalo, poi carosello */}
      <div className="relative z-10 grid w-full flex-1 place-items-center">
        {!reduced && (
          <motion.div
            aria-hidden="true"
            className="fx-glow pointer-events-none col-start-1 row-start-1 h-[24rem] w-[24rem] rounded-full"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{
              opacity: revealed ? 0.55 : at("shake") ? [0.6, 1, 0.6] : 0.6,
              scale: at("burst") ? 1.4 : at("shake") ? [1, 1.12, 1] : 1,
            }}
            transition={at("shake") && !at("burst") ? { duration: 0.8, repeat: Infinity } : { duration: 0.5 }}
          />
        )}

        {!reduced && <Gift at={at} leaving={revealed} />}

        {revealed && (
          <Carousel coupons={shown} senderName={senderName} index={index} onMove={go} reduced={reduced} />
        )}
      </div>

      {/* Indicatori e azione */}
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-5 pb-2">
        {revealed && n > 1 && (
          <motion.div
            className="flex items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: reduced ? 0 : 0.3 + Math.min(n, 6) * 0.18 }}
          >
            {shown.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Coupon ${i + 1} di ${n}`}
                aria-current={i === index}
                className="grid h-6 place-items-center rounded-full px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                <span
                  className={cn(
                    "block h-2 rounded-full transition-all duration-300",
                    i === index ? "w-6 bg-white" : "w-2 bg-white/45",
                  )}
                />
              </button>
            ))}
          </motion.div>
        )}
        {revealed && (
          <motion.button
            ref={cta}
            type="button"
            onClick={done}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileTap={{ scale: 0.95 }}
            transition={
              reduced
                ? { duration: 0.2 }
                : { type: "spring", stiffness: 320, damping: 20, delay: 0.45 + Math.min(n, 6) * 0.18 }
            }
            className="h-14 w-full max-w-xs rounded-full bg-white font-cute text-lg font-bold text-rose-600 shadow-[0_10px_30px_rgb(76_5_25/0.4)] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
          >
            Vedi i miei coupon 💌
          </motion.button>
        )}
        {!revealed && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              jump("reveal");
            }}
            className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/70 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white/80"
          >
            Tocca per aprire
          </button>
        )}
      </div>

      {!reduced && <Confetti ref={confetti} />}
    </FxOverlay>
  );
}

function Gift({ at, leaving }: { at: (p: Phase) => boolean; leaving: boolean }) {
  const fallback = (
    <span className="grid h-full w-full place-items-center text-[8.5rem] leading-none drop-shadow-[0_12px_20px_rgb(76_5_25/0.35)]">
      🎁
    </span>
  );
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none col-start-1 row-start-1 h-60 w-60"
      initial={{ y: -320, scale: 0.6, opacity: 0, rotate: 0 }}
      animate={
        leaving
          ? { y: 170, scale: 0.45, opacity: 0, rotate: 0 }
          : at("open")
            ? { y: 0, scale: 1.08, opacity: 1, rotate: 0 }
            : at("shake")
              ? { y: 0, scale: [1, 1.04, 0.98, 1.05, 1], opacity: 1, rotate: [0, -9, 9, -7, 7, -4, 4, 0] }
              : { y: 0, scale: 1, opacity: 1, rotate: 0 }
      }
      transition={
        leaving
          ? { duration: 0.45, ease: "easeIn" }
          : at("open")
            ? { type: "spring", stiffness: 300, damping: 15 }
            : at("shake")
              ? { duration: 0.75, ease: "easeInOut" }
              : { type: "spring", stiffness: 210, damping: 13 }
      }
    >
      <LottieFx
        name="gift-box-open"
        play={at("open")}
        className="h-full w-full"
        fallback={fallback}
      />
    </motion.div>
  );
}

function Carousel({
  coupons,
  senderName,
  index,
  onMove,
  reduced,
}: {
  coupons: ReceivedCoupon[];
  senderName: string;
  index: number;
  onMove: (d: number) => void;
  reduced: boolean;
}) {
  const n = coupons.length;
  const [entering, setEntering] = useState(!reduced);
  useEffect(() => {
    if (!entering) return;
    const t = window.setTimeout(() => setEntering(false), 400 + Math.min(n, 6) * 180);
    return () => window.clearTimeout(t);
  }, [entering, n]);

  return (
    <motion.div
      className={cn("col-start-1 row-start-1 grid w-[min(84vw,320px)] place-items-center", n > 1 && "cursor-grab active:cursor-grabbing")}
      style={{ touchAction: "pan-y" }}
      drag={n > 1 ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.45}
      onDragEnd={(_, info) => {
        const swipe = info.offset.x + info.velocity.x * 0.2;
        if (swipe < -60) onMove(1);
        else if (swipe > 60) onMove(-1);
      }}
      aria-roledescription={n > 1 ? "carosello" : undefined}
    >
      {coupons.map((c, i) => {
        const d = i - index;
        const far = Math.abs(d) > 1;
        return (
          <motion.div
            key={c.id}
            role="group"
            aria-roledescription={n > 1 ? "coupon" : undefined}
            aria-label={n > 1 ? `${i + 1} di ${n}: ${c.title}` : c.title}
            aria-hidden={d !== 0}
            className="col-start-1 row-start-1 w-full"
            style={{ zIndex: n - Math.abs(d) }}
            initial={reduced ? { opacity: 0 } : { x: "0%", y: 170, scale: 0.25, rotate: -24 + (i % 5) * 12, opacity: 0 }}
            animate={{
              x: `${d * 92}%`,
              y: 0,
              scale: d === 0 ? 1 : 0.84,
              rotate: reduced ? 0 : d * 5,
              opacity: far ? 0 : d === 0 ? 1 : 0.6,
            }}
            transition={
              reduced
                ? { duration: 0.2 }
                : { type: "spring", stiffness: 240, damping: 22, delay: entering ? 0.1 + Math.min(i, 6) * 0.18 : 0 }
            }
          >
            <FxTicket coupon={c} caption={`Da ${senderName}`} shine={d === 0 && !reduced} />
          </motion.div>
        );
      })}
    </motion.div>
  );
}
