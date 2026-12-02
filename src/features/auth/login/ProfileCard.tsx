import { forwardRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { PersonProfile } from "../people";

const SPRING = { type: "spring", stiffness: 320, damping: 24 } as const;

interface ProfileCardProps {
  profile: PersonProfile;
  /** Posizione nella lista: sfasa l'ingresso e il galleggiamento. */
  index: number;
  /** La card scelta: piu grande e non piu cliccabile. */
  selected: boolean;
  onSelect: () => void;
}

/** Card profilo che galleggia; scelta, si ingrandisce con una layout animation (layoutId). */
export const ProfileCard = forwardRef<HTMLDivElement, ProfileCardProps>(
  ({ profile, index, selected, onSelect }, ref) => {
    const reduced = useReducedMotion();
    const tilt = index % 2 === 0 ? -3 : 3;

    const content = (
      <>
        <motion.span
          layout
          aria-hidden="true"
          className={cn(
            "grid place-items-center rounded-full bg-gradient-to-br leading-none shadow-inner ring-4 ring-white/70",
            profile.gradient,
            selected ? "h-28 w-28 text-6xl" : "h-20 w-20 text-5xl sm:h-24 sm:w-24",
          )}
        >
          {profile.emoji}
        </motion.span>
        <motion.span layout="position" className="font-cute text-xl font-semibold text-primary sm:text-2xl">
          {profile.name}
        </motion.span>
        {!selected && (
          <span className="text-sm text-muted-foreground" aria-hidden="true">
            Sono io!
          </span>
        )}
      </>
    );

    const cardClass =
      "cute-card romantic-shadow flex w-full flex-col items-center gap-2 px-4 py-6 sm:gap-3 sm:py-7";
    const float = reduced || selected ? undefined : { y: [0, -8, 0] };
    const floatTransition = { duration: 3 + index * 0.5, repeat: Infinity, ease: "easeInOut" } as const;

    return (
      <motion.div
        ref={ref}
        layoutId={`profile-card-${profile.id}`}
        className={selected ? "w-56" : "w-full"}
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.8 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6, transition: { duration: 0.2 } }}
        transition={{ ...SPRING, delay: selected ? 0 : index * 0.12 }}
      >
        {selected ? (
          <motion.div className={cardClass}>{content}</motion.div>
        ) : (
          <motion.button
            type="button"
            onClick={onSelect}
            aria-label={`Entra come ${profile.name}`}
            className={cn(
              cardClass,
              "cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            )}
            animate={float}
            transition={floatTransition}
            whileHover={reduced ? undefined : { scale: 1.05, rotate: tilt, transition: SPRING }}
            whileTap={reduced ? undefined : { scale: 0.94, transition: SPRING }}
          >
            {content}
          </motion.button>
        )}
      </motion.div>
    );
  },
);
ProfileCard.displayName = "ProfileCard";
