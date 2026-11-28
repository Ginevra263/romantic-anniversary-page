import { useEffect, useState, type ReactNode } from "react";
import { Lock, RotateCcw, Shuffle, X, ArrowRight, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CloudIcon, HeartIcon, PenguinIcon, SmileIcon, StarIcon, TwoHeartsIcon } from "@/components/CuteIcons";
import { CATEGORIES, type Outcome, type Player, type PiuMenoCard, type Vote } from "@/data/piuMenoCards";
import { formatTrait } from "@/data/piuMenoCards";
import { cn } from "@/lib/utils";
import {
    OUTCOME_POINTS,
    PLAYERS,
    VOTES,
    VOTE_META,
    cardQuestion,
    formatPoints,
    other,
    outcomeSubtitle,
    outcomeTitle,
    partnerIntro,
    roleQuestion,
    voteHint,
    type StatLine,
    computeStats,
    SAFE_TOP,
    SAFE_BOTTOM,
} from "./shared";
import type { SoundName } from "./useSounds";


const ENTER = "animate-in fade-in slide-in-from-bottom-4 duration-500";

export const PlayerIcon = ({ player, className }: { player: Player; className?: string }) =>
    player === "andrea" ? <PenguinIcon className={className} /> : <SmileIcon className={className} />;

const categoryLabel = (value: string) => CATEGORIES.find((c) => c.value === value)?.label ?? value;

/** Pulsante grande da pollice, usato in fondo alle schermate. */
export const BigButton = ({ className, children, ...props }: React.ComponentProps<typeof Button>) => (
    <Button
        size="lg"
        className={cn(
            "h-14 w-full rounded-full text-base font-bold shadow-lg transition-transform active:scale-[0.97] [&_svg]:size-5",
            className,
        )}
        {...props}
    >
        {children}
    </Button>
);

/** Barra in fondo, sempre raggiungibile col pollice e fuori dalla safe area. */
export const BottomBar = ({ children }: { children: ReactNode }) => (
    <div
        className="sticky bottom-0 z-40 -mx-4 mt-auto space-y-2 bg-gradient-to-t from-background via-background/95 to-transparent px-4 pt-6"
        style={SAFE_BOTTOM}
    >
        {children}
    </div>
);

// ---- Carta ---------------------------------------------------------------

export const TraitCard = ({
    card,
    protagonist,
    compact = false,
}: {
    card: PiuMenoCard;
    protagonist: Player;
    compact?: boolean;
}) => {
    const meta = PLAYERS[protagonist];
    return (
        <div className="relative overflow-hidden rounded-[2rem] border-2 border-pink-100 bg-card soft-shadow">
            <div className={cn("h-2 bg-gradient-to-r", meta.gradient)} />
            <HeartIcon className="absolute right-4 top-6 h-6 w-6 opacity-20" />
            <HeartIcon className="absolute bottom-4 left-4 h-5 w-5 opacity-15" />
            <div className={cn("flex flex-col items-center text-center", compact ? "gap-2 px-5 py-4" : "gap-3 px-6 py-6")}>
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold", meta.soft)}>
                    <PlayerIcon player={protagonist} className="h-4 w-4" />
                    Protagonista: {meta.name}
                </span>
                {!compact && (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-pink-50 to-rose-100 text-5xl shadow-inner">
                        <span aria-hidden="true">{card.emoji}</span>
                    </div>
                )}
                <p className={cn("font-script font-bold text-primary", compact ? "text-xl" : "text-2xl")}>
                    {partnerIntro(protagonist)}
                </p>
                <p className={cn("font-cute font-semibold leading-snug text-foreground break-words", compact ? "text-lg" : "text-2xl")}>
                    {compact && <span className="mr-1.5" aria-hidden="true">{card.emoji}</span>}
                    {formatTrait(card.title, protagonist)}
                </p>
                {!compact && (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                        {categoryLabel(card.category)}
                    </span>
                )}
            </div>
        </div>
    );
};

// ---- Schermata carta -----------------------------------------------------

export const CardScreen = ({
    card,
    protagonist,
    roundId,
    onStart,
    onSkip,
}: {
    card: PiuMenoCard;
    protagonist: Player;
    roundId: string;
    onStart: () => void;
    onSkip: () => void;
}) => {
    const meta = PLAYERS[protagonist];
    const guesser = PLAYERS[other(protagonist)];
    return (
        <>
            <div key={roundId} className={cn("flex flex-1 flex-col justify-center gap-4 py-4", ENTER)}>
                <TraitCard card={card} protagonist={protagonist} />
                <p className="px-2 text-center font-cute text-lg font-semibold text-primary">{cardQuestion(protagonist)}</p>
                <p className="px-4 text-center text-sm text-muted-foreground">
                    Vota {meta.first} {meta.name} col suo gusto vero, poi {guesser.name} prova a indovinare. Voti segreti, un telefono solo.
                </p>
            </div>
            <BottomBar>
                <BigButton onClick={onStart} className={cn("border-0 bg-gradient-to-r text-white", meta.gradient)}>
                    <Lock />
                    Si vota: inizia {meta.name}
                </BigButton>
                <Button variant="ghost" onClick={onSkip} className="h-11 w-full rounded-full text-muted-foreground">
                    <Shuffle className="h-4 w-4" />
                    Cambia carta
                </Button>
            </BottomBar>
        </>
    );
};

