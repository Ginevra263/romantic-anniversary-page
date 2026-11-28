import { useCallback, useEffect, useRef } from "react";

export type SoundName = "tap" | "draw" | "tick" | "match" | "almost" | "wrong";

type Note = { f: number; t: number; d: number; type?: OscillatorType; g?: number; to?: number };

// Ogni suono e una piccola sequenza di note sintetizzate: niente file audio.
const SOUNDS: Record<SoundName, Note[]> = {
    tap: [{ f: 620, t: 0, d: 0.08, type: "sine", g: 0.18 }],
    tick: [{ f: 880, t: 0, d: 0.1, type: "triangle", g: 0.16 }],
    draw: [
        { f: 523, t: 0, d: 0.1, type: "triangle" },
        { f: 659, t: 0.07, d: 0.1, type: "triangle" },
        { f: 784, t: 0.14, d: 0.16, type: "triangle" },
    ],
    match: [
        { f: 523, t: 0, d: 0.14, type: "triangle" },
        { f: 659, t: 0.1, d: 0.14, type: "triangle" },
        { f: 784, t: 0.2, d: 0.14, type: "triangle" },
        { f: 1047, t: 0.3, d: 0.4, type: "triangle", g: 0.24 },
        { f: 1319, t: 0.42, d: 0.3, type: "sine", g: 0.1 },
    ],
    almost: [
        { f: 587, t: 0, d: 0.16, type: "sine" },
        { f: 698, t: 0.14, d: 0.26, type: "sine" },
    ],
    wrong: [
        { f: 330, t: 0, d: 0.22, type: "sawtooth", g: 0.08, to: 250 },
        { f: 247, t: 0.2, d: 0.38, type: "sawtooth", g: 0.08, to: 160 },
    ],
};

type AudioCtor = typeof AudioContext;

/** Suoni con Web Audio. L'AudioContext nasce al primo play, cioe dentro un gesto dell'utente. */
export function useSounds(muted: boolean) {
    const ctxRef = useRef<AudioContext | null>(null);
    const mutedRef = useRef(muted);
    mutedRef.current = muted;

    useEffect(() => () => {
        ctxRef.current?.close().catch(() => undefined);
        ctxRef.current = null;
    }, []);

    return useCallback((name: SoundName) => {
        if (mutedRef.current) return;
        try {
            if (!ctxRef.current) {
                const Ctor: AudioCtor | undefined =
                    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
                if (!Ctor) return;
                ctxRef.current = new Ctor();
            }
            const ctx = ctxRef.current;
            if (ctx.state === "suspended") ctx.resume().catch(() => undefined);
            const now = ctx.currentTime + 0.01;
            for (const n of SOUNDS[name]) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = n.type ?? "sine";
                osc.frequency.setValueAtTime(n.f, now + n.t);
                if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, now + n.t + n.d);
                const peak = n.g ?? 0.2;
                gain.gain.setValueAtTime(0.0001, now + n.t);
                gain.gain.exponentialRampToValueAtTime(peak, now + n.t + 0.015);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
                osc.connect(gain).connect(ctx.destination);
                osc.start(now + n.t);
                osc.stop(now + n.t + n.d + 0.05);
            }
        } catch {
            // audio non disponibile: si gioca in silenzio
        }
    }, []);
}
