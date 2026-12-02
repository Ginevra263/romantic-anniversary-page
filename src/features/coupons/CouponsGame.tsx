import { useEffect, useRef, useState } from "react";
import { LayoutGroup, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import FloatingHearts from "@/components/FloatingHearts";
import { GiftIcon, HeartIcon } from "@/components/CuteIcons";
import Confetti, { type ConfettiHandle } from "@/components/piu-meno/Confetti";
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
import { LIMITS, TEAR_MS, type Coupon, type CouponDraft } from "./model";

type Tab = "received" | "sent";

const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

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
  const confetti = useRef<ConfettiHandle>(null);

  const [creating, setCreating] = useState(false);
  const [redeeming, setRedeeming] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const [tearing, setTearing] = useState<Coupon | null>(null);
  // Riscatti partiti e non ancora confermati: un doppio click non ne manda un secondo.
  const redeemingIds = useRef(new Set<string>());

  // Coupon arrivati e non ancora visti: si segnano visti una volta, ma il badge "Nuovo" resta per la sessione.
  // Solo se li si sta guardando davvero (tab "Per te" e pagina visibile) e su dati confermati dal server.
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const seenRequested = useRef(new Set<string>());
  useEffect(() => {
    if (tab !== "received" || !pageVisible || received.fromCache) return;
    const unseen = received.items.filter((c) => !c.seenAt && !seenRequested.current.has(c.id));
    if (unseen.length === 0) return;
    unseen.forEach((c) => {
      seenRequested.current.add(c.id);
      markSeen(c.id).catch(() => seenRequested.current.delete(c.id));
    });
    setFresh((prev) => new Set([...prev, ...unseen.map((c) => c.id)]));
  }, [received.items, received.fromCache, tab, pageVisible]);

  // Fine dello strappo: festa, poi il biglietto puo scivolare tra i "Gia usati".
  useEffect(() => {
    if (!tearing) return;
    const t = window.setTimeout(
      () => {
        confetti.current?.fire();
        const fromName = PROFILES[tearing.from].name;
        toast.success(
          isOffline()
            ? `Coupon strappato! ${fromName} lo sapra appena torni online.`
            : `Coupon riscattato! Ora tocca a ${fromName}.`,
        );
        setTearing(null);
      },
      reduceMotion ? 0 : TEAR_MS,
    );
    return () => window.clearTimeout(t);
  }, [tearing, reduceMotion]);

  const handleCreate = (draft: CouponDraft) => {
    if (!me || !partner) return false;
    if (!startWrite("create", () => createCoupon(me, draft))) return false;
    toast.success(
      isOffline()
        ? `Coupon pronto: arriva a ${partner.name} appena torni online.`
        : `Coupon regalato a ${partner.name}!`,
    );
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
      },
    );
  };

  const handleDelete = (coupon: Coupon) => {
    if (!startWrite("delete", () => deleteCoupon(coupon.id))) return;
    toast.success(isOffline() ? "Coupon ritirato: sparira anche dall'altra parte appena torni online." : "Coupon ritirato.");
  };

  const activeReceived = received.items.filter((c) => c.status === "active").length;

  return (
    <div className="min-h-screen pb-20">
      <FloatingHearts />
      <div className="relative mx-auto max-w-3xl px-4 pt-24">
        <Button variant="ghost" onClick={onBack} className="mb-4 gap-2 rounded-full">
          <ArrowLeft className="h-4 w-4" />
          Torna ai Giochi
        </Button>

        <header className="mb-8 text-center animate-fade-in">
          <h1 className="mb-3 flex items-center justify-center gap-3 bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 bg-clip-text text-4xl font-bold text-transparent">
            <GiftIcon className="h-12 w-12 shrink-0" />
            Coupon d'amore
          </h1>
          <p className="flex items-center justify-center gap-2 text-muted-foreground">
            Regala promesse, riscattale quando vuoi.
            <HeartIcon className="h-5 w-5" />
          </p>
        </header>

        {!me || !partner ? (
          <Card className="rounded-[2rem] border-2 border-pink-100 p-8 text-center text-muted-foreground">
            Accedi per vedere i tuoi coupon.
          </Card>
        ) : (
          <>
            <div className="mb-6 flex justify-center">
              <Button
                size="lg"
                onClick={() => setCreating(true)}
                className="gap-2 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-white transition-all hover:scale-105 hover:shadow-xl"
              >
                <Plus className="h-5 w-5" />
                Regala un coupon a {partner.name}
              </Button>
            </div>

            <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
              <TabsList className="mb-6 grid h-auto w-full grid-cols-2 rounded-full bg-pink-100/70 p-1">
                <TabsTrigger value="received" className="gap-2 rounded-full py-2 data-[state=active]:text-rose-600">
                  Per te
                  {activeReceived > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 text-xs font-bold text-white">{activeReceived}</span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="sent" className="rounded-full py-2 data-[state=active]:text-rose-600">
                  Regalati da te
                </TabsTrigger>
              </TabsList>

              <TabsContent value="received">
                <CouponSections
                  list={received}
                  empty={`Ancora nessun coupon da ${partner.name}. Magari regalane uno tu per primo?`}
                  pinnedActiveId={tearing?.id ?? null}
                  render={(c) => (
                    <CouponTicket
                      coupon={c}
                      view="received"
                      fresh={fresh.has(c.id) && c.status === "active"}
                      tearing={tearing?.id === c.id}
                      onRedeem={() => setRedeeming(c)}
                    />
                  )}
                />
              </TabsContent>

              <TabsContent value="sent">
                <CouponSections
                  list={sent}
                  empty={`Non hai ancora regalato coupon a ${partner.name}.`}
                  render={(c) => <CouponTicket coupon={c} view="sent" onDelete={() => setDeleting(c)} />}
                />
              </TabsContent>
            </Tabs>

            <CreateCouponDialog
              open={creating}
              onOpenChange={setCreating}
              partnerName={partner.name}
              onCreate={handleCreate}
            />

            <RedeemDialog
              coupon={redeeming}
              fromName={redeeming ? PROFILES[redeeming.from].name : ""}
              onClose={() => setRedeeming(null)}
              onConfirm={handleRedeem}
            />

            <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
              <AlertDialogContent className="rounded-[2rem]">
                <AlertDialogHeader>
                  <AlertDialogTitle>Ritirare questo coupon?</AlertDialogTitle>
                  <AlertDialogDescription>
                    “{deleting?.title}” sparira anche per {partner.name}. Si puo fare solo finche non e stato riscattato.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-full">Tienilo</AlertDialogCancel>
                  <AlertDialogAction
                    className="rounded-full bg-rose-500 hover:bg-rose-600"
                    onClick={() => deleting && handleDelete(deleting)}
                  >
                    Ritira
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </div>
      <Confetti ref={confetti} />
    </div>
  );
};

interface CouponSectionsProps {
  list: CouponList;
  empty: string;
  render: (c: Coupon) => JSX.Element;
  /** Coupon che resta tra i "Da usare" anche se gia riscattato: lo strappo deve vedersi dov'era. */
  pinnedActiveId?: string | null;
}

const MOVE = { type: "spring", stiffness: 320, damping: 32 } as const;

/** Prima quelli da usare, poi quelli gia usati. */
const CouponSections = ({ list, empty, render, pinnedActiveId = null }: CouponSectionsProps) => {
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

  if (list.items.length === 0) {
    return (
      <Card className="rounded-[2rem] border-2 border-dashed border-pink-200 bg-gradient-to-br from-pink-500/5 to-rose-500/5 p-8 text-center">
        <GiftIcon className="mx-auto mb-3 h-12 w-12 animate-wiggle" />
        <p className="text-muted-foreground">{empty}</p>
      </Card>
    );
  }

  const isActive = (c: Coupon) => c.status === "active" || c.id === pinnedActiveId;
  const active = list.items.filter(isActive);
  const used = list.items.filter((c) => !isActive(c));

  // layoutId: lo stesso biglietto che passa da una sezione all'altra scivola nella nuova posizione.
  const item = (c: Coupon) => (
    <motion.div key={c.id} layoutId={`coupon-${c.id}`} layout="position" transition={MOVE}>
      {render(c)}
    </motion.div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="space-y-8">
          {active.length > 0 && (
            <motion.section layout="position" transition={MOVE} className="space-y-5">
              <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-rose-500">Da usare · {active.length}</h2>
              {active.map(item)}
            </motion.section>
          )}
          {used.length > 0 && (
            <motion.section layout="position" transition={MOVE} className="space-y-5">
              <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">Gia usati · {used.length}</h2>
              {used.map(item)}
            </motion.section>
          )}
        </div>
      </LayoutGroup>
    </MotionConfig>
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
      <AlertDialogContent className="rounded-[2rem]">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-cute text-2xl">
            {coupon?.emoji} Riscatti “{coupon?.title}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {fromName} vedra che l'hai usato. Lo strappo e per sempre!
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="redeem-note">Un messaggio per {fromName} (facoltativo)</Label>
          <Textarea
            id="redeem-note"
            value={note}
            maxLength={LIMITS.redeemNote}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Es. Stasera alle 21, porta le candele"
            rows={3}
          />
          <p className="text-xs text-muted-foreground">Puoi scriverlo solo adesso, poi non si cambia.</p>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Non ancora</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirm}
            disabled={submitted}
            className="rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-white"
          >
            Strappa e riscatta
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default CouponsGame;
