import { useEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useScrollLock } from "./hooks";
import "./fx.css";

interface FxOverlayProps {
  open: boolean;
  /** Nome accessibile del dialog. */
  label: string;
  /** Tocco ovunque sull'overlay (per saltare l'animazione). */
  onTap?: () => void;
  onEscape: () => void;
  /** Elemento da mettere a fuoco all'apertura; altrimenti il dialog stesso. */
  initialFocus?: RefObject<HTMLElement>;
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void;
  className?: string;
  children: ReactNode;
}

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Guscio comune degli effetti: portal su body, sopra a tutto, sfondo sfocato,
 * scroll della pagina bloccato, focus intrappolato e restituito alla chiusura, Esc.
 */
export function FxOverlay({ open, ...props }: FxOverlayProps) {
  if (typeof document === "undefined") return null;
  return createPortal(<AnimatePresence>{open && <OverlayBody key="fx" {...props} />}</AnimatePresence>, document.body);
}

function OverlayBody({ label, onTap, onEscape, initialFocus, onKeyDown, className, children }: Omit<FxOverlayProps, "open">) {
  const root = useRef<HTMLDivElement>(null);
  const escRef = useRef(onEscape);
  escRef.current = onEscape;
  useScrollLock(true);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const focusInside = () => (initialFocus?.current ?? root.current)?.focus({ preventScroll: true });
    focusInside();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        escRef.current();
      }
    };
    // Il focus non esce dall'effetto: ne Tab, ne un modale Radix/vaul che si chiude dietro e lo
    // rimette sul suo bottone, ne un click altrove.
    const onFocusIn = (e: FocusEvent) => {
      const el = root.current;
      if (el && e.target instanceof Node && !el.contains(e.target)) focusInside();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocusIn);
      // Torna dove era solo se quell'elemento c'e ancora (il sheet di invio, per esempio, e gia smontato).
      if (previous && previous !== document.body && previous.isConnected) previous.focus({ preventScroll: true });
    };
    // Solo all'apertura: il focus iniziale non deve rincorrere i re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const trapTab = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.key !== "Tab" || !root.current) return;
    const items = Array.from(root.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === root.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <motion.div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onClick={onTap}
      onKeyDown={trapTab}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.22 } }}
      exit={{ opacity: 0, transition: { duration: 0.28, ease: "easeIn" } }}
      // Radix lascia body{pointer-events:none} finche il suo modale non si smonta: l'overlay,
      // figlio di body, lo erediterebbe e tocchi e "Salta" non risponderebbero.
      className={cn("fx-overlay pointer-events-auto fixed inset-0 z-[200] flex flex-col items-center overflow-hidden outline-none", className)}
    >
      <div aria-hidden="true" className="fx-backdrop absolute inset-0" />
      {children}
    </motion.div>
  );
}
