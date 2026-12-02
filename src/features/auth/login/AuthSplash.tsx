import { motion, useReducedMotion } from "framer-motion";
import { HeartIcon } from "@/components/CuteIcons";

/** Mentre Firebase ripristina la sessione: un cuore che pulsa. */
export const AuthSplash = () => {
  const reduced = useReducedMotion();
  return (
    <motion.div
      role="status"
      aria-live="polite"
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-gradient-to-br from-background via-primary/5 to-accent/10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        animate={reduced ? undefined : { scale: [1, 1.18, 1, 1.1, 1] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
      >
        <HeartIcon face className="h-20 w-20" />
      </motion.div>
      <p className="font-cute text-lg text-primary">Un attimo, amore...</p>
    </motion.div>
  );
};
