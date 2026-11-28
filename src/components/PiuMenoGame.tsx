import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BarChart3, Plus, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import FloatingHearts from "@/components/FloatingHearts";
import { BUILTIN_CARDS, CATEGORIES, computeOutcome, formatTrait, type Player, type PiuMenoCard, type Vote } from "@/data/piuMenoCards";
import Confetti, { type ConfettiHandle } from "@/components/piu-meno/Confetti";
import { useSounds } from "@/components/piu-meno/useSounds";
import { CardScreen, PassScreen, RevealScreen, ScoreStrip, VoteScreen } from "@/components/piu-meno/screens";
import { CustomCardDialog, SettingsDrawer, StatsDialog } from "@/components/piu-meno/panels";
import {
    CUSTOM_KEY,
    DEFAULT_SETTINGS,
    DRAW_MODES,
    HISTORY_KEY,
    HISTORY_MAX,
    OUTCOME_POINTS,
    SAFE_TOP,
    SETTINGS_KEY,
    cardKey,
    computeStats,
    drawCard,
    drawProtagonist,
    loadJSON,
    other,
    saveJSON,
    type HistoryEntry,
    type Settings,
} from "@/components/piu-meno/shared";

interface PiuMenoGameProps {
    onBack: () => void;
}

type Phase = "card" | "pass1" | "vote1" | "pass2" | "vote2" | "reveal";
type Round = { id: string; protagonist: Player; card: PiuMenoCard };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isVote = (v: unknown): v is Vote => v === "piu" || v === "indiff" || v === "meno";
const isPlayer = (v: unknown): v is Player => v === "andrea" || v === "gine";

const loadCustom = (): PiuMenoCard[] =>
    loadJSON<unknown[]>(CUSTOM_KEY, [], Array.isArray).filter(
        (c): c is PiuMenoCard => isObj(c) && typeof c.title === "string" && typeof c.emoji === "string" && typeof c.category === "string",
    );

const loadHistory = (): HistoryEntry[] =>
    loadJSON<unknown[]>(HISTORY_KEY, [], Array.isArray)
        .filter(
            (e): e is HistoryEntry =>
                isObj(e) && isPlayer(e.protagonist) && isVote(e.real) && isVote(e.guess) && typeof e.trait === "string" && typeof e.ts === "number",
        )
        .slice(-HISTORY_MAX);

