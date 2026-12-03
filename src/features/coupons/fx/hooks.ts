import { useCallback, useEffect, useRef, useState } from "react";

/** Ultimo valore non nullo: l'overlay in uscita continua a mostrare il coupon anche se il padre lo azzera. */
export function useSticky<T>(value: T | null | undefined): T | null {
  const ref = useRef<T | null>(value ?? null);
  if (value != null) ref.current = value;
  return ref.current;
}

/** onDone chiamato al massimo una volta per apertura, qualunque cosa lo scateni (timer, tap, Esc). */
export function useDoneOnce(open: boolean, onDone: () => void) {
  const fired = useRef(false);
  const cb = useRef(onDone);
  cb.current = onDone;
  useEffect(() => {
    if (open) fired.current = false;
  }, [open]);
  return useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    cb.current();
  }, []);
}

export type Step<P> = readonly [atMs: number, phase: P];

/**
 * Regia a tappe: all'apertura riparte da `initial` e avanza da sola secondo `steps`.
 * `jump` salta a una tappa e ferma il resto (per il "tocca per saltare").
 */
export function useTimeline<P extends string>(active: boolean, initial: P, steps: readonly Step<P>[]) {
  const [phase, setPhase] = useState<P>(initial);
  const timers = useRef<number[]>([]);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const initialRef = useRef(initial);
  initialRef.current = initial;

  const clear = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  useEffect(() => {
    if (!active) return clear;
    setPhase(initialRef.current);
    for (const [at, p] of stepsRef.current) {
      timers.current.push(window.setTimeout(() => setPhase(p), at));
    }
    return clear;
  }, [active, clear]);

  const jump = useCallback(
    (p: P) => {
      clear();
      setPhase(p);
    },
    [clear],
  );

  return { phase, jump };
}

/** Chiama `fn` dopo `ms` finche `active` resta true. */
export function useTimeout(active: boolean, ms: number, fn: () => void) {
  const cb = useRef(fn);
  cb.current = fn;
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(() => cb.current(), ms);
    return () => window.clearTimeout(t);
  }, [active, ms]);
}

let locks = 0;
let saved: { body: string; html: string; overscroll: string } | null = null;

/** Blocca lo scroll della pagina sotto l'overlay (conta i blocchi se ce n'e piu di uno). */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const { body, documentElement: html } = document;
    if (locks++ === 0) {
      saved = { body: body.style.overflow, html: html.style.overflow, overscroll: html.style.overscrollBehavior };
      body.style.overflow = "hidden";
      html.style.overflow = "hidden";
      html.style.overscrollBehavior = "none";
    }
    return () => {
      if (--locks === 0 && saved) {
        body.style.overflow = saved.body;
        html.style.overflow = saved.html;
        html.style.overscrollBehavior = saved.overscroll;
        saved = null;
      }
    };
  }, [active]);
}

/** Piccola vibrazione all'impatto, dove il telefono la supporta (Android). */
export function haptic(ms = 18) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* non supportata: pazienza */
  }
}
