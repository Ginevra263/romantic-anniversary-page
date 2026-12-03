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
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ChevronLeft, Gift, PenLine, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { otherPerson, type Person } from "@/features/auth/people";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { CouponTicket } from "./CouponTicket";
import { EMOJIS, LIMITS, PRESETS, THEME_IDS, THEMES, isTitleValid, themeOf, type Coupon, type CouponDraft } from "./model";

const EMPTY: CouponDraft = { title: "", description: "", emoji: EMOJIS[0], theme: "rose", custom: true };

type Step = "pick" | "edit";
const STEPS: { id: Step; label: string }[] = [
  { id: "pick", label: "Scegli" },
  { id: "edit", label: "Personalizza" },
];

/** Tempo che la tastiera del telefono impiega ad aprirsi e a ridimensionare il sheet. */
const KEYBOARD_SETTLE_MS = 350;

const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2";

interface CreateCouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partnerName: string;
  /** Persona che riceve il coupon (serve all'anteprima). */
  partner: Person;
  /** Vero se il coupon e partito (almeno in locale): il sheet si chiude. */
  onCreate: (draft: CouponDraft) => boolean;
}

/**
 * Bozza e passo vivono qui, non nel Composer: passando da dialog a sheet (rotazione a 768px)
 * il Composer si rimonta ma il coupon iniziato resta. Si riparte da zero solo a ogni apertura.
 */
const useComposerState = (open: boolean) => {
  const [step, setStep] = useState<Step>("pick");
  const [draft, setDraft] = useState<CouponDraft>(EMPTY);
  const [presetIndex, setPresetIndex] = useState<number | null>(null);
  const [picked, setPicked] = useState(false);
  // Dopo il primo cambio di passo il focus va sul titolo del passo nuovo (la card toccata sparisce).
  const [navigated, setNavigated] = useState(false);
  // Evita un secondo regalo se il bottone viene premuto due volte mentre il sheet si chiude.
  const submitted = useRef(false);

  // Reset durante il render (non in un effect): il primo frame dopo l'apertura e gia pulito.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setStep("pick");
      setDraft(EMPTY);
      setPresetIndex(null);
      setPicked(false);
      setNavigated(false);
    }
  }
  useEffect(() => {
    if (open) submitted.current = false;
  }, [open]);

  return { step, setStep, draft, setDraft, presetIndex, setPresetIndex, picked, setPicked, navigated, setNavigated, submitted };
};

type ComposerState = ReturnType<typeof useComposerState>;