const loadSettings = (): Settings => {
    const s = loadJSON<Partial<Settings>>(SETTINGS_KEY, {}, isObj);
    return {
        mode: DRAW_MODES.some((m) => m.value === s.mode) ? s.mode! : DEFAULT_SETTINGS.mode,
        category: CATEGORIES.some((c) => c.value === s.category) ? s.category! : DEFAULT_SETTINGS.category,
        muted: typeof s.muted === "boolean" ? s.muted : DEFAULT_SETTINGS.muted,
    };
};

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const PiuMenoGame = ({ onBack }: PiuMenoGameProps) => {
    const [settings, setSettings] = useState<Settings>(loadSettings);
    const [customCards, setCustomCards] = useState<PiuMenoCard[]>(loadCustom);
    const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);

    const [round, setRound] = useState<Round | null>(null);
    const [phase, setPhase] = useState<Phase>("card");
    // Il voto del protagonista vive solo qui fino alla rivelazione: mai in UI, mai su storage.
    const [realVote, setRealVote] = useState<Vote | null>(null);
    const [guessVote, setGuessVote] = useState<Vote | null>(null);
    const [locked, setLocked] = useState(false);
    const [revealDone, setRevealDone] = useState(false);

    const [settingsOpen, setSettingsOpen] = useState(false);
    const [statsOpen, setStatsOpen] = useState(false);
    const [customOpen, setCustomOpen] = useState(false);

    const used = useRef<Set<string>>(new Set());
    const lastProtagonist = useRef<Player | null>(null);
    const lastCardKey = useRef<string | null>(null);
    const confetti = useRef<ConfettiHandle>(null);
    const play = useSounds(settings.muted);

    const allCards = useMemo(() => [...BUILTIN_CARDS, ...customCards], [customCards]);
    const stats = useMemo(() => computeStats(history), [history]);
    const counts = useMemo(() => {
        const out: Record<string, number> = { all: allCards.length };
        for (const c of allCards) out[c.category] = (out[c.category] ?? 0) + 1;
        return out;
    }, [allCards]);

    useEffect(() => saveJSON(SETTINGS_KEY, settings), [settings]);
    useEffect(() => saveJSON(CUSTOM_KEY, customCards), [customCards]);
    useEffect(() => saveJSON(HISTORY_KEY, history), [history]);

    const startRound = useCallback(
        (forced?: PiuMenoCard, deck: PiuMenoCard[] = allCards) => {
            const protagonist = drawProtagonist(settings.mode, lastProtagonist.current);
            let card = forced;
            if (card) {
                used.current = new Set(used.current).add(cardKey(card));
            } else {
                const drawn = drawCard(deck, settings.category, used.current, lastCardKey.current);
                card = drawn.card;
                used.current = drawn.used;
            }
            lastProtagonist.current = protagonist;
            lastCardKey.current = cardKey(card);
            setRound({ id: uid(), protagonist, card });
            setPhase("card");
            setRealVote(null);
            setGuessVote(null);
            setLocked(false);
            setRevealDone(false);
        },
        [allCards, settings.mode, settings.category],
    );

    // Prima carta all'apertura (senza suono: l'audio parte solo dopo un tocco).
    const started = useRef(false);
    useEffect(() => {
        if (started.current) return;
        started.current = true;
        startRound();
    }, [startRound]);

    const nextCard = () => {
        play("draw");
        startRound();
    };

    const vibrate = () => {
        try {
            navigator.vibrate?.(20);
        } catch {
            // non supportato
        }
    };

    const goTo = (p: Phase) => {
        play("tap");
        setLocked(false);
        setPhase(p);
    };

    const exitRound = () => {
        play("tap");
        setRealVote(null);
        setGuessVote(null);
        setLocked(false);
        setPhase("card");
    };

    // Stesso suono e stessa vibrazione per ogni voto: niente indizi a chi sta vicino.
    const castVote = (v: Vote) => {
        play("tap");
        vibrate();
        if (phase === "vote1") setRealVote(v);
        else setGuessVote(v);
        setLocked(true);
    };

    const undoVote = () => {
        play("tap");
        if (phase === "vote1") setRealVote(null);
        else setGuessVote(null);
        setLocked(false);
    };

    const confirmVote = () => {
        if (!round) return;
        if (phase === "vote1") {
            if (!realVote) return;
            goTo("pass2");
            return;
        }
        if (!realVote || !guessVote) return;
        // Il round entra in cronologia solo adesso, con entrambi i voti.
        const outcome = computeOutcome(realVote, guessVote);
        const entry: HistoryEntry = {
            id: round.id,
            ts: Date.now(),
            protagonist: round.protagonist,
            trait: formatTrait(round.card.title, round.protagonist),
            emoji: round.card.emoji,
            category: round.card.category,
            real: realVote,
            guess: guessVote,
            outcome,
            points: OUTCOME_POINTS[outcome],
        };
        setHistory((h) => [...h, entry].slice(-HISTORY_MAX));
        setRevealDone(false);
        setLocked(false);
        setPhase("reveal");
    };

    const addCustom = (card: PiuMenoCard, drawNow: boolean) => {
        const exists = allCards.some((c) => c.title.toLowerCase() === card.title.toLowerCase());
        if (exists) {
            toast.error("Questa caratteristica c'è già nel mazzo");
            return false;
        }
        const nextCustom = [...customCards, card];
        setCustomCards(nextCustom);
        if (drawNow) {
            setCustomOpen(false);
            play("draw");
            startRound(card, [...BUILTIN_CARDS, ...nextCustom]);
            toast.success("Carta aggiunta ed estratta!");
        } else {
            toast.success("Carta aggiunta al mazzo");
        }
        return true;
    };

    const removeCustom = (card: PiuMenoCard) => {
        setCustomCards((list) => list.filter((c) => cardKey(c) !== cardKey(card)));
        used.current.delete(cardKey(card));
    };

    const resetStats = () => {
        setHistory([]);
        toast.success("Statistiche azzerate");
    };

    const voting = phase === "pass1" || phase === "vote1" || phase === "pass2" || phase === "vote2";
    const revealing = phase === "reveal" && !revealDone;
    const outcome = realVote && guessVote ? computeOutcome(realVote, guessVote) : null;

    return (
        <div className="relative min-h-[100dvh] overflow-x-hidden">
            <FloatingHearts />
            <Confetti ref={confetti} />

            <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-4" style={SAFE_TOP}>
                {/* Barra in alto: compatta, le impostazioni stanno nel pannello */}
                <header className="sticky top-0 z-40 -mx-4 flex items-center gap-1 bg-background/85 px-2 py-1.5 backdrop-blur-md">
                    <button
                        type="button"
                        onClick={onBack}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-accent/10"
                        aria-label="Torna ai giochi"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div className="min-w-0 flex-1 leading-none">
                        <h1 className="truncate font-cute text-xl font-bold">Più, Meno</h1>
                        <p className="truncate text-xs font-semibold text-muted-foreground">o Indifferente?</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setStatsOpen(true)}
                        disabled={voting || revealing}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-accent/10 disabled:opacity-40"
                        aria-label="Statistiche e cronologia"
                    >
                        <BarChart3 className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setCustomOpen(true)}
                        disabled={voting || revealing}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-accent/10 disabled:opacity-40"
                        aria-label="Aggiungi una carta"
                    >
                        <Plus className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setSettingsOpen(true)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-accent/10"
                        aria-label="Impostazioni"
                    >
                        <SlidersHorizontal className="h-5 w-5" />
                    </button>
                </header>

                {phase === "card" && <div className="pt-2"><ScoreStrip stats={stats} /></div>}

                {round && phase === "card" && (
                    <CardScreen
                        card={round.card}
                        protagonist={round.protagonist}
                        roundId={round.id}
                        onStart={() => goTo("pass1")}
                        onSkip={nextCard}
                    />
                )}

                {round && (phase === "vote1" || phase === "vote2") && (
                    <VoteScreen
                        // key diversa per i due voti: il secondo parte da zero, senza stato del primo
                        key={`${round.id}-${phase}`}
                        voter={phase === "vote1" ? round.protagonist : other(round.protagonist)}
                        protagonist={round.protagonist}
                        card={round.card}
                        step={phase === "vote1" ? 1 : 2}
                        locked={locked}
                        onVote={castVote}
                        onUndo={undoVote}
                        onConfirm={confirmVote}
                    />
                )}

                {round && phase === "reveal" && realVote && guessVote && outcome && (
                    <RevealScreen
                        key={round.id}
                        protagonist={round.protagonist}
                        card={round.card}
                        real={realVote}
                        guess={guessVote}
                        outcome={outcome}
                        stats={stats}
                        play={play}
                        onCelebrate={() => confetti.current?.fire()}
                        onDone={() => setRevealDone(true)}
                        onNext={nextCard}
                    />
                )}
            </div>

            {round && phase === "pass1" && (
                <PassScreen key="pass1" player={round.protagonist} step={1} onReady={() => goTo("vote1")} onExit={exitRound} />
            )}
            {round && phase === "pass2" && (
                <PassScreen key="pass2" player={other(round.protagonist)} step={2} onReady={() => goTo("vote2")} onExit={exitRound} />
            )}

            <SettingsDrawer open={settingsOpen} onOpenChange={setSettingsOpen} settings={settings} onChange={setSettings} counts={counts} />
            <StatsDialog open={statsOpen} onOpenChange={setStatsOpen} history={history} onReset={resetStats} />
            <CustomCardDialog open={customOpen} onOpenChange={setCustomOpen} customCards={customCards} onAdd={addCustom} onRemove={removeCustom} />
        </div>
    );
};

export default PiuMenoGame;
