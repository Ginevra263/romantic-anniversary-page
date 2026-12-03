import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import FloatingHearts from "@/components/FloatingHearts";
import { GiftIcon, HeartIcon } from "@/components/CuteIcons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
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
import { useAuth } from "@/features/auth/auth-context";
import { PROFILES, otherPerson } from "@/features/auth/people";
import { createCoupon, deleteCoupon, markSeen, redeemCoupon, useCoupons, type CouponList } from "./api";
import { CouponTicket } from "./CouponTicket";
import { CreateCouponDialog } from "./CreateCouponDialog";
import { couponErrorMessage, loadErrorMessage, type CouponAction } from "./errors";
import { CouponReceivedFx, CouponRedeemFx, CouponSentFx } from "./fx";
import { useSticky } from "./fx/hooks";
import { LIMITS, TEAR_MS, type Coupon, type CouponDraft } from "./model";

type Tab = "received" | "sent";

/** Copia del set senza `id` (stesso set se non c'era, cosi React non ridisegna per niente). */
const without = (ids: ReadonlySet<string>, id: string): ReadonlySet<string> => {
  if (!ids.has(id)) return ids;
  const next = new Set(ids);
  next.delete(id);
  return next;
};

const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

/** Quanto resta acceso il bagliore sui biglietti appena arrivati o appena regalati. */
const HIGHLIGHT_MS = 2600;
/** Attesa tra il cambio di tab e l'entrata del biglietto nuovo: la lista deve essere gia montata. */
const REVEAL_DELAY_MS = 80;

/**
 * Avvia una scrittura senza aspettare il server: la scrittura locale aggiorna subito la UI,
 * mentre offline la conferma puo arrivare dopo ore. Se il server rifiuta, Firestore annulla
 * la modifica locale da solo e qui arriva un messaggio che dice perche.
 * Restituisce null se la scrittura non e nemmeno partita.
 */
const startWrite = (action: CouponAction, write: () => Promise<unknown>): Promise<unknown> | null => {
  try {
    const pending = write();
    pending.catch((err) => toast.error(couponErrorMessage(action, err)));
    return pending;
  } catch (err) {
    toast.error(couponErrorMessage(action, err));
    return null;
  }
};

/** Vero se la pagina e davvero davanti agli occhi (non in una scheda in background). */
const usePageVisible = () => {
  const [visible, setVisible] = useState(() => typeof document === "undefined" || document.visibilityState === "visible");
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return visible;
};

/** setTimeout che si annullano da soli quando la schermata si chiude. */
const useTimeouts = () => {
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);
};

interface SentFxState {
  id: string;
  coupon: Pick<CouponDraft, "title" | "emoji" | "theme">;
}

interface CouponsGameProps {
  onBack: () => void;
}

