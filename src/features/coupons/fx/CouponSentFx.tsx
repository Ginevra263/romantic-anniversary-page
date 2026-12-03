import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FxOverlay } from "./FxOverlay";
import { FxTicket, Heart, HeartSeal, HeartTrail, InkFilter, SkipButton, WaxSeal, type FxCoupon } from "./FxArt";
import { LottieFx } from "./LottieFx";
import { preloadLottie } from "./lottie";
import { haptic, useDoneOnce, useSticky, useTimeline, useTimeout, type Step } from "./hooks";

export interface CouponSentFxProps {
  open: boolean;
  coupon: { title: string; emoji: string; theme: string } | null;
  recipientName: string;
  onDone: () => void;
}

const ORDER = ["enter", "stamp", "envelope", "insert", "seal", "sealed", "fly"] as const;
type Phase = (typeof ORDER)[number];

/** Regia: biglietto, timbro col cuore, dentro la busta, sigillo, via verso l'alto. */
const STEPS: Step<Phase>[] = [
  [420, "stamp"],
  [950, "envelope"],
  [1100, "insert"],
  [1460, "seal"],
  [1680, "sealed"],
  [1880, "fly"],
];
const DONE_MS = 2700;
const REDUCED_STEPS: Step<Phase>[] = [[60, "stamp"]];
const REDUCED_DONE_MS = 600;

const SPRING = { type: "spring", stiffness: 260, damping: 18 } as const;

