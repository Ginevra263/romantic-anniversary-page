import { useMemo, type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { themeOf } from "../model";

export interface FxCoupon {
  title: string;
  emoji: string;
  theme: string;
  description?: string;
}

export const HEART_PATH =
  "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

export const Heart = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d={HEART_PATH} fill="currentColor" />
  </svg>
);

interface FxTicketProps {
  coupon: FxCoupon;
  /** Riga piccola sopra al titolo, es. "Per Giulia". */
  caption?: string;
  /** Biglietto spento dopo il riscatto. */
  used?: boolean;
  /** Fa passare il riflesso di luce. */
  shine?: boolean;
  className?: string;
  /** Livelli sopra al biglietto (timbri), fuori dalla maschera cosi non vengono tagliati. */
  children?: ReactNode;
}

/** Il biglietto del coupon, nei colori del suo tema. */
export function FxTicket({ coupon, caption, used, shine, className, children }: FxTicketProps) {
  const theme = themeOf(coupon.theme);
  return (
    <div className={cn("fx-ticket-shadow relative", className)}>
      <div
        className={cn(
          "fx-ticket relative flex min-h-[7.25rem] items-center gap-3 overflow-hidden bg-gradient-to-br py-4 pl-6 pr-4 transition-[filter] duration-500",
          theme.gradient,
          used && "saturate-[0.55]",
        )}
      >
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/75 text-[1.9rem] shadow-sm">
          {coupon.emoji}
        </span>
        <div className={cn("min-w-0 flex-1 pr-3 text-left transition-opacity duration-500", used && "opacity-45")}>
          {caption && (
            <p className="truncate text-[0.62rem] font-bold uppercase tracking-[0.2em] text-rose-950/55">{caption}</p>
          )}
          <h3 className="line-clamp-2 break-words font-cute text-[1.2rem] font-bold leading-tight text-rose-950">
            {coupon.title}
          </h3>
          {coupon.description && (
            <p className="mt-1 line-clamp-3 break-words text-[0.82rem] leading-snug text-rose-950/70">{coupon.description}</p>
          )}
        </div>
        <span aria-hidden="true" className="fx-perf absolute bottom-3 right-[3.1rem] top-3 w-[2px]" />
        <span aria-hidden="true" className={cn("absolute right-4 top-1/2 -translate-y-1/2 text-lg", theme.ink)}>
          ♥
        </span>
        {shine && (
          <motion.span
            aria-hidden="true"
            className="fx-shine pointer-events-none absolute inset-y-0 -left-1/2 w-full"
            initial={{ x: "-60%" }}
            animate={{ x: "220%" }}
            transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1], delay: 0.25 }}
          />
        )}
      </div>
      {children}
    </div>
  );
}

/** Filtro SVG che "mangia" i bordi dei timbri come l'inchiostro vero. Va montato una volta per overlay. */
export const InkFilter = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
    <filter id="fx-ink-filter" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" result="noise" />
      <feColorMatrix
        in="noise"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.15"
        result="speckle"
      />
      <feComposite in="SourceGraphic" in2="speckle" operator="in" />
    </filter>
  </svg>
);

/** Timbro rotondo "con amore" col cuore al centro (il cuore lo puo disegnare la Lottie). */
export function HeartSeal({ className, withHeart = true }: { className?: string; withHeart?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("fx-ink", className)} aria-hidden="true">
      <defs>
        <path id="fx-seal-ring" d="M50,50 m-35,0 a35,35 0 1,1 70,0 a35,35 0 1,1 -70,0" />
      </defs>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
      <text fill="currentColor" fontSize="10.5" fontWeight="700" letterSpacing="2.4" style={{ fontFamily: "Fredoka, sans-serif" }}>
        <textPath href="#fx-seal-ring">CON AMORE ♥ CON AMORE ♥</textPath>
      </text>
      {withHeart && <path d={HEART_PATH} transform="translate(36 37) scale(1.17)" fill="currentColor" />}
    </svg>
  );
}

/** Timbro rettangolare "USATO". */
export function UsedStamp({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "fx-ink rounded-xl border-[6px] border-double border-current bg-white/25 px-5 py-1.5 text-center font-cute text-[2.4rem] font-bold uppercase leading-none tracking-[0.18em]",
        className,
      )}
      aria-hidden="true"
    >
      Usato
      <span className="mt-1 block text-[0.62rem] font-bold tracking-[0.35em]">♥ con amore ♥</span>
    </div>
  );
}

/** Sigillo di ceralacca col cuore. */
export function WaxSeal({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fb7185,#be123c_55%,#881337)] shadow-[0_4px_10px_rgb(76_5_25/0.45),inset_0_-3px_6px_rgb(76_5_25/0.35),inset_0_2px_3px_rgb(255_255_255/0.35)]",
        className,
      )}
      aria-hidden="true"
    >
      <Heart className="h-1/2 w-1/2 text-rose-100/90 drop-shadow-[0_1px_0_rgb(76_5_25/0.4)]" />
    </span>
  );
}

const TRAIL_COLORS = ["text-white", "text-rose-300", "text-pink-200", "text-rose-400", "text-white", "text-fuchsia-300"];

/** Scia di cuori che sale e si dissolve. */
export function HeartTrail({ count = 14, className, delay = 0 }: { count?: number; className?: string; delay?: number }) {
  const hearts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 120,
        rise: 260 + Math.random() * 320,
        size: 16 + Math.random() * 20,
        sway: (Math.random() - 0.5) * 60,
        spin: (Math.random() - 0.5) * 50,
        delay: delay + i * 0.045 + Math.random() * 0.05,
        color: TRAIL_COLORS[i % TRAIL_COLORS.length],
      })),
    [count, delay],
  );
  return (
    <div className={cn("pointer-events-none absolute", className)} aria-hidden="true">
      {hearts.map((h, i) => (
        <motion.span
          key={i}
          className={cn("absolute left-0 top-0", h.color)}
          style={{ width: h.size, height: h.size, marginLeft: -h.size / 2 }}
          initial={{ x: h.x * 0.3, y: 0, opacity: 0, scale: 0.3, rotate: 0 }}
          animate={{
            x: [h.x * 0.3, h.x + h.sway, h.x - h.sway * 0.5],
            y: [0, -h.rise * 0.55, -h.rise],
            opacity: [0, 1, 0],
            scale: [0.3, 1, 0.7],
            rotate: [0, h.spin, -h.spin],
          }}
          transition={{ duration: 1.05, delay: h.delay, ease: "easeOut" }}
        >
          <Heart className="h-full w-full drop-shadow-[0_2px_4px_rgb(76_5_25/0.3)]" />
        </motion.span>
      ))}
    </div>
  );
}

/** Pulsante "Salta" per tastiera e lettori di schermo (il tocco ovunque salta comunque). */
export function SkipButton({ onSkip }: { onSkip: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSkip();
      }}
      className="relative z-10 shrink-0 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/70 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/80"
    >
      Tocca per saltare
    </button>
  );
}