// ---- Copertura: passa il telefono -----------------------------------------

export const PassScreen = ({
    player,
    step,
    onReady,
    onExit,
}: {
    player: Player;
    step: 1 | 2;
    onReady: () => void;
    onExit: () => void;
}) => {
    const meta = PLAYERS[player];
    const prev = PLAYERS[other(player)];
    return (
        <div
            className={cn("fixed inset-0 z-[60] flex flex-col bg-gradient-to-br px-5 text-white animate-in fade-in duration-300", meta.gradient)}
            style={{ ...SAFE_TOP, ...SAFE_BOTTOM }}
            role="dialog"
            aria-modal="true"
            aria-label={`Tocca a ${meta.name}`}
        >
            <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-25" aria-hidden="true">
                <HeartIcon className="absolute left-[8%] top-[18%] h-10 w-10 animate-float" />
                <HeartIcon className="absolute right-[10%] top-[30%] h-7 w-7 animate-float-delayed" />
                <HeartIcon className="absolute bottom-[26%] left-[16%] h-8 w-8 animate-float-delayed" />
                <HeartIcon className="absolute bottom-[34%] right-[14%] h-12 w-12 animate-float" />
            </div>

            <div className="relative flex items-center justify-between">
                <button
                    type="button"
                    onClick={onExit}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
                    aria-label="Esci dal round"
                >
                    <X className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
                    <span className={cn("h-2 w-2 rounded-full", step >= 1 ? "bg-white" : "bg-white/40")} />
                    <span className={cn("h-2 w-2 rounded-full", step >= 2 ? "bg-white" : "bg-white/40")} />
                    <span className="ml-1">Voto {step} di 2</span>
                </div>
            </div>

            <div className="relative flex flex-1 flex-col items-center justify-center gap-5 text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-xl animate-in zoom-in-50 duration-500">
                    <PlayerIcon player={player} className="h-16 w-16" />
                </div>
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-white/85">Passa il telefono</p>
                <h2 className="font-cute text-5xl font-bold leading-tight text-white drop-shadow-sm">
                    Tocca {meta.toName.split(" ")[0]}
                    <br />
                    {meta.name}
                </h2>
                <p className="max-w-xs text-base text-white/90">
                    {step === 1
                        ? `Voti ${meta.first}: dici il tuo gusto vero, in segreto.`
                        : `Il voto di ${prev.name} è chiuso a chiave. Ora prova a indovinare!`}
                </p>
                <p className="max-w-xs text-sm text-white/75">Guarda solo tu lo schermo.</p>
            </div>

            <button
                type="button"
                onClick={onReady}
                className={cn(
                    "relative h-16 w-full rounded-full bg-white text-lg font-bold shadow-xl transition-transform active:scale-[0.97]",
                    meta.text,
                )}
            >
                Sono {meta.name}, sono {meta.ready}
            </button>
        </div>
    );
};

// ---- Voto segreto ----------------------------------------------------------

