import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import type { LottiePlayerProps } from "./LottiePlayer";
import { loadLottie, loadPlayer, type LottieName } from "./lottie";

interface LottieFxProps {
  name: LottieName;
  play: boolean;
  loop?: boolean;
  speed?: number;
  cover?: boolean;
  className?: string;
  /** Cosa mostrare finche player e JSON non sono pronti (o se il download fallisce). */
  fallback?: ReactNode;
  onComplete?: () => void;
}

interface Loaded {
  Player: ComponentType<LottiePlayerProps>;
  data: object;
}

/**
 * Animazione Lottie decorativa: se non arriva in tempo l'effetto resta comunque completo.
 * Player e JSON si caricano insieme qui, non con React.lazy: se il chunk del player non arriva
 * (offline, rete instabile) resta il fallback, senza errori lanciati durante il render.
 */
export function LottieFx({ name, fallback = null, className, ...rest }: LottieFxProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let alive = true;
    setLoaded(null);
    Promise.all([loadPlayer(), loadLottie(name)]).then(
      ([mod, data]) => {
        if (alive) setLoaded({ Player: mod.default, data });
      },
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [name]);

  if (!loaded) return <>{fallback}</>;
  const { Player, data } = loaded;
  return <Player data={data} className={className} {...rest} />;
}
