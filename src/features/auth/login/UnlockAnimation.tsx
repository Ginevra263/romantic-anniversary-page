import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CuteIcon, type CuteIconName } from "@/components/CuteIcons";
import type { PersonProfile } from "../people";

const EASE = [0.23, 1, 0.32, 1] as const;
const HEART = "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

// Posizioni pseudo-casuali ma fisse (stesso trucco del "Like Burst" di 21st.dev): niente salti tra i render.
const PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const h = (((i + 1) * 2654435761) % 997) / 997;
  const angle = (i / 16) * Math.PI * 2 + (h - 0.5) * 0.5;
  const distance = 110 + h * 90;
  const icon: CuteIconName = i % 4 === 3 ? "sparkle" : i % 5 === 0 ? "twoHearts" : "heart";
  return {
    x: Math.round(Math.cos(angle) * distance),
    y: Math.round(Math.sin(angle) * distance),
    size: h > 0.5 ? "h-7 w-7" : "h-5 w-5",
    rotate: Math.round((h - 0.5) * 90),
    delay: Math.round(h * 120) / 1000,
    icon,
  };
});

/** 0: il cuore-lucchetto entra; 1: vibra; 2: si apre e i cuori esplodono. */
type Stage = 0 | 1 | 2;

interface UnlockAnimationProps {
  profile: PersonProfile;
  onComplete: () => void;
}

/** Cuore-lucchetto che si apre, esplosione di cuori e saluto; poi passa la mano al sito. */
export const UnlockAnimation = ({ profile, onComplete }: UnlockAnimationProps) => {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<Stage>(reduced ? 2 : 0);
  const done = useRef(onComplete);
  done.current = onComplete;
  const gradientId = `lock-gradient-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    const timers = reduced
      ? [setTimeout(() => done.current(), 1400)]
      : [
          setTimeout(() => setStage(1), 550),
          setTimeout(() => setStage(2), 950),
          setTimeout(() => done.current(), 2700),
        ];
    return () => timers.forEach(clearTimeout);
  }, [reduced]);

  const open = stage === 2;

  return (
    <motion.div
      className="relative z-40 flex flex-col items-center px-4 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <p className="sr-only" role="status">
        Lucchetto aperto. {profile.greeting}
      </p>

      <div className="relative grid h-64 w-64 place-items-center" aria-hidden="true">
        {open && !reduced && (
          <>
            <motion.span
              className="absolute inset-10 rounded-full border-4 border-accent/60"
              initial={{ scale: 0.6, opacity: 0.9 }}
              animate={{ scale: 2.3, opacity: 0 }}
              transition={{ duration: 0.9, ease: EASE }}
            />
            <motion.span
              className="absolute inset-16 rounded-full bg-accent/25 blur-2xl"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1.6, opacity: [0, 1, 0.5] }}
              transition={{ duration: 1.1, ease: EASE }}
            />
            {PARTICLES.map((p, i) => (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 -ml-3 -mt-3"
                initial={{ x: 0, y: 0, scale: 0.2, opacity: 1, rotate: 0 }}
                animate={{ x: p.x, y: p.y, scale: 1, opacity: 0, rotate: p.rotate }}
                transition={{ duration: 1.2, delay: p.delay, ease: EASE }}
              >
                <CuteIcon name={p.icon} className={p.size} />
              </motion.span>
            ))}
          </>
        )}

        <motion.div
          initial={reduced ? false : { scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 15 }}
        >
          <motion.svg
            viewBox="0 0 120 145"
            className="h-48 w-40 drop-shadow-xl"
            animate={stage === 1 ? { rotate: [0, -7, 7, -4, 4, 0], scale: [1, 1.05, 1] } : { rotate: 0, scale: 1 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" style={{ stopColor: "hsl(var(--accent))" }} />
                <stop offset="100%" style={{ stopColor: "hsl(var(--primary))" }} />
              </linearGradient>
            </defs>

            {/* Archetto: la gamba sinistra e piu lunga e resta nel cuore quando si apre. */}
            <motion.path
              d="M41 92 V44 a19 19 0 0 1 38 0 V76"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth={9}
              strokeLinecap="round"
              style={{ originX: 0, originY: 1 }}
              initial={false}
              animate={open ? { y: -14, rotate: -38 } : { y: 0, rotate: 0 }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 240, damping: 12 }}
            />

            <g transform="translate(10 50) scale(4.17)">
              <path d={HEART} fill={`url(#${gradientId})`} />
            </g>

            {/* Buco della serratura, che lascia il posto a un cuoricino. */}
            <motion.g
              initial={false}
              animate={open ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
              transition={{ duration: reduced ? 0 : 0.25 }}
            >
              <circle cx="60" cy="94" r="8" fill="hsl(var(--background))" />
              <path d="M56 99 L53.5 116 H66.5 L64 99 Z" fill="hsl(var(--background))" />
            </motion.g>
            <g transform="translate(47 88)">
              <motion.path
                d={HEART}
                fill="hsl(var(--background))"
                initial={false}
                animate={open ? { scale: 1.1, opacity: 1 } : { scale: 0, opacity: 0 }}
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 12, delay: 0.1 }}
              />
            </g>
          </motion.svg>
        </motion.div>
      </div>

      <motion.h1
        className="mt-2 font-script text-5xl text-primary sm:text-6xl"
        initial={{ opacity: 0, y: reduced ? 0 : 14 }}
        animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: reduced ? 0 : 14 }}
        transition={{ type: "spring", stiffness: 220, damping: 20, delay: reduced ? 0 : 0.2 }}
      >
        {profile.greeting}
      </motion.h1>
      <motion.p
        className="mt-3 font-cute text-lg text-muted-foreground"
        initial={{ opacity: 0 }}
        animate={{ opacity: open ? 1 : 0 }}
        transition={{ duration: 0.4, delay: reduced ? 0 : 0.45 }}
      >
        Il lucchetto si è aperto 💞
      </motion.p>
    </motion.div>
  );
};