const CouponsGame = ({ onBack }: CouponsGameProps) => {
  const { person: me } = useAuth();
  const partner = me ? PROFILES[otherPerson(me)] : null;

  const received = useCoupons("to", me);
  const sent = useCoupons("from", me);

  const [tab, setTab] = useState<Tab>("received");
  const pageVisible = usePageVisible();
  const reduceMotion = useReducedMotion();
  const later = useTimeouts();

  const [creating, setCreating] = useState(false);
  const [redeeming, setRedeeming] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const deletingShown = useSticky(deleting);
  const [tearing, setTearing] = useState<Coupon | null>(null);
  // Riscatti partiti e non ancora confermati: un doppio click non ne manda un secondo.
  const redeemingIds = useRef(new Set<string>());

  // Effetti a schermo intero.
  const [sentFx, setSentFx] = useState<SentFxState | null>(null);
  const [receivedFx, setReceivedFx] = useState<Coupon[] | null>(null);
  const [redeemFx, setRedeemFx] = useState<Coupon | null>(null);
  // Coupon gia annunciati in questa sessione: l'effetto non si ripete per gli stessi id.
  const announcedIds = useRef(new Set<string>());
  // Coupon regalati che il server ha rifiutato: niente entrata ne bagliore per loro.
  const rejectedIds = useRef(new Set<string>());

  // Biglietto appena regalato: resta fuori dalla lista finche l'effetto di invio non finisce, poi entra.
  const [hiddenSentId, setHiddenSentId] = useState<string | null>(null);
  const [enteringIds, setEnteringIds] = useState<ReadonlySet<string>>(new Set());
  const [highlightIds, setHighlightIds] = useState<ReadonlySet<string>>(new Set());
  const [scrollToId, setScrollToId] = useState<string | null>(null);
  // Arrivati in questa sessione: il badge "Nuovo" resta finche la schermata e aperta.
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());

  /** Bagliore temporaneo e scroll fino al primo biglietto. */
  const spotlight = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setHighlightIds(new Set(ids));
      setScrollToId(ids[0]);
      later(() => {
        setHighlightIds(new Set());
        setEnteringIds(new Set());
      }, HIGHLIGHT_MS);
    },
    [later],
  );

  useEffect(() => {
    if (!scrollToId) return;
    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(`coupon-${scrollToId}`)
        ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      setScrollToId(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [scrollToId, reduceMotion]);

  // Coupon ricevuti e mai visti: l'effetto parte quando la schermata e davvero davanti agli occhi,
  // su dati confermati dal server, e quando non c'e gia un altro momento in corso (sheet, dialog, effetti).
  // Si annunciano solo quelli ancora da usare: uno gia riscattato (da un altro dispositivo, o prima
  // che l'annuncio partisse) diventa "visto" in silenzio.
  const busy = creating || !!redeeming || !!deleting || !!tearing || !!sentFx || !!receivedFx || !!redeemFx;
  useEffect(() => {
    if (!pageVisible || received.loading || received.error || received.fromCache) return;
    const unseen = received.items.filter((c) => !c.seenAt && !announcedIds.current.has(c.id));
    for (const c of unseen) {
      if (c.status === "active") continue;
      announcedIds.current.add(c.id);
      // Se fallisce resta "non visto" lato server, ma qui non verra mai annunciato.
      markSeen(c.id).catch(() => undefined);
    }
    if (busy) return;
    const toAnnounce = unseen.filter((c) => c.status === "active");
    if (toAnnounce.length === 0) return;
    toAnnounce.forEach((c) => announcedIds.current.add(c.id));
    setReceivedFx(toAnnounce);
  }, [busy, pageVisible, received.items, received.loading, received.error, received.fromCache]);

  /** Chiuso l'annuncio: i coupon diventano "visti" e la tab "Per te" li mostra in evidenza. */
  const finishReceivedFx = () => {
    const shown = receivedFx ?? [];
    setReceivedFx(null);
    if (shown.length === 0) return;
    // Se la scrittura fallisce resta "non visto": l'annuncio tornera alla prossima apertura.
    shown.forEach((c) => markSeen(c.id).catch(() => undefined));
    const ids = shown.map((c) => c.id);
    setFresh((prev) => new Set([...prev, ...ids]));
    setTab("received");
    spotlight(ids);
  };

  /** Finito l'effetto di invio: si passa a "Regalati da te" e il biglietto nuovo entra in cima. */
  const finishSentFx = () => {
    const id = sentFx?.id;
    setSentFx(null);
    if (!id || rejectedIds.current.has(id)) return;
    setTab("sent");
    later(() => {
      if (rejectedIds.current.has(id)) return;
      setEnteringIds(new Set([id]));
      setHiddenSentId(null);
      spotlight([id]);
    }, REVEAL_DELAY_MS);
  };

  // Fine dello strappo: parte la festa, poi il biglietto puo scivolare tra i "Gia usati".
  useEffect(() => {
    if (!tearing) return;
    const t = window.setTimeout(
      () => {
        if (isOffline()) toast.success(`Coupon strappato! ${PROFILES[tearing.from].name} lo saprà appena torni online.`);
        setRedeemFx(tearing);
        setTearing(null);
      },
      reduceMotion ? 0 : TEAR_MS,
    );
    return () => window.clearTimeout(t);
  }, [tearing, reduceMotion]);

  const handleCreate = (draft: CouponDraft) => {
    if (!me || !partner) return false;
    const created: { id?: string } = {};
    const pending = startWrite("create", () => {
      const result = createCoupon(me, draft);
      created.id = result.id;
      return result.pending;
    });
    const id = created.id;
    if (!pending || !id) return false;
    // Il server ha rifiutato: Firestore toglie il biglietto e il toast spiega perche; qui si ferma la festa.
    pending.catch(() => {
      rejectedIds.current.add(id);
      setSentFx((fx) => (fx?.id === id ? null : fx));
      setHiddenSentId((h) => (h === id ? null : h));
      setEnteringIds((ids) => without(ids, id));
      setHighlightIds((ids) => without(ids, id));
    });
    if (isOffline()) toast.success(`Coupon pronto: arriva a ${partner.name} appena torni online.`);
    setHiddenSentId(id);
    setSentFx({ id, coupon: { title: draft.title.trim(), emoji: draft.emoji, theme: draft.theme } });
    return true;
  };

  const handleRedeem = (coupon: Coupon, note: string) => {
    if (redeemingIds.current.has(coupon.id)) return;
    redeemingIds.current.add(coupon.id);
    setRedeeming(null);
    setTearing(coupon);
    const stopTearing = () => setTearing((t) => (t?.id === coupon.id ? null : t));
    const pending = startWrite("redeem", () => redeemCoupon(coupon.id, note));
    if (!pending) {
      redeemingIds.current.delete(coupon.id);
      stopTearing();
      return;
    }
    pending.then(
      () => redeemingIds.current.delete(coupon.id),
      () => {
        redeemingIds.current.delete(coupon.id);
        stopTearing();
        setRedeemFx((fx) => (fx?.id === coupon.id ? null : fx));
      },
    );
  };

  const handleDelete = (coupon: Coupon) => {
    if (!startWrite("delete", () => deleteCoupon(coupon.id))) return;
    toast.success(isOffline() ? "Coupon ritirato: sparirà anche dall'altra parte appena torni online." : "Coupon ritirato.");
  };

  const activeReceived = received.items.filter((c) => c.status === "active").length;
  const openCreate = () => setCreating(true);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] overflow-x-clip pb-32 sm:pb-20">
        <FloatingHearts />
        <div className="relative mx-auto max-w-3xl px-4 pt-6 sm:pt-24">
          <Button variant="ghost" onClick={onBack} className="mb-3 h-11 gap-2 rounded-full px-4 sm:mb-4">
            <ArrowLeft className="h-4 w-4" />
            Torna ai Giochi
          </Button>

          <header className="mb-6 text-center animate-fade-in sm:mb-8">
            <h1 className="mb-2 flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 bg-clip-text text-3xl font-bold text-transparent sm:mb-3 sm:gap-3 sm:text-4xl">
              <GiftIcon className="h-10 w-10 shrink-0 sm:h-12 sm:w-12" />
              Coupon d'amore
            </h1>
            <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground sm:text-base">
              Regala promesse, riscattale quando vuoi.
              <HeartIcon className="h-5 w-5 shrink-0" />
            </p>
          </header>

          {!me || !partner ? (
            <Card className="rounded-[2rem] border-2 border-pink-100 p-8 text-center text-muted-foreground">
              Accedi per vedere i tuoi coupon.
            </Card>
          ) : (
            <>
              {/* Desktop: bottone in linea. Su telefono il bottone sta in fondo, sotto il pollice. */}
              <div className="mb-6 hidden justify-center sm:flex">
                <Button
                  size="lg"
                  onClick={openCreate}
                  className="gap-2 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-white transition-all hover:scale-105 hover:shadow-xl"
                >
                  <Plus className="h-5 w-5" />
                  Regala un coupon a {partner.name}
                </Button>
              </div>

              <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
                <TabsList className="sticky top-2 z-20 mb-5 grid h-auto w-full grid-cols-2 rounded-full bg-pink-100/90 p-1 backdrop-blur sm:static sm:mb-6 sm:bg-pink-100/70">
                  <TabsTrigger
                    value="received"
                    className="min-h-11 gap-2 rounded-full py-2 font-semibold data-[state=active]:text-rose-600"
                  >
                    Per te
                    {activeReceived > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 text-xs font-bold text-white">{activeReceived}</span>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="sent" className="min-h-11 rounded-full py-2 font-semibold data-[state=active]:text-rose-600">
                    Regalati da te
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="received">
                  <CouponSections
                    list={received}
                    empty={
                      <EmptyState
                        emoji="💌"
                        title="La cassetta è ancora vuota"
                        text={`Quando ${partner.name} ti regala un coupon, lo trovi qui.`}
                        action={`Regalane uno tu a ${partner.name}`}
                        onAction={openCreate}
                      />
                    }
                    pinnedActiveId={tearing?.id ?? null}
                    enteringIds={enteringIds}
                    render={(c) => (
                      <CouponTicket
                        coupon={c}
                        view="received"
                        fresh={fresh.has(c.id) && c.status === "active"}
                        highlight={highlightIds.has(c.id)}
                        tearing={tearing?.id === c.id}
                        onRedeem={() => setRedeeming(c)}
                      />
                    )}
                  />
                </TabsContent>

                <TabsContent value="sent">
                  <CouponSections
                    list={sent}
                    hiddenId={hiddenSentId}
                    enteringIds={enteringIds}
                    animateExit
                    empty={
                      <EmptyState
                        emoji="🎟️"
                        title="Il primo coupon è il più bello"
                        text={`Non hai ancora regalato coupon a ${partner.name}.`}
                        action="Regala il primo"
                        onAction={openCreate}
                      />
                    }
                    render={(c) => (
                      <CouponTicket
                        coupon={c}
                        view="sent"
                        highlight={highlightIds.has(c.id)}
                        onDelete={() => setDeleting(c)}
                      />
                    )}
                  />
                </TabsContent>
              </Tabs>

              {/* Telefono: bottone principale fisso in fondo, sopra la barra di sistema. */}
              <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background via-background/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 sm:hidden">
                <Button
                  size="lg"
                  onClick={openCreate}
                  className="pointer-events-auto h-14 w-full gap-2 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-base font-semibold text-white shadow-lg shadow-rose-300/50 active:scale-[0.98]"
                >
                  <Plus className="h-5 w-5" />
                  <span className="truncate">Regala un coupon a {partner.name}</span>
                </Button>
              </div>

              <CreateCouponDialog
                open={creating}
                onOpenChange={setCreating}
                partnerName={partner.name}
                partner={partner.id}
                onCreate={handleCreate}
              />

              <RedeemDialog
                coupon={redeeming}
                fromName={redeeming ? PROFILES[redeeming.from].name : ""}
                onClose={() => setRedeeming(null)}
                onConfirm={handleRedeem}
              />

              <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
                <AlertDialogContent className="w-[calc(100%-2rem)] rounded-[2rem]">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Ritirare questo coupon?</AlertDialogTitle>
                    <AlertDialogDescription className="break-words">
                      “{deletingShown?.title}” sparirà anche per {partner.name}. Si può fare solo finché non è stato riscattato.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="gap-2">
                    <AlertDialogCancel className="h-11 rounded-full">Tienilo</AlertDialogCancel>
                    <AlertDialogAction
                      className="h-11 rounded-full bg-rose-500 hover:bg-rose-600"
                      onClick={() => deleting && handleDelete(deleting)}
                    >
                      Ritira
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <CouponSentFx
                open={!!sentFx}
                coupon={sentFx?.coupon ?? null}
                recipientName={partner.name}
                onDone={finishSentFx}
              />
              <CouponReceivedFx
                open={!!receivedFx}
                coupons={receivedFx ?? []}
                senderName={partner.name}
                onDone={finishReceivedFx}
              />
              <CouponRedeemFx open={!!redeemFx} coupon={redeemFx} onDone={() => setRedeemFx(null)} />
            </>
          )}
        </div>
      </div>
    </MotionConfig>
  );
};

