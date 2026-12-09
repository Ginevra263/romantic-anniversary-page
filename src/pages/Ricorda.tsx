import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Bookmark, CheckCheck, Plus } from "lucide-react";
import { toast } from "sonner";
import AppBar from "@/components/AppBar";
import FloatingHearts from "@/components/FloatingHearts";
import { HeartIcon, SparkleIcon } from "@/components/CuteIcons";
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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { PROFILES } from "@/features/auth/people";
import { useSticky } from "@/features/coupons/fx/hooks";
import {
  createRicordaCard,
  deleteRicordaCard,
  markRicordaSeen,
  updateRicordaCard,
  useRicordaCards,
} from "@/features/ricorda/api";
import { CreateRicordaDialog } from "@/features/ricorda/CreateRicordaDialog";
import { loadRicordaErrorMessage, ricordaErrorMessage, type RicordaAction } from "@/features/ricorda/errors";
import { themeOf, type RememberCard, type RememberCardDraft } from "@/features/ricorda/model";
import { RicordaCard } from "@/features/ricorda/RicordaCard";
import { cn } from "@/lib/utils";

const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

const startWrite = (action: RicordaAction, write: () => Promise<unknown>): Promise<unknown> | null => {
  try {
    const pending = write();
    pending.catch((err) => toast.error(ricordaErrorMessage(action, err)));
    return pending;
  } catch (err) {
    toast.error(ricordaErrorMessage(action, err));
    return null;
  }
};

