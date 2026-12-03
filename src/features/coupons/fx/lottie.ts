/**
 * Animazioni Lottie degli effetti coupon: file locali in src/assets/lottie (vedi CREDITS.md),
 * serviti come asset statici e scaricati solo quando servono. Il player sta in un chunk
 * separato (LottiePlayer), cosi nessuno dei due pesa sul bundle iniziale.
 */
import giftBoxOpenUrl from "@/assets/lottie/gift-box-open.json?url";
import heartBurstUrl from "@/assets/lottie/heart-burst.json?url";
import heartConfettiUrl from "@/assets/lottie/heart-confetti.json?url";

export const LOTTIE_URLS = {
  "gift-box-open": giftBoxOpenUrl,
  "heart-burst": heartBurstUrl,
  "heart-confetti": heartConfettiUrl,
} as const;

export type LottieName = keyof typeof LOTTIE_URLS;

const cache = new Map<LottieName, Promise<object>>();

/** Scarica (una volta sola) il JSON di un'animazione. Se fallisce, il prossimo tentativo riprova. */
export function loadLottie(name: LottieName): Promise<object> {
  let pending = cache.get(name);
  if (!pending) {
    pending = fetch(LOTTIE_URLS[name])
      .then((res) => {
        if (!res.ok) throw new Error(`Lottie ${name}: HTTP ${res.status}`);
        return res.json() as Promise<object>;
      })
      .catch((err: unknown) => {
        cache.delete(name);
        throw err;
      });
    cache.set(name, pending);
  }
  return pending;
}

export const loadPlayer = () => import("./LottiePlayer");

/** Scalda player e animazioni quando il telefono e libero, cosi all'apertura partono subito. */
export function preloadLottie(names: readonly LottieName[]) {
  if (typeof window === "undefined") return;
  const run = () => {
    void loadPlayer().catch(() => undefined);
    for (const n of names) void loadLottie(n).catch(() => undefined);
  };
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
  if (idle) idle(run);
  else window.setTimeout(run, 400);
}