interface EmptyStateProps {
  emoji: string;
  title: string;
  text: string;
  action: string;
  onAction: () => void;
}

const EmptyState = ({ emoji, title, text, action, onAction }: EmptyStateProps) => (
  <Card className="rounded-[2rem] border-2 border-dashed border-pink-200 bg-gradient-to-br from-pink-500/5 to-rose-500/5 px-6 py-10 text-center">
    <motion.div
      aria-hidden="true"
      className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-white/80 text-4xl shadow-md shadow-pink-200/60"
      animate={{ y: [0, -8, 0], rotate: [0, -4, 4, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
    >
      {emoji}
    </motion.div>
    <p className="font-script text-2xl text-rose-500">{title}</p>
    <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">{text}</p>
    <Button
      variant="outline"
      onClick={onAction}
      className="mt-5 h-11 rounded-full border-2 border-pink-200 bg-white/80 px-5 font-semibold text-rose-600 hover:bg-pink-50 hover:text-rose-700"
    >
      <Plus className="h-4 w-4" />
      {action}
    </Button>
  </Card>
);

interface CouponSectionsProps {
  list: CouponList;
  empty: JSX.Element;
  render: (c: Coupon) => JSX.Element;
  /** Coupon che resta tra i "Da usare" anche se gia riscattato: lo strappo deve vedersi dov'era. */
  pinnedActiveId?: string | null;
  /** Coupon tenuto fuori dalla lista per ora (sta entrando con l'effetto di invio). */
  hiddenId?: string | null;
  /** Coupon che, quando compaiono, entrano dall'alto invece di esserci gia. */
  enteringIds: ReadonlySet<string>;
  /** Biglietti che spariscono (ritirati) si dissolvono. Mai dove un biglietto cambia sezione. */
  animateExit?: boolean;
}

const MOVE = { type: "spring", stiffness: 320, damping: 32 } as const;
const ENTER = { type: "spring", stiffness: 260, damping: 20, mass: 0.9 } as const;

/** Prima quelli da usare, poi quelli gia usati. */
const CouponSections = ({
  list,
  empty,
  render,
  pinnedActiveId = null,
  hiddenId = null,
  enteringIds,
  animateExit = false,
}: CouponSectionsProps) => {
  if (list.loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Caricamento coupon">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-36 rounded-[1.5rem] bg-pink-100/70" />
        ))}
        {list.fromCache && (
          <p className="text-center text-sm text-muted-foreground">
            Sei offline: i coupon arrivano appena torna la connessione.
          </p>
        )}
      </div>
    );
  }

  if (list.error) {
    return (
      <Card className="rounded-[2rem] border-2 border-rose-200 p-6 text-center text-muted-foreground" role="alert">
        {loadErrorMessage(list.error)}
      </Card>
    );
  }

  const items = list.items.filter((c) => c.id !== hiddenId);
  // Il primo coupon in assoluto sta per entrare: niente stato vuoto per un istante.
  if (items.length === 0) return items.length < list.items.length ? <div className="min-h-36" /> : empty;

  const isActive = (c: Coupon) => c.status === "active" || c.id === pinnedActiveId;
  const active = items.filter(isActive);
  const used = items.filter((c) => !isActive(c));

  // layoutId: lo stesso biglietto che passa da una sezione all'altra scivola nella nuova posizione.
  // I biglietti nuovi entrano dall'alto con una molla; gli altri spostano il layout per fargli posto.
  const item = (c: Coupon) => (
    <motion.div
      key={c.id}
      id={`coupon-${c.id}`}
      layoutId={`coupon-${c.id}`}
      layout="position"
      className="scroll-mt-24 scroll-mb-32"
      initial={enteringIds.has(c.id) ? { opacity: 0, y: -64, scale: 0.86 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={animateExit ? { opacity: 0, scale: 0.9, transition: { duration: 0.22 } } : undefined}
      transition={{ ...ENTER, layout: MOVE }}
    >
      {render(c)}
    </motion.div>
  );

  return (
    <LayoutGroup>
      <div className="space-y-8">
        {active.length > 0 && (
          <motion.section layout="position" transition={MOVE} className="space-y-4 sm:space-y-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-rose-500">Da usare · {active.length}</h2>
            <AnimatePresence initial={false}>{active.map(item)}</AnimatePresence>
          </motion.section>
        )}
        {used.length > 0 && (
          <motion.section layout="position" transition={MOVE} className="space-y-4 sm:space-y-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">Già usati · {used.length}</h2>
            <AnimatePresence initial={false}>{used.map(item)}</AnimatePresence>
          </motion.section>
        )}
      </div>
    </LayoutGroup>
  );
};

interface RedeemDialogProps {
  coupon: Coupon | null;
  fromName: string;
  onClose: () => void;
  onConfirm: (coupon: Coupon, note: string) => void;
}

/** La nota si scrive qui o mai piu: le regole la accettano solo nello stesso update del riscatto. */
const RedeemDialog = ({ coupon, fromName, onClose, onConfirm }: RedeemDialogProps) => {
  const [note, setNote] = useState("");
  // Il primo click basta: il bottone si spegne subito, anche mentre il dialog si chiude.
  const [submitted, setSubmitted] = useState(false);
  // Durante l'animazione di chiusura il coupon e gia null: si continua a mostrare l'ultimo.
  const shown = useSticky(coupon);
  const shownFrom = useSticky(fromName || null) ?? "";

  useEffect(() => {
    if (coupon) {
      setNote("");
      setSubmitted(false);
    }
  }, [coupon]);

  const confirm = () => {
    if (!coupon || submitted) return;
    setSubmitted(true);
    onConfirm(coupon, note);
  };

  return (
    <AlertDialog open={!!coupon} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-[2rem]">
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words font-cute text-2xl [overflow-wrap:anywhere]">
            {shown?.emoji} Riscatti “{shown?.title}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {shownFrom} vedrà che l'hai usato. Lo strappo è per sempre!
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="redeem-note">Un messaggio per {shownFrom} (facoltativo)</Label>
          <Textarea
            id="redeem-note"
            value={note}
            maxLength={LIMITS.redeemNote}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Es. Stasera alle 21, porta le candele"
            rows={3}
            enterKeyHint="done"
            className="text-base md:text-base"
          />
          <p className="text-xs text-muted-foreground">Puoi scriverlo solo adesso, poi non si cambia.</p>
        </div>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-11 rounded-full">Non ancora</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirm}
            disabled={submitted}
            className="h-11 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-white"
          >
            Strappa e riscatta
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default CouponsGame;