export const VoteScreen = ({
    voter,
    protagonist,
    card,
    step,
    locked,
    onVote,
    onUndo,
    onConfirm,
}: {
    voter: Player;
    protagonist: Player;
    card: PiuMenoCard;
    step: 1 | 2;
    locked: boolean;
    onVote: (v: Vote) => void;
    onUndo: () => void;
    onConfirm: () => void;
}) => {
    const meta = PLAYERS[voter];
    const own = voter === protagonist;
    return (
        <div className={cn("flex flex-1 flex-col gap-4 py-2", ENTER)}>
            <div className="flex items-center justify-center gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-bold", meta.soft)}>
                    <PlayerIcon player={voter} className="h-5 w-5" />
                    {meta.name} · {own ? "il tuo gusto vero" : "indovina"}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">{step}/2</span>
            </div>

            <TraitCard card={card} protagonist={protagonist} compact />

            {locked ? (
                // Stessa schermata qualunque sia il voto: nessun colore o animazione lo tradisce.
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4 text-center animate-in fade-in zoom-in-95 duration-300">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-white shadow-lg">
                        <Lock className="h-9 w-9" />
                    </div>
                    <h2 className="font-cute text-2xl font-bold">Voto segreto salvato</h2>
                    <p className="max-w-xs text-sm text-muted-foreground">
                        Nessuno lo vedrà fino alla rivelazione.
                        {step === 1 ? ` Ora passa il telefono a ${PLAYERS[other(voter)].name}.` : ""}
                    </p>
                </div>
            ) : (
                <>
                    <p className="px-1 text-center font-cute text-lg font-semibold leading-snug text-primary">
                        {roleQuestion(voter, protagonist)}
                    </p>
                    <div className="flex flex-col gap-3">
                        {VOTES.map((v) => (
                            <button
                                key={v}
                                type="button"
                                onClick={() => onVote(v)}
                                className={cn(
                                    "flex min-h-[4.5rem] w-full items-center gap-4 rounded-[1.75rem] bg-gradient-to-r px-4 py-3 text-left text-white shadow-lg transition-transform active:scale-[0.97]",
                                    VOTE_META[v].button,
                                )}
                            >
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/25 font-cute text-3xl font-bold" aria-hidden="true">
                                    {VOTE_META[v].symbol}
                                </span>
                                <span className="flex min-w-0 flex-col">
                                    <span className="font-cute text-xl font-bold tracking-wide">{VOTE_META[v].label}</span>
                                    <span className="text-sm font-medium text-white/90">{voteHint(v, voter, protagonist)}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </>
            )}

            {locked && (
                <BottomBar>
                    <BigButton onClick={onConfirm} className="border-0 bg-gradient-to-r from-pink-500 to-rose-500 text-white">
                        {step === 1 ? `Passa il telefono a ${PLAYERS[other(voter)].name}` : "Scopri il risultato"}
                        <ArrowRight />
                    </BigButton>
                    <Button variant="ghost" onClick={onUndo} className="h-11 w-full rounded-full text-muted-foreground">
                        <Undo2 className="h-4 w-4" />
                        Annulla e rivota
                    </Button>
                </BottomBar>
            )}
        </div>
    );
};

// ---- Rivelazione -----------------------------------------------------------

const RevealCard = ({ label, vote, player, flipped }: { label: string; vote: Vote; player: Player; flipped: boolean }) => (
    <div className="flex flex-col items-center gap-2">
        <span className="text-center text-xs font-bold leading-tight text-muted-foreground">{label}</span>
        <div className="h-36 w-full [perspective:900px]">
            <div
                className={cn(
                    "relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:duration-0",
                    flipped && "[transform:rotateY(180deg)]",
                )}
            >
                <div
                    className={cn(
                        "absolute inset-0 flex items-center justify-center rounded-3xl bg-gradient-to-br shadow-lg [backface-visibility:hidden]",
                        PLAYERS[player].gradient,
                    )}
                >
                    <HeartIcon className="h-14 w-14 animate-heartbeat" />
                </div>
                <div
                    className={cn(
                        "absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-3xl shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]",
                        VOTE_META[vote].chip,
                    )}
                >
                    <span className="font-cute text-5xl font-bold leading-none" aria-hidden="true">{VOTE_META[vote].symbol}</span>
                    <span className="px-1 text-center font-cute text-[0.95rem] font-bold tracking-tight">{VOTE_META[vote].label}</span>
                </div>
            </div>
        </div>
    </div>
);

const OUTCOME_STYLE: Record<Outcome, { icon: ReactNode; text: string; pill: string }> = {
    perfect: { icon: <TwoHeartsIcon className="h-14 w-14" />, text: "text-primary", pill: "bg-emerald-100 text-emerald-700" },
    almost: { icon: <StarIcon className="h-14 w-14" />, text: "text-amber-600", pill: "bg-amber-100 text-amber-800" },
    opposite: { icon: <CloudIcon className="h-14 w-14" />, text: "text-rose-600", pill: "bg-rose-100 text-rose-700" },
};

const OUTCOME_SOUND: Record<Outcome, SoundName> = { perfect: "match", almost: "almost", opposite: "wrong" };

export const RevealScreen = ({
    protagonist,
    card,
    real,
    guess,
    outcome,
    stats,
    play,
    onCelebrate,
    onDone,
    onNext,
}: {
    protagonist: Player;
    card: PiuMenoCard;
    real: Vote;
    guess: Vote;
    outcome: Outcome;
    stats: ReturnType<typeof computeStats>;
    play: (s: SoundName) => void;
    onCelebrate: () => void;
    onDone: () => void;
    onNext: () => void;
}) => {
    const [count, setCount] = useState(3);
    const [flipped, setFlipped] = useState(false);
    const [shown, setShown] = useState(false);
    const guesser = other(protagonist);
    const points = OUTCOME_POINTS[outcome];
    const style = OUTCOME_STYLE[outcome];
    const own: StatLine = protagonist === "andrea" ? stats.gineGuesses : stats.andreaGuesses;

    useEffect(() => {
        const timers: number[] = [];
        const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
        play("tick");
        at(750, () => { setCount(2); play("tick"); });
        at(1500, () => { setCount(1); play("tick"); });
        at(2250, () => { setCount(0); setFlipped(true); });
        at(3050, () => {
            setShown(true);
            play(OUTCOME_SOUND[outcome]);
            if (outcome === "perfect") onCelebrate();
            onDone();
        });
        return () => timers.forEach((t) => window.clearTimeout(t));
        // la sequenza parte una volta sola, al montaggio della schermata
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <div className="flex flex-1 flex-col gap-4 py-2">
                <TraitCard card={card} protagonist={protagonist} compact />

                <div className="relative grid grid-cols-2 gap-3">
                    <RevealCard label={`Gusto reale di ${PLAYERS[protagonist].name}`} vote={real} player={protagonist} flipped={flipped} />
                    <RevealCard label={`Ipotesi di ${PLAYERS[guesser].name}`} vote={guess} player={guesser} flipped={flipped} />
                    {count > 0 && (
                        <div className="pointer-events-none absolute inset-0 top-6 flex items-center justify-center">
                            <span
                                key={count}
                                className="flex h-20 w-20 items-center justify-center rounded-full bg-white font-cute text-5xl font-bold text-primary shadow-xl ring-4 ring-pink-200 animate-in zoom-in-50 fade-in duration-300"
                            >
                                {count}
                            </span>
                        </div>
                    )}
                </div>

                {shown ? (
                    <div className="flex flex-col items-center gap-2 text-center animate-in fade-in zoom-in-95 duration-500">
                        <div className={outcome === "perfect" ? "animate-heartbeat" : "animate-wiggle"}>{style.icon}</div>
                        <h2 className={cn("font-cute text-2xl font-bold leading-tight", style.text)}>{outcomeTitle(outcome, protagonist)}</h2>
                        <p className="max-w-sm text-sm text-muted-foreground">{outcomeSubtitle(real, guess, protagonist)}</p>
                        <span className={cn("rounded-full px-3 py-1 text-sm font-bold", style.pill)}>
                            +{formatPoints(points)} {points === 1 ? "punto" : "punti"}
                        </span>
                        <div className="mt-1 grid w-full grid-cols-2 gap-2">
                            <div className="rounded-2xl bg-card px-3 py-2 soft-shadow">
                                <p className="text-[0.7rem] font-bold uppercase tracking-wide text-muted-foreground">Sintonia</p>
                                <p className="font-cute text-2xl font-bold text-primary">{stats.total.pct}%</p>
                                <p className="text-[0.7rem] text-muted-foreground">
                                    {formatPoints(stats.total.points)}/{stats.total.rounds} punti
                                </p>
                            </div>
                            <div className="rounded-2xl bg-card px-3 py-2 soft-shadow">
                                <p className="text-[0.7rem] font-bold uppercase tracking-wide text-muted-foreground">
                                    {PLAYERS[guesser].name} indovina {PLAYERS[protagonist].name}
                                </p>
                                <p className={cn("font-cute text-2xl font-bold", PLAYERS[guesser].text)}>{own.pct}%</p>
                                <p className="text-[0.7rem] text-muted-foreground">
                                    {formatPoints(own.points)}/{own.rounds} punti · {own.exact} match
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <p className="text-center font-cute text-lg font-semibold text-primary animate-pulse">
                        {flipped ? "Ecco qua..." : "Rullo di tamburi..."}
                    </p>
                )}
            </div>

            {shown && (
                <BottomBar>
                    <BigButton onClick={onNext} className="border-0 bg-gradient-to-r from-pink-500 to-rose-500 text-white animate-in fade-in duration-500">
                        <RotateCcw />
                        Prossima carta
                    </BigButton>
                </BottomBar>
            )}
        </>
    );
};

// ---- Mini punteggi in cima -------------------------------------------------

export const ScoreStrip = ({ stats }: { stats: ReturnType<typeof computeStats> }) => {
    const items = [
        { label: "Sintonia", value: stats.total, cls: "text-primary" },
        { label: "Andrea indovina", value: stats.andreaGuesses, cls: PLAYERS.andrea.text },
        { label: "Gine indovina", value: stats.gineGuesses, cls: PLAYERS.gine.text },
    ];
    return (
        <div className="grid grid-cols-3 gap-2">
            {items.map((it) => (
                <div key={it.label} className="rounded-2xl border border-pink-100 bg-card/80 px-2 py-1.5 text-center backdrop-blur-sm">
                    <p className="truncate text-[0.65rem] font-bold uppercase tracking-wide text-muted-foreground">{it.label}</p>
                    <p className={cn("font-cute text-lg font-bold leading-tight", it.cls)}>
                        {it.value.rounds ? `${it.value.pct}%` : "–"}
                    </p>
                </div>
            ))}
        </div>
    );
};
