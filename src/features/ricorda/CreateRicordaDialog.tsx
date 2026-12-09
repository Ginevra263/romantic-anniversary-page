import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Heart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { RicordaCard } from "./RicordaCard";
import {
  RICORDA_EMOJIS,
  RICORDA_LIMITS,
  RICORDA_PROMPTS,
  THEMES,
  THEME_IDS,
  isRicordaTitleValid,
  type RememberCard,
  type RememberCardDraft,
} from "./model";

const EMPTY_DRAFT: RememberCardDraft = {
  title: "",
  description: "",
  emoji: RICORDA_EMOJIS[0],
  theme: "rose",
};

const KEYBOARD_SETTLE_MS = 350;
const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2";

interface CreateRicordaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCard?: RememberCard | null;
  onSubmit: (draft: RememberCardDraft) => boolean;
}

const draftFromCard = (card: RememberCard | null | undefined): RememberCardDraft =>
  card
    ? {
        title: card.title,
        description: card.description,
        emoji: card.emoji,
        theme: card.theme,
      }
    : EMPTY_DRAFT;

export const CreateRicordaDialog = ({
  open,
  onOpenChange,
  editingCard,
  onSubmit,
}: CreateRicordaDialogProps) => {
  const isMobile = useIsMobile();
  const [draft, setDraft] = useState<RememberCardDraft>(() => draftFromCard(editingCard));
  const submitted = useRef(false);

  const [wasOpen, setWasOpen] = useState(open);
  const [lastEditId, setLastEditId] = useState<string | null>(editingCard?.id ?? null);
  const currentEditId = editingCard?.id ?? null;

  if (open !== wasOpen || (open && currentEditId !== lastEditId)) {
    setWasOpen(open);
    setLastEditId(currentEditId);
    if (open) {
      setDraft(draftFromCard(editingCard));
    }
  }

  useEffect(() => {
    if (open) submitted.current = false;
  }, [open, editingCard]);

  const keepFocusAfterSend = (e: Event) => {
    if (submitted.current) e.preventDefault();
  };

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent
          onCloseAutoFocus={keepFocusAfterSend}
          className="h-[94dvh] max-h-[94dvh] rounded-t-[2rem] border-2 border-b-0 border-pink-100 outline-none"
        >
          <RicordaComposer
            draft={draft}
            setDraft={setDraft}
            isEditing={!!editingCard}
            submitted={submitted}
            onOpenChange={onOpenChange}
            onSubmit={onSubmit}
            Title={DrawerTitle}
            Description={DrawerDescription}
            closeButton
          />
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onCloseAutoFocus={keepFocusAfterSend}
        className="flex h-[min(48rem,90dvh)] flex-col gap-0 overflow-hidden rounded-[2rem] border-2 border-pink-100 p-0 sm:max-w-lg sm:rounded-[2rem]"
      >
        <RicordaComposer
          draft={draft}
          setDraft={setDraft}
          isEditing={!!editingCard}
          submitted={submitted}
          onOpenChange={onOpenChange}
          onSubmit={onSubmit}
          Title={DialogTitle}
          Description={DialogDescription}
        />
      </DialogContent>
    </Dialog>
  );
};

interface RicordaComposerProps {
  draft: RememberCardDraft;
  setDraft: React.Dispatch<React.SetStateAction<RememberCardDraft>>;
  isEditing: boolean;
  submitted: React.MutableRefObject<boolean>;
  onOpenChange: (open: boolean) => void;
  onSubmit: (draft: RememberCardDraft) => boolean;
  Title: ComponentType<{ className?: string; children?: ReactNode }>;
  Description: ComponentType<{ className?: string; children?: ReactNode }>;
  closeButton?: boolean;
}

const isTextField = (el: EventTarget | null) =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

