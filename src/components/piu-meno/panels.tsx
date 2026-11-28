import { useState } from "react";
import { Dices, Repeat, Trash2, Volume2, VolumeX, Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CATEGORIES, type PiuMenoCard } from "@/data/piuMenoCards";
import { cn } from "@/lib/utils";
import {
    DRAW_MODES,
    PLAYERS,
    VOTE_META,
    computeStats,
    formatPoints,
    other,
    type DrawMode,
    type HistoryEntry,
    type Settings,
    type StatLine,
} from "./shared";
import { PlayerIcon } from "./screens";

const DIALOG = "max-h-[88dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-[2rem] border-2 border-pink-100 p-5 sm:rounded-[2rem]";

const chip = (active: boolean) =>
    cn(
        "flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 text-sm font-semibold transition-colors",
        active ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-pink-100 bg-card hover:border-accent",
    );

// ---- Impostazioni ----------------------------------------------------------

const ModeIcon = ({ mode }: { mode: DrawMode }) => {
    if (mode === "random") return <Dices className="h-4 w-4" />;
    if (mode === "alternate") return <Repeat className="h-4 w-4" />;
    return <PlayerIcon player={mode} className="h-5 w-5" />;
};

export const SettingsDrawer = ({
    open,
    onOpenChange,
    settings,
    onChange,
    counts,
}: {
    open: boolean;
    onOpenChange: (o: boolean) => void;
    settings: Settings;
    onChange: (s: Settings) => void;
    counts: Record<string, number>;
}) => (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent className="mx-auto max-h-[90dvh] max-w-lg rounded-t-[2rem] border-2 border-pink-100">
            <div className="overflow-y-auto px-5" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
                <DrawerHeader className="px-0 text-left">
                    <DrawerTitle className="font-cute text-2xl text-primary">Impostazioni</DrawerTitle>
                    <DrawerDescription>Valgono dalla prossima carta.</DrawerDescription>
                </DrawerHeader>

                <section className="space-y-2">
                    <h3 className="text-sm font-bold">Chi è il protagonista</h3>
                    <div className="grid grid-cols-2 gap-2">
                        {DRAW_MODES.map((m) => (
                            <button
                                key={m.value}
                                type="button"
                                onClick={() => onChange({ ...settings, mode: m.value })}
                                className={chip(settings.mode === m.value)}
                                aria-pressed={settings.mode === m.value}
                            >
                                <ModeIcon mode={m.value} />
                                {m.label}
                            </button>
                        ))}
                    </div>
                </section>

                <section className="mt-5 space-y-2">
                    <h3 className="text-sm font-bold">Categoria</h3>
                    <div className="grid grid-cols-2 gap-2">
                        {CATEGORIES.map((c) => (
                            <button
                                key={c.value}
                                type="button"
                                onClick={() => onChange({ ...settings, category: c.value })}
                                className={cn(chip(settings.category === c.value), "justify-start text-left")}
                                aria-pressed={settings.category === c.value}
                            >
                                <span aria-hidden="true">{c.emoji}</span>
                                <span className="min-w-0 flex-1 leading-tight">{c.label}</span>
                                <span className="text-xs opacity-70">{counts[c.value] ?? 0}</span>
                            </button>
                        ))}
                    </div>
                    {settings.category !== "all" && !counts[settings.category] && (
                        <p className="text-xs text-muted-foreground">Questa categoria è vuota: si pesca da tutto il mazzo.</p>
                    )}
                </section>

                <section className="mt-5 flex items-center justify-between rounded-2xl border-2 border-pink-100 bg-card px-4 py-3">
                    <Label htmlFor="piumeno-sound" className="flex items-center gap-2 text-sm font-bold">
                        {settings.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                        Suoni
                    </Label>
                    <Switch
                        id="piumeno-sound"
                        checked={!settings.muted}
                        onCheckedChange={(on) => onChange({ ...settings, muted: !on })}
                    />
                </section>
            </div>
        </DrawerContent>
    </Drawer>
);

// ---- Statistiche -----------------------------------------------------------

const StatCard = ({ title, line, cls }: { title: string; line: StatLine; cls: string }) => (
    <div className="rounded-2xl border-2 border-pink-100 bg-card p-3">
        <p className="text-xs font-bold text-muted-foreground">{title}</p>
        <p className={cn("font-cute text-3xl font-bold", cls)}>{line.rounds ? `${line.pct}%` : "–"}</p>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-500 transition-all" style={{ width: `${line.pct}%` }} />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
            {formatPoints(line.points)}/{line.rounds} punti · {line.exact} match esatti
        </p>
    </div>
);

const OUTCOME_LABEL = { perfect: "Match", almost: "Quasi", opposite: "Sbagliato" } as const;
const OUTCOME_CLS = {
    perfect: "bg-emerald-100 text-emerald-700",
    almost: "bg-amber-100 text-amber-800",
    opposite: "bg-rose-100 text-rose-700",
} as const;

const time = (ts: number) =>
    new Date(ts).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export const StatsDialog = ({
    open,
    onOpenChange,
    history,
    onReset,
}: {
    open: boolean;
    onOpenChange: (o: boolean) => void;
    history: HistoryEntry[];
    onReset: () => void;
}) => {
    const [confirm, setConfirm] = useState(false);
    const stats = computeStats(history);
    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className={DIALOG}>
                    <DialogHeader className="text-left">
                        <DialogTitle className="font-cute text-2xl text-primary">Statistiche di coppia</DialogTitle>
                        <DialogDescription>Mezzo punto quando uno dei due dice indifferente.</DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <StatCard title="Sintonia totale" line={stats.total} cls="text-primary" />
                        <div className="grid grid-cols-2 gap-2">
                            <StatCard title="Andrea indovina Gine" line={stats.andreaGuesses} cls={PLAYERS.andrea.text} />
                            <StatCard title="Gine indovina Andrea" line={stats.gineGuesses} cls={PLAYERS.gine.text} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-sm font-bold">Cronologia</h3>
                        {history.length === 0 ? (
                            <p className="rounded-2xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
                                Ancora nessun round. Pescate la prima carta!
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {[...history].reverse().map((e) => (
                                    <li key={e.id} className="rounded-2xl border border-pink-100 bg-card p-3">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className={cn("inline-flex items-center gap-1 font-bold", PLAYERS[e.protagonist].text)}>
                                                <PlayerIcon player={e.protagonist} className="h-4 w-4" />
                                                {PLAYERS[e.protagonist].name}
                                            </span>
                                            <span className="text-muted-foreground">{time(e.ts)}</span>
                                        </div>
                                        <p className="mt-1 text-sm font-semibold leading-snug break-words">
                                            <span className="mr-1" aria-hidden="true">{e.emoji}</span>
                                            {e.trait}
                                        </p>
                                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.7rem] font-bold">
                                            <span className={cn("rounded-full px-2 py-0.5", VOTE_META[e.real].chip)}>
                                                {PLAYERS[e.protagonist].name}: {VOTE_META[e.real].label}
                                            </span>
                                            <span className={cn("rounded-full px-2 py-0.5", VOTE_META[e.guess].chip)}>
                                                {PLAYERS[other(e.protagonist)].name}: {VOTE_META[e.guess].label}
                                            </span>
                                            <span className={cn("ml-auto rounded-full px-2 py-0.5", OUTCOME_CLS[e.outcome])}>
                                                {OUTCOME_LABEL[e.outcome]} +{formatPoints(e.points)}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {history.length > 0 && (
                        <Button
                            variant="outline"
                            onClick={() => setConfirm(true)}
                            className="h-11 rounded-full border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                            <Trash2 className="h-4 w-4" />
                            Azzera statistiche
                        </Button>
                    )}
                </DialogContent>
            </Dialog>

            <AlertDialog open={confirm} onOpenChange={setConfirm}>
                <AlertDialogContent className="w-[calc(100%-2rem)] rounded-[2rem] sm:rounded-[2rem]">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="font-cute">Azzerare tutto?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Cancella punteggi e cronologia dei round. Le carte create da voi restano.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2">
                        <AlertDialogCancel className="rounded-full">Annulla</AlertDialogCancel>
                        <AlertDialogAction className="rounded-full bg-rose-500 hover:bg-rose-600" onClick={onReset}>
                            Azzera
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

// ---- Carte personalizzate --------------------------------------------------

const EMOJI_PICKS = ["✨", "💕", "😍", "🙈", "🔥", "🍕", "🎮", "🐶", "🌙", "🎤", "📚", "✈️"];
const TITLE_MAX = 90;

export const CustomCardDialog = ({
    open,
    onOpenChange,
    customCards,
    onAdd,
    onRemove,
}: {
    open: boolean;
    onOpenChange: (o: boolean) => void;
    customCards: PiuMenoCard[];
    /** true se aggiunta; drawNow per estrarla subito */
    onAdd: (card: PiuMenoCard, drawNow: boolean) => boolean;
    onRemove: (card: PiuMenoCard) => void;
}) => {
    const [title, setTitle] = useState("");
    const [emoji, setEmoji] = useState("✨");
    const [category, setCategory] = useState("Custom");

    const submit = (drawNow: boolean) => {
        const clean = title.trim().replace(/\s+/g, " ").slice(0, TITLE_MAX);
        if (!clean) return;
        const ok = onAdd({ title: clean, emoji: emoji.trim() || "✨", category }, drawNow);
        if (ok) setTitle("");
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={DIALOG}>
                <DialogHeader className="text-left">
                    <DialogTitle className="font-cute text-2xl text-primary">Nuova caratteristica</DialogTitle>
                    <DialogDescription>
                        Scrivi le parole che cambiano con «/o /a»: «sportivo/a» diventa «sportiva» per la tipa di Andrea e
                        «sportivo» per il tipo di Gine. Funzionano anche «lo/la» e «gli/le».
                    </DialogDescription>
                </DialogHeader>

                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        submit(false);
                    }}
                >
                    <div className="space-y-1.5">
                        <Label htmlFor="piumeno-title">Caratteristica</Label>
                        <Input
                            id="piumeno-title"
                            value={title}
                            maxLength={TITLE_MAX}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Es. Canta sotto la doccia stonato/a"
                            className="h-12 rounded-2xl text-base"
                            autoComplete="off"
                        />
                        <p className="text-right text-xs text-muted-foreground">{title.length}/{TITLE_MAX}</p>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="piumeno-emoji">Emoji</Label>
                        <div className="flex items-center gap-2">
                            <Input
                                id="piumeno-emoji"
                                value={emoji}
                                maxLength={8}
                                onChange={(e) => setEmoji(e.target.value)}
                                className="h-12 w-16 shrink-0 rounded-2xl text-center text-2xl"
                                autoComplete="off"
                            />
                            <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto pb-1">
                                {EMOJI_PICKS.map((em) => (
                                    <button
                                        key={em}
                                        type="button"
                                        onClick={() => setEmoji(em)}
                                        className={cn(
                                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl transition-colors",
                                            emoji === em ? "bg-primary/15 ring-2 ring-primary" : "hover:bg-muted",
                                        )}
                                        aria-label={`Usa ${em}`}
                                    >
                                        {em}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label>Categoria</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {CATEGORIES.filter((c) => c.value !== "all").map((c) => (
                                <button
                                    key={c.value}
                                    type="button"
                                    onClick={() => setCategory(c.value)}
                                    className={cn(chip(category === c.value), "justify-start text-left text-xs")}
                                    aria-pressed={category === c.value}
                                >
                                    <span aria-hidden="true">{c.emoji}</span>
                                    <span className="leading-tight">{c.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Button
                            type="button"
                            disabled={!title.trim()}
                            onClick={() => submit(true)}
                            className="h-12 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 text-base font-bold text-white"
                        >
                            <Zap className="h-5 w-5" />
                            Aggiungi ed estrai subito
                        </Button>
                        <Button type="submit" variant="outline" disabled={!title.trim()} className="h-12 rounded-full text-base">
                            <Plus className="h-5 w-5" />
                            Aggiungi al mazzo
                        </Button>
                    </div>
                </form>

                {customCards.length > 0 && (
                    <div className="space-y-2">
                        <h3 className="text-sm font-bold">Le vostre carte ({customCards.length})</h3>
                        <ul className="space-y-1.5">
                            {customCards.map((c) => (
                                <li key={`${c.category}|${c.title}`} className="flex items-center gap-2 rounded-2xl border border-pink-100 bg-card py-1.5 pl-3 pr-1.5">
                                    <span aria-hidden="true">{c.emoji}</span>
                                    <span className="min-w-0 flex-1 text-sm leading-snug break-words">{c.title}</span>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onRemove(c)}
                                        className="h-10 w-10 shrink-0 rounded-full text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                                        aria-label={`Elimina ${c.title}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