/** Telefono: bottom sheet a tutta altezza. Da 768px in su: dialog centrato con gli stessi passi. */
export const CreateCouponDialog = (props: CreateCouponDialogProps) => {
  const isMobile = useIsMobile();
  const { open, onOpenChange } = props;
  const state = useComposerState(open);
  // Dopo l'invio parte l'effetto a schermo intero: il focus non deve tornare al bottone dietro.
  // Chiuso senza regalare, invece, torna dov'era.
  const keepFocusAfterSend = (e: Event) => {
    if (state.submitted.current) e.preventDefault();
  };

  if (isMobile) {
    return (
      // repositionInputs resta attivo (default): con la tastiera aperta vaul accorcia il sheet,
      // cosi il bottone "Regala" in fondo resta visibile sopra la tastiera.
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent
          onCloseAutoFocus={keepFocusAfterSend}
          className="h-[96dvh] max-h-[96dvh] rounded-t-[2rem] border-2 border-b-0 border-pink-100 outline-none"
        >
          <Composer {...props} state={state} Title={DrawerTitle} Description={DrawerDescription} closeButton />
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onCloseAutoFocus={keepFocusAfterSend}
        className="flex h-[min(46rem,90dvh)] flex-col gap-0 overflow-hidden rounded-[2rem] border-2 border-pink-100 p-0 sm:max-w-lg sm:rounded-[2rem]"
      >
        <Composer {...props} state={state} Title={DialogTitle} Description={DialogDescription} />
      </DialogContent>
    </Dialog>
  );
};

interface ComposerProps extends CreateCouponDialogProps {
  state: ComposerState;
  Title: ComponentType<{ className?: string; children?: ReactNode }>;
  Description: ComponentType<{ className?: string; children?: ReactNode }>;
  /** Il Dialog ha gia la sua X: il sheet no. Vale anche come "siamo sul telefono". */
  closeButton?: boolean;
}

const isTextField = (el: EventTarget | null) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

const Composer = ({ state, onOpenChange, partnerName, partner, onCreate, Title, Description, closeButton }: ComposerProps) => {
  const { step, setStep, draft, setDraft, presetIndex, setPresetIndex, picked, setPicked, navigated, setNavigated, submitted } =
    state;
  const scrollRef = useRef<HTMLDivElement>(null);
  // Telefono con la tastiera aperta: header compatto, cosi il campo resta in vista.
  const [typing, setTyping] = useState(false);
  const compact = !!closeButton && typing;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const goTo = (next: Step) => {
    setNavigated(true);
    setStep(next);
  };

  const set = (patch: Partial<CouponDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const pickPreset = (i: number) => {
    setPresetIndex(i);
    setDraft({ ...PRESETS[i], custom: false });
    setPicked(true);
    goTo("edit");
  };

  /** "Crea il tuo" riprende il coupon personalizzato gia iniziato, altrimenti parte da zero. */
  const pickCustom = () => {
    if (presetIndex !== null || !picked) setDraft(EMPTY);
    setPresetIndex(null);
    setPicked(true);
    goTo("edit");
  };

  /** Toccare titolo o descrizione dopo un'idea pronta la rende un coupon personalizzato. */
  const editText = (patch: Pick<Partial<CouponDraft>, "title" | "description">) => {
    setPresetIndex(null);
    set({ ...patch, custom: true });
  };

  const valid = isTitleValid(draft.title);

  /** Non si aspetta il server: la scrittura locale basta, e offline la conferma puo non arrivare per ore. */
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step !== "edit" || !valid || submitted.current) return;
    submitted.current = true;
    if (onCreate(draft)) onOpenChange(false);
    else submitted.current = false;
  };

  const stepIndex = step === "pick" ? 0 : 1;
  const direction = stepIndex === 0 ? -1 : 1;
  const hasCustomDraft = picked && presetIndex === null && draft.title.trim().length > 0;

  return (
    <MotionConfig reducedMotion="user">
      <form
        onSubmit={submit}
        onFocus={(e) => isTextField(e.target) && setTyping(true)}
        onBlur={(e) => !isTextField(e.relatedTarget) && setTyping(false)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <header className={cn("shrink-0 px-4 pt-3 sm:px-6 sm:pt-6", compact ? "pb-1" : "pb-3")}>
          <div className="flex min-h-11 items-center gap-2">
            {step === "edit" ? (
              <button
                type="button"
                onClick={() => goTo("pick")}
                className={cn(
                  "-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-rose-500 transition-colors hover:bg-pink-50",
                  FOCUS_RING,
                )}
                aria-label="Torna alla scelta"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>
            ) : null}
            <div className={cn("min-w-0 flex-1", !closeButton && "pr-8")}>
              <Title
                className={cn(
                  "text-left font-cute text-2xl leading-tight text-rose-600",
                  compact ? "truncate" : "break-words",
                )}
              >
                Un coupon per {partnerName}
              </Title>
              <Description className={cn("mt-0.5 text-left text-sm text-muted-foreground", compact && "sr-only")}>
                {step === "pick" ? "Scegli un'idea pronta o scrivine uno tutto tuo." : "Ritocca testo, emoji e colore."}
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

          <StepIndicator
            compact={compact}
            current={stepIndex}
            canEdit={picked}
            onSelect={(i) => goTo(STEPS[i].id)}
          />
        </header>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6"
        >
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={{
                enter: (dir: number) => ({ x: dir * 48, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (dir: number) => ({ x: dir * -48, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="min-w-0"
            >
              {step === "pick" ? (
                <PickStep
                  focusHeading={navigated}
                  presetIndex={presetIndex}
                  hasCustomDraft={hasCustomDraft}
                  onPreset={pickPreset}
                  onCustom={pickCustom}
                />
              ) : (
                <EditStep
                  focusHeading={navigated}
                  draft={draft}
                  partner={partner}
                  onText={editText}
                  onSet={set}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {step === "edit" ? (
          <footer className="shrink-0 border-t border-pink-100 bg-background/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-6 sm:pb-6">
            {!valid ? (
              <p id="coupon-submit-hint" className="mb-2 text-center text-xs text-muted-foreground">
                Scrivi un titolo per poterlo regalare.
              </p>
            ) : null}
            <Button
              type="submit"
              disabled={!valid}
              aria-describedby={!valid ? "coupon-submit-hint" : undefined}
              className={cn(
                "h-12 w-full gap-2 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-base font-semibold text-white shadow-md transition-shadow hover:shadow-lg",
                FOCUS_RING,
              )}
            >
              <Gift className="h-5 w-5" aria-hidden="true" />
              <span className="min-w-0 truncate">Regala a {partnerName}</span>
            </Button>
          </footer>
        ) : null}
      </form>
    </MotionConfig>
  );
};

/** Due segmenti con una pillola che scorre (spunto: "Segmented Progress Pill Stepper", shadcnspace su 21st). */
const StepIndicator = ({
  compact,
  current,
  canEdit,
  onSelect,
}: {
  compact: boolean;
  current: number;
  canEdit: boolean;
  onSelect: (i: number) => void;
}) => (
  <nav aria-label="Passi" className={compact ? "mt-2" : "mt-3"}>
    <div className="relative h-1.5 w-full rounded-full bg-pink-100">
      <motion.div
        className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-pink-400 to-rose-500"
        initial={false}
        animate={{ x: `${current * 100}%` }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
      />
    </div>
    <ol className="mt-1 grid grid-cols-2">
      {STEPS.map((s, i) => {
        const active = i === current;
        const disabled = i === 1 && !canEdit;
        return (
          <li key={s.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              disabled={disabled || active}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition-colors disabled:cursor-default",
                FOCUS_RING,
                active ? "text-rose-600" : disabled ? "text-muted-foreground/60" : "text-muted-foreground hover:text-rose-500",
              )}
            >
              <span
                className={cn(
                  "grid h-5 w-5 place-items-center rounded-full text-[0.7rem]",
                  active ? "bg-rose-500 text-white" : "bg-pink-100 text-rose-500",
                )}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              {s.label}
            </button>
          </li>
        );
      })}
    </ol>
  </nav>
);

/** Sposta il focus sul titolo del passo appena montato, senza far saltare lo scroll. */
const useFocusOnMount = (enabled: boolean) => {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (enabled) ref.current?.focus({ preventScroll: true });
    // Solo al montaggio: ogni passo e un montaggio nuovo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
};

const PickStep = ({
  focusHeading,
  presetIndex,
  hasCustomDraft,
  onPreset,
  onCustom,
}: {
  focusHeading: boolean;
  presetIndex: number | null;
  hasCustomDraft: boolean;
  onPreset: (i: number) => void;
  onCustom: () => void;
}) => {
  const headingRef = useFocusOnMount(focusHeading);

  return (
    <div className="flex flex-col gap-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-1">
      <h3 ref={headingRef} tabIndex={-1} className="sr-only">
        Passo 1: scegli il coupon
      </h3>

      <button
        type="button"
        onClick={onCustom}
        aria-pressed={hasCustomDraft}
        className={cn(
          "flex min-h-20 w-full items-center gap-4 rounded-[1.75rem] border-2 border-dashed p-4 text-left transition-colors active:scale-[0.99]",
          FOCUS_RING,
          hasCustomDraft ? "border-rose-400 bg-rose-50" : "border-pink-300 bg-pink-50/60 hover:border-rose-400",
        )}
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-white shadow-sm">
          <PenLine className="h-6 w-6" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block font-script text-2xl leading-tight text-rose-600">
            {hasCustomDraft ? "Continua il tuo" : "Crea il tuo"}
          </span>
          <span className="block break-words text-sm text-muted-foreground">Titolo, emoji e colore li scegli tu.</span>
        </span>
      </button>

      <fieldset className="min-w-0">
        <legend className="mb-2 font-cute text-lg text-foreground">Idee pronte</legend>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {PRESETS.map((p, i) => {
            const theme = themeOf(p.theme);
            const selected = presetIndex === i;
            return (
              <li key={p.title} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onPreset(i)}
                  aria-pressed={selected}
                  className={cn(
                    "flex h-full min-h-32 w-full flex-col items-start gap-2 rounded-[1.5rem] bg-gradient-to-br p-3 text-left shadow-sm ring-1 ring-black/5 transition-transform active:scale-[0.97]",
                    theme.gradient,
                    FOCUS_RING,
                    selected && "ring-2 ring-rose-400",
                  )}
                >
                  <span className="text-4xl leading-none" aria-hidden="true">
                    {p.emoji}
                  </span>
                  <span className={cn("min-w-0 break-words font-cute text-base leading-snug", theme.ink)}>{p.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>
    </div>
  );
};

const EditStep = ({
  focusHeading,
  draft,
  partner,
  onText,
  onSet,
}: {
  focusHeading: boolean;
  draft: CouponDraft;
  partner: Person;
  onText: (patch: Pick<Partial<CouponDraft>, "title" | "description">) => void;
  onSet: (patch: Partial<CouponDraft>) => void;
}) => {
  const headingRef = useFocusOnMount(focusHeading);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const preview: Coupon = {
    id: "preview",
    from: otherPerson(partner),
    to: partner,
    title: draft.title.trim() || "Il tuo coupon",
    description: draft.description,
    emoji: draft.emoji,
    theme: draft.theme,
    createdAt: null,
    status: "active",
    redeemedAt: null,
    seenAt: null,
    redeemNote: null,
    custom: draft.custom,
  };

  /** Invio sul titolo porta ai dettagli invece di inviare il form a meta. */
  const titleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      descriptionRef.current?.focus();
    }
  };

  /** Con la tastiera il sheet si accorcia: dopo l'apertura il campo toccato torna in vista. */
  const keepInView = (e: FocusEvent<HTMLElement>) => {
    const el = e.currentTarget;
    window.setTimeout(() => {
      if (document.activeElement === el) el.scrollIntoView({ block: "center", behavior: "smooth" });
    }, KEYBOARD_SETTLE_MS);
  };

  const titleLength = draft.title.trim().length;
  const descriptionLength = draft.description.trim().length;

  return (
    <div className="flex flex-col gap-5 pb-6 pt-1">
      <h3 ref={headingRef} tabIndex={-1} className="sr-only">
        Passo 2: personalizza il coupon
      </h3>

      <section aria-label="Anteprima del coupon" className="min-w-0">
        <p className="mb-1.5 font-script text-lg text-rose-500" aria-hidden="true">
          Anteprima
        </p>
        <div className="min-w-0">
          <CouponTicket coupon={preview} view="preview" />
        </div>
      </section>

      <div className="space-y-1.5">
        <Label htmlFor="coupon-title" className="text-sm font-semibold">
          Titolo
        </Label>
        <Input
          id="coupon-title"
          value={draft.title}
          maxLength={LIMITS.title}
          onChange={(e) => onText({ title: e.target.value })}
          onKeyDown={titleKeyDown}
          onFocus={keepInView}
          placeholder="Es. Un giorno di coccole illimitate"
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="next"
          aria-describedby="coupon-title-count"
          data-vaul-no-drag=""
          required
          className="h-12 rounded-2xl border-2 border-pink-100 px-4 text-base focus-visible:ring-rose-400 md:text-base"
        />
        <p id="coupon-title-count" className="text-right text-xs tabular-nums text-muted-foreground">
          {titleLength}/{LIMITS.title}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="coupon-description" className="text-sm font-semibold">
          Dettagli <span className="font-normal text-muted-foreground">(facoltativo)</span>
        </Label>
        <Textarea
          id="coupon-description"
          ref={descriptionRef}
          value={draft.description}
          maxLength={LIMITS.description}
          onChange={(e) => onText({ description: e.target.value })}
          onFocus={keepInView}
          placeholder="Regole, scadenze, clausole d'amore..."
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="enter"
          aria-describedby="coupon-description-count"
          data-vaul-no-drag=""
          rows={3}
          className="min-h-24 resize-none rounded-2xl border-2 border-pink-100 px-4 py-3 text-base focus-visible:ring-rose-400 md:text-base"
        />
        <p id="coupon-description-count" className="text-right text-xs tabular-nums text-muted-foreground">
          {descriptionLength}/{LIMITS.description}
        </p>
      </div>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-semibold">Emoji</legend>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
          {EMOJIS.map((em) => {
            const selected = draft.emoji === em;
            return (
              <button
                key={em}
                type="button"
                onClick={() => onSet({ emoji: em })}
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
                onClick={() => onSet({ theme: id })}
                aria-pressed={selected}
                className={cn(
                  "flex min-h-11 min-w-0 items-center gap-2 rounded-full border-2 px-3 text-sm transition-colors",
                  FOCUS_RING,
                  selected ? "border-rose-400 bg-rose-50 font-semibold text-rose-700" : "border-pink-100 hover:border-pink-300",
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
  );
};
