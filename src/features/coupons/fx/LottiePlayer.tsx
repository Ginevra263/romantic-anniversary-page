import { useEffect, useMemo, useRef, useState } from "react";
import { LottieLight, type LottieHandle } from "lottie-react";

export interface LottiePlayerProps {
  data: object;
  /** Parte quando diventa true; prima resta ferma sul primo frame. */
  play: boolean;
  loop?: boolean;
  speed?: number;
  /** Riempie il box tagliando i bordi (sfondi a tutto schermo) invece di starci dentro. */
  cover?: boolean;
  className?: string;
  onComplete?: () => void;
}

/**
 * Build "light" di lottie-web: solo SVG, niente motore delle espressioni (i nostri file non
 * ne usano). Caricato a richiesta da LottieFx, non entra nel bundle iniziale.
 */
export default function LottiePlayer({ data, play, loop = false, speed = 1, cover, className, onComplete }: LottiePlayerProps) {
  const handle = useRef<LottieHandle>(null);
  const [ready, setReady] = useState(false);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  const subscriptions = useMemo(
    () => ({
      ready: () => setReady(true),
      complete: () => completeRef.current?.(),
    }),
    [],
  );
  const rendererSettings = useMemo(
    () => ({ preserveAspectRatio: cover ? "xMidYMid slice" : "xMidYMid meet" }),
    [cover],
  );

  useEffect(() => {
    if (ready && play) handle.current?.play();
  }, [ready, play]);

  return (
    <LottieLight
      src={data}
      autoplay={false}
      loop={loop}
      speed={speed}
      lottieRef={handle}
      subscriptions={subscriptions}
      rendererSettings={rendererSettings}
      className={className}
      aria-hidden="true"
    />
  );
}