/** Effetto a schermo intero dopo l'invio di un coupon. ~2.6s, poi onDone; tocco o Esc per saltare. */
export function CouponSentFx({ open, coupon, recipientName, onDone }: CouponSentFxProps) {
  const reduced = useReducedMotion() ?? false;
  const shown = useSticky<FxCoupon>(coupon);
  const visible = open && !!coupon;
  const done = useDoneOnce(open, onDone);
  const { phase } = useTimeline<Phase>(visible, "enter", reduced ? REDUCED_STEPS : STEPS);
  useTimeout(visible, reduced ? REDUCED_DONE_MS : DONE_MS, done);

  useEffect(() => preloadLottie(["heart-burst"]), []);
  useEffect(() => {
    if (visible && phase === "stamp" && !reduced) {
      const t = window.setTimeout(() => haptic(), 130);
      return () => window.clearTimeout(t);
    }
  }, [visible, phase, reduced]);

  const idx = ORDER.indexOf(phase);
  const at = (p: Phase) => idx >= ORDER.indexOf(p);
  const announce = phase !== "enter" && shown ? `Coupon "${shown.title}" inviato a ${recipientName}` : "";

  return (
    <FxOverlay open={visible} label={`Coupon inviato a ${recipientName}`} onTap={done} onEscape={done}>
      <InkFilter />
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      {shown &&
        (reduced ? (
          <ReducedSent coupon={shown} recipientName={recipientName} />
        ) : (
          <div className="relative flex w-full flex-1 flex-col items-center justify-center">
            <motion.div
              aria-hidden="true"
              className="fx-glow pointer-events-none absolute left-1/2 top-1/2 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: at("fly") ? 0 : 0.9, scale: at("fly") ? 1.3 : 1 }}
              transition={{ duration: 0.6 }}
            />

            {/* Palco: tutto cio che vola insieme sta dentro questo box. */}
            <div className="relative h-[380px] w-[min(86vw,310px)]">
              <motion.div
                className="absolute inset-0"
                style={{ perspective: 900 }}
                initial={{ y: "0vh" }}
                animate={
                  at("fly")
                    ? { y: ["0vh", "2.5vh", "-120vh"], rotate: [0, 3, -12], scale: [1, 1.04, 0.7] }
                    : { y: "0vh", rotate: 0, scale: 1 }
                }
                transition={
                  at("fly")
                    ? { duration: 0.78, times: [0, 0.18, 1], ease: ["easeOut", [0.45, 0, 0.85, 0.4]] }
                    : { duration: 0 }
                }
              >
                {/* Busta: fondo */}
                <EnvPart show={at("envelope")} className="fx-env-back left-[6%] top-[210px] z-[1] h-[150px] w-[88%]" />
                {/* Busta: aletta, aperta dietro al biglietto, poi si chiude davanti */}
                <EnvPart
                  show={at("envelope")}
                  className="left-[6%] top-[210px] h-[92px] w-[88%]"
                  style={{ zIndex: at("seal") ? 4 : 1 }}
                >
                  <motion.div
                    className="fx-env-flap h-full w-full"
                    initial={{ rotateX: 180 }}
                    animate={{ rotateX: at("seal") ? 0 : 180 }}
                    transition={{ duration: 0.34, ease: [0.5, 0, 0.3, 1] }}
                  />
                </EnvPart>

                {/* Biglietto */}
                <motion.div
                  className="absolute left-[3%] top-6 z-[2] w-[94%]"
                  initial={{ y: 90, scale: 0.55, rotate: -12, opacity: 0 }}
                  animate={
                    at("insert")
                      ? { y: 186, scale: 0.76, rotate: 0, opacity: 1, scaleX: 1, scaleY: 1 }
                      : at("stamp")
                        ? { y: 0, scale: 1, rotate: -3, opacity: 1, scaleX: [1, 1.06, 0.985, 1], scaleY: [1, 0.9, 1.03, 1] }
                        : { y: 0, scale: 1, rotate: -3, opacity: 1 }
                  }
                  transition={
                    at("insert")
                      ? { duration: 0.5, ease: [0.6, 0, 0.3, 1] }
                      : at("stamp")
                        ? { scaleX: { duration: 0.4, delay: 0.1 }, scaleY: { duration: 0.4, delay: 0.1 }, default: SPRING }
                        : SPRING
                  }
                >
                  <FxTicket coupon={shown} caption={`Per ${recipientName}`} shine>
                    <div className="pointer-events-none absolute -right-3 -top-7 h-[5.6rem] w-[5.6rem]">
                      <motion.div
                        className="absolute inset-0 text-rose-600/90 mix-blend-multiply"
                        initial={{ opacity: 0, scale: 2.6, rotate: -45, y: -30 }}
                        animate={at("stamp") ? { opacity: 1, scale: 1, rotate: -14, y: 0 } : { opacity: 0, scale: 2.6, rotate: -45, y: -30 }}
                        transition={{ type: "spring", stiffness: 620, damping: 24, mass: 0.8 }}
                      >
                        <HeartSeal withHeart={false} className="h-full w-full" />
                      </motion.div>
                      {at("stamp") && (
                        <>
                          <motion.span
                            className="absolute inset-0 rounded-full border-2 border-white/80"
                            initial={{ scale: 0.6, opacity: 0.8 }}
                            animate={{ scale: 1.9, opacity: 0 }}
                            transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
                          />
                          <div className="absolute left-1/2 top-1/2 h-[6.6rem] w-[6.6rem] -translate-x-1/2 -translate-y-1/2">
                            <LottieFx
                              name="heart-burst"
                              play
                              speed={1.15}
                              className="h-full w-full"
                              fallback={
                                <motion.span
                                  className="absolute inset-0 grid place-items-center text-rose-500"
                                  initial={{ scale: 0 }}
                                  animate={{ scale: [0, 1.3, 1] }}
                                  transition={{ duration: 0.45, delay: 0.1 }}
                                >
                                  <Heart className="h-9 w-9" />
                                </motion.span>
                              }
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </FxTicket>
                </motion.div>

                {/* Busta: tasca davanti */}
                <EnvPart show={at("envelope")} className="fx-env-pocket left-[6%] top-[210px] z-[3] h-[150px] w-[88%]" />
                {/* Sigillo di ceralacca sulla punta dell'aletta */}
                <motion.div
                  className="absolute left-1/2 top-[278px] z-[5] -ml-6"
                  initial={{ scale: 0, opacity: 0, rotate: -40 }}
                  animate={at("sealed") ? { scale: [0, 1.3, 1], opacity: 1, rotate: [-40, 10, 0] } : { scale: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                >
                  <WaxSeal className="h-12 w-12" />
                </motion.div>
              </motion.div>

              {at("fly") && <HeartTrail className="left-1/2 top-[300px]" count={18} delay={0.05} />}
            </div>

            <div className="relative mt-2 min-h-[5.5rem] text-center">
              {at("fly") && (
                <motion.div
                  initial={{ opacity: 0, y: 18, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.18 }}
                >
                  <p className="fx-title font-script text-[2.6rem] font-bold leading-none text-white">
                    Inviato a {recipientName}!
                  </p>
                  <p className="fx-title mt-2 font-cute text-base text-rose-50/90">Il tuo coupon sta volando 💌</p>
                </motion.div>
              )}
            </div>
          </div>
        ))}
      {shown && !reduced && <SkipButton onSkip={done} />}
    </FxOverlay>
  );
}

function EnvPart({
  show,
  className,
  style,
  children,
}: {
  show: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <motion.div
      className={cn("absolute", className)}
      style={style}
      initial={{ opacity: 0, y: 70 }}
      animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 70 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
    >
      {children}
    </motion.div>
  );
}

function ReducedSent({ coupon, recipientName }: { coupon: FxCoupon; recipientName: string }) {
  const caption = useMemo(() => `Per ${recipientName}`, [recipientName]);
  return (
    <div className="relative flex w-full flex-1 flex-col items-center justify-center gap-6">
      <FxTicket coupon={coupon} caption={caption} className="w-[min(86vw,300px)]">
        <div className="pointer-events-none absolute -right-3 -top-7 h-[5.6rem] w-[5.6rem] -rotate-[14deg] text-rose-600/90 mix-blend-multiply">
          <HeartSeal className="h-full w-full" />
        </div>
      </FxTicket>
      <p className="fx-title text-center font-script text-[2.4rem] font-bold leading-none text-white">
        Inviato a {recipientName}!
      </p>
    </div>
  );
}