const RicordaComposer = ({
  draft,
  setDraft,
  isEditing,
  submitted,
  onOpenChange,
  onSubmit,
  Title,
  Description,
  closeButton,
}: RicordaComposerProps) => {
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const [typing, setTyping] = useState(false);
  const compact = !!closeButton && typing;

  const set = (patch: Partial<RememberCardDraft>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  const valid = isRicordaTitleValid(draft.title);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid || submitted.current) return;
    submitted.current = true;
    if (onSubmit(draft)) onOpenChange(false);
    else submitted.current = false;
  };

  const titleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      descriptionRef.current?.focus();
    }
  };

  const keepInView = (e: FocusEvent<HTMLElement>) => {
    const el = e.currentTarget;
    window.setTimeout(() => {
      if (document.activeElement === el) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }, KEYBOARD_SETTLE_MS);
  };

  const preview: RememberCard = {
    id: "preview",
    from: "ginevra",
    to: "andrea",
    title: draft.title.trim() || "Titolo della card",
    description: draft.description,
    emoji: draft.emoji,
    theme: draft.theme,
    createdAt: null,
    seenAt: null,
  };

  return (
    <form
      onSubmit={handleSubmit}
      onFocus={(e) => isTextField(e.target) && setTyping(true)}
      onBlur={(e) => !isTextField(e.relatedTarget) && setTyping(false)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <header className={cn("shrink-0 px-4 pt-3 sm:px-6 sm:pt-6", compact ? "pb-2" : "pb-3")}>
        <div className="flex min-h-11 items-center gap-2">
          <div className={cn("min-w-0 flex-1", !closeButton && "pr-8")}>
            <Title
              className={cn(
                "text-left font-cute text-2xl leading-tight text-rose-600",
                compact ? "truncate" : "break-words",
              )}
            >
              {isEditing ? "Modifica card Ricorda" : "Nuova card per Andrea"}
            </Title>
            <Description className={cn("mt-0.5 text-left text-sm text-muted-foreground", compact && "sr-only")}>
              {isEditing
                ? "Aggiorna il titolo, il testo, l'emoji o il colore."
                : "Scrivi qualcosa da ricordare: Andrea la vedrà nella sua sezione Ricorda."}
            </Description>
          </div>
          {closeButton ? (
            <DrawerClose
              className={cn(
                "-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-pink-50",
                FOCUS_RING,
              )}
              aria-label="Chiudi"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </DrawerClose>
          ) : null}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6">
        <div className="flex flex-col gap-5 pb-6 pt-1">
          <section aria-label="Anteprima della card" className="min-w-0">
            <p className="mb-1.5 font-script text-lg text-rose-500" aria-hidden="true">
              Anteprima
            </p>
            <RicordaCard card={preview} view="preview" />
          </section>

          {!isEditing && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Spunti veloci (facoltativi)
              </p>
              <div className="flex flex-wrap gap-2">
                {RICORDA_PROMPTS.map((p) => (
                  <button
                    key={p.title}
                    type="button"
                    onClick={() => set({ title: p.title, emoji: p.emoji, theme: p.theme })}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-pink-100",
                      FOCUS_RING,
                    )}
                  >
                    <span aria-hidden="true">{p.emoji}</span>
                    <span>{p.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="ricorda-title" className="text-sm font-semibold">
              Titolo
            </Label>
            <Input
              id="ricorda-title"
              value={draft.title}
              maxLength={RICORDA_LIMITS.title}
              onChange={(e) => set({ title: e.target.value })}
              onKeyDown={titleKeyDown}
              onFocus={keepInView}
              placeholder="Es. Ricordati che sei il mio posto preferito"
              autoComplete="off"
              autoCapitalize="sentences"
              enterKeyHint="next"
              aria-describedby="ricorda-title-count"
              data-vaul-no-drag=""
              required
              className="h-12 rounded-2xl border-2 border-pink-100 px-4 text-base focus-visible:ring-rose-400 md:text-base"
            />
            <p id="ricorda-title-count" className="text-right text-xs tabular-nums text-muted-foreground">
              {draft.title.trim().length}/{RICORDA_LIMITS.title}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ricorda-description" className="text-sm font-semibold">
              Messaggio <span className="font-normal text-muted-foreground">(facoltativo)</span>
            </Label>
            <Textarea
              id="ricorda-description"
              ref={descriptionRef}
              value={draft.description}
              maxLength={RICORDA_LIMITS.description}
              onChange={(e) => set({ description: e.target.value })}
              onFocus={keepInView}
              placeholder="Scrivi un ricordo, una cosa dolce, o qualcosa da non dimenticare..."
              autoComplete="off"
              autoCapitalize="sentences"
              enterKeyHint="enter"
              aria-describedby="ricorda-description-count"
              data-vaul-no-drag=""
              rows={4}
              className="min-h-28 resize-none rounded-2xl border-2 border-pink-100 px-4 py-3 text-base focus-visible:ring-rose-400 md:text-base"
            />
            <p id="ricorda-description-count" className="text-right text-xs tabular-nums text-muted-foreground">
              {draft.description.trim().length}/{RICORDA_LIMITS.description}
            </p>
          </div>

          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-semibold">Emoji</legend>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
              {RICORDA_EMOJIS.map((em) => {
                const selected = draft.emoji === em;
                return (
                  <button
                    key={em}
                    type="button"
                    onClick={() => set({ emoji: em })}
                    aria-pressed={selected}
                    aria-label={`Emoji ${em}`}
                    className={cn(
                      "grid aspect-square min-h-11 place-items-center rounded-2xl text-2xl transition-transform active:scale-90",
                      FOCUS_RING,
                      selected ? "bg-rose-100 ring-2 ring-rose-400" : "bg-pink-50/50 hover:bg-pink-50",
                    )}
                  >
                    {em}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-semibold">Colore</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEME_IDS.map((id) => {
                const selected = draft.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => set({ theme: id })}
                    aria-pressed={selected}
                    className={cn(
                      "flex min-h-11 min-w-0 items-center gap-2 rounded-full border-2 px-3 text-sm transition-colors",
                      FOCUS_RING,
                      selected
                        ? "border-rose-400 bg-rose-50 font-semibold text-rose-700"
                        : "border-pink-100 hover:border-pink-300",
                    )}
                  >
                    <span className={cn("h-4 w-4 shrink-0 rounded-full", THEMES[id].swatch)} aria-hidden="true" />
                    <span className="min-w-0 truncate">{THEMES[id].label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      </div>

      <footer className="shrink-0 border-t border-pink-100 bg-background/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-6 sm:pb-6">
        {!valid ? (
          <p id="ricorda-submit-hint" className="mb-2 text-center text-xs text-muted-foreground">
            Scrivi almeno un titolo per salvare la card.
          </p>
        ) : null}
        <Button
          type="submit"
          disabled={!valid}
          aria-describedby={!valid ? "ricorda-submit-hint" : undefined}
          className={cn(
            "h-12 w-full gap-2 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-base font-semibold text-white shadow-md transition-shadow hover:shadow-lg",
            FOCUS_RING,
          )}
        >
          <Heart className="h-5 w-5" aria-hidden="true" />
          <span className="min-w-0 truncate">
            {isEditing ? "Salva modifiche" : "Crea card per Andrea"}
          </span>
        </Button>
      </footer>
    </form>
  );
};