const Ricorda = () => {
  const { person } = useAuth();
  const isAuthor = person === "ginevra";
  const isRecipient = person === "andrea";

  const list = useRicordaCards(!!person);

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<RememberCard | null>(null);
  const [deletingCard, setDeletingCard] = useState<RememberCard | null>(null);
  const deletingShown = useSticky(deletingCard);

  const [openedCard, setOpenedCard] = useState<RememberCard | null>(null);
  const openedShown = useSticky(openedCard);

  const [highlightId, setHighlightId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingCard(null);
    setComposerOpen(true);
  };

  const openEdit = (card: RememberCard) => {
    setEditingCard(card);
    setComposerOpen(true);
  };

  const markSeen = (card: RememberCard) => {
    if (!isRecipient || card.seenAt) return;
    startWrite("seen", () => markRicordaSeen(card.id));
  };

  const openCardDetail = (card: RememberCard) => {
    setOpenedCard(card);
    markSeen(card);
  };

  const handleComposerSubmit = (draft: RememberCardDraft) => {
    if (!isAuthor) return false;

    if (editingCard) {
      const pending = startWrite("update", () => updateRicordaCard(editingCard.id, draft));
      if (!pending) return false;
      toast.success(
        isOffline()
          ? "Modifica salvata: Andrea la vedrà appena torni online."
          : "Card aggiornata!",
      );
      setHighlightId(editingCard.id);
      window.setTimeout(() => setHighlightId((cur) => (cur === editingCard.id ? null : cur)), 2200);
      return true;
    }

    const created: { id?: string } = {};
    const pending = startWrite("create", () => {
      const res = createRicordaCard(draft);
      created.id = res.id;
      return res.pending;
    });
    if (!pending || !created.id) return false;

    const newId = created.id;
    toast.success(
      isOffline()
        ? "Card pronta: arriverà nella sezione Ricorda di Andrea appena torni online."
        : "Card creata! Ora Andrea la può vedere in Ricorda 💕",
    );
    setHighlightId(newId);
    window.setTimeout(() => setHighlightId((cur) => (cur === newId ? null : cur)), 2400);
    return true;
  };

  const handleDelete = (card: RememberCard) => {
    if (!startWrite("delete", () => deleteRicordaCard(card.id))) return;
    toast.success(isOffline() ? "Card eliminata offline." : "Card eliminata.");
  };

  const unseenCards = isRecipient ? list.items.filter((c) => !c.seenAt) : [];

  const markAllSeen = () => {
    if (!isRecipient || unseenCards.length === 0) return;
    unseenCards.forEach((c) => {
      startWrite("seen", () => markRicordaSeen(c.id));
    });
    toast.success("Tutte le card segnate come lette 💕");
  };

  return (
    <div className={cn("min-h-screen overflow-x-clip", isAuthor ? "pb-32 sm:pb-20" : "pb-20")}>
      <AppBar />
      <FloatingHearts />

      <main className="relative mx-auto max-w-5xl px-4 pt-24">
        {/* Header */}
        <header className="mb-8 text-center animate-fade-in sm:mb-10">
          <div className="mb-3 flex items-center justify-center gap-3">
            <Bookmark className="h-10 w-10 text-rose-500 animate-wiggle sm:h-12 sm:w-12" aria-hidden="true" />
            <h1 className="bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 bg-clip-text text-4xl font-bold text-transparent sm:text-5xl">
              {isAuthor ? "Card Ricorda per Andrea" : "Ricorda"}
            </h1>
            <SparkleIcon className="h-10 w-10 animate-heartbeat sm:h-12 sm:w-12" />
          </div>
          <p className="mx-auto flex max-w-xl items-center justify-center gap-2 text-sm text-muted-foreground sm:text-base">
            {isAuthor
              ? "Crea delle card speciali dal tuo profilo: appena salvate, Andrea potrà leggerle nella sua sezione Ricorda."
              : "Piccoli pensieri, ricordi e cose importanti che Ginevra ha salvato per te."}
            <HeartIcon className="h-5 w-5 shrink-0" />
          </p>
        </header>

        {/* Barra azioni / riepilogo */}
        {isAuthor && (
          <div className="mb-8 hidden justify-center sm:flex">
            <Button
              size="lg"
              onClick={openCreate}
              className="gap-2 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-white shadow-md transition-all hover:scale-105 hover:shadow-xl"
            >
              <Plus className="h-5 w-5" />
              Crea una card per Andrea
            </Button>
          </div>
        )}

        {isRecipient && !list.loading && !list.error && unseenCards.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-pink-200 bg-white/80 px-4 py-3 shadow-sm backdrop-blur">
            <p className="font-cute text-sm text-rose-600 sm:text-base">
              Hai {unseenCards.length === 1 ? "1 card nuova" : `${unseenCards.length} card nuove`} da leggere ✨
            </p>
            {unseenCards.length > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={markAllSeen}
                className="h-9 gap-1.5 rounded-full border-pink-200 text-rose-600 hover:bg-pink-50"
              >
                <CheckCheck className="h-4 w-4" />
                Segna tutte lette
              </Button>
            )}
          </div>
        )}

        {/* Contenuto lista */}
        {list.loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2" aria-busy="true" aria-label="Caricamento card">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 rounded-[1.75rem] bg-pink-100/70" />
            ))}
            {list.fromCache && (
              <p className="col-span-full text-center text-sm text-muted-foreground">
                Sei offline: le card arrivano appena torna la connessione.
              </p>
            )}
          </div>
        ) : list.error ? (
          <Card className="rounded-[2rem] border-2 border-rose-200 p-6 text-center text-muted-foreground" role="alert">
            {loadRicordaErrorMessage(list.error)}
          </Card>
        ) : list.items.length === 0 ? (
          <Card className="rounded-[2rem] border-2 border-dashed border-pink-200 bg-gradient-to-br from-pink-500/5 to-rose-500/5 px-6 py-12 text-center">
            <motion.div
              aria-hidden="true"
              className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-white/80 text-4xl shadow-md shadow-pink-200/60"
              animate={{ y: [0, -8, 0], rotate: [0, -4, 4, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            >
              💭
            </motion.div>
            <p className="font-script text-3xl text-rose-500">
              {isAuthor ? "Nessuna card ancora" : "Tutto tranquillo qui"}
            </p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              {isAuthor
                ? "Crea la prima card Ricorda per Andrea: un pensiero dolce, una cosa da ricordare o un vostro momento."
                : "Quando Ginevra creerà delle card per te, le troverai tutte qui."}
            </p>
            {isAuthor && (
              <Button
                variant="outline"
                onClick={openCreate}
                className="mt-6 h-11 gap-2 rounded-full border-2 border-pink-200 bg-white/80 px-5 font-semibold text-rose-600 hover:bg-pink-50 hover:text-rose-700"
              >
                <Plus className="h-4 w-4" />
                Crea la prima card
              </Button>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {list.items.map((card) => (
                <motion.div
                  key={card.id}
                  layout="position"
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
                  transition={{ type: "spring", stiffness: 280, damping: 24 }}
                >
                  <RicordaCard
                    card={card}
                    view={isAuthor ? "ginevra" : "andrea"}
                    highlight={highlightId === card.id}
                    onOpen={isRecipient ? () => openCardDetail(card) : undefined}
                    onMarkSeen={isRecipient ? () => markSeen(card) : undefined}
                    onEdit={isAuthor ? () => openEdit(card) : undefined}
                    onDelete={isAuthor ? () => setDeletingCard(card) : undefined}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Mobile CTA fisso per Ginevra */}
        {isAuthor && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background via-background/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 sm:hidden">
            <Button
              size="lg"
              onClick={openCreate}
              className="pointer-events-auto h-14 w-full gap-2 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-base font-semibold text-white shadow-lg shadow-rose-300/50 active:scale-[0.98]"
            >
              <Plus className="h-5 w-5" />
              <span className="truncate">Crea una card per Andrea</span>
            </Button>
          </div>
        )}
      </main>

      {/* Dialog di creazione / modifica per Ginevra */}
      {isAuthor && (
        <CreateRicordaDialog
          open={composerOpen}
          onOpenChange={(o) => {
            setComposerOpen(o);
            if (!o) setEditingCard(null);
          }}
          editingCard={editingCard}
          onSubmit={handleComposerSubmit}
        />
      )}

      {/* Conferma eliminazione per Ginevra */}
      {isAuthor && (
        <AlertDialog open={!!deletingCard} onOpenChange={(o) => !o && setDeletingCard(null)}>
          <AlertDialogContent className="w-[calc(100%-2rem)] rounded-[2rem]">
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminare questa card?</AlertDialogTitle>
              <AlertDialogDescription className="break-words">
                “{deletingShown?.title}” sparirà anche dalla sezione Ricorda di Andrea.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel className="h-11 rounded-full">Tienila</AlertDialogCancel>
              <AlertDialogAction
                className="h-11 rounded-full bg-rose-500 hover:bg-rose-600"
                onClick={() => deletingCard && handleDelete(deletingCard)}
              >
                Elimina
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Modale lettura card per Andrea */}
      <Dialog open={!!openedCard} onOpenChange={(o) => !o && setOpenedCard(null)}>
        <DialogContent
          className={cn(
            "w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-[2rem] border-2 border-white/70 bg-gradient-to-br p-6 shadow-2xl sm:p-8 sm:rounded-[2rem]",
            openedShown ? themeOf(openedShown.theme).gradient : "from-pink-100 via-rose-50 to-pink-200",
          )}
        >
          {openedShown && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 pr-6">
                <span
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/85 text-3xl shadow-sm"
                  aria-hidden="true"
                >
                  {openedShown.emoji}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/60">
                    Da {PROFILES[openedShown.from].name} {PROFILES[openedShown.from].emoji}
                    {openedShown.createdAt
                      ? ` · ${format(openedShown.createdAt.toDate(), "d MMM yyyy", { locale: it })}`
                      : ""}
                  </p>
                  <DialogTitle className="mt-1 break-words font-cute text-2xl font-bold leading-snug text-foreground [overflow-wrap:anywhere]">
                    {openedShown.title}
                  </DialogTitle>
                </div>
              </div>

              <DialogDescription
                className={cn(
                  "whitespace-pre-line break-words text-base leading-relaxed text-foreground/85 [overflow-wrap:anywhere]",
                  !openedShown.description && "sr-only",
                )}
              >
                {openedShown.description || openedShown.title}
              </DialogDescription>

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  onClick={() => setOpenedCard(null)}
                  className="h-11 rounded-full border-none bg-white/85 px-6 font-semibold text-rose-600 shadow-sm hover:bg-white"
                >
                  Chiudi 💕
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Ricorda;
