import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { EMOJIS, LIMITS, PRESETS, THEME_IDS, THEMES, isTitleValid, type CouponDraft } from "./model";

const EMPTY: CouponDraft = { title: "", description: "", emoji: EMOJIS[0], theme: "rose", custom: true };

interface CreateCouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partnerName: string;
  /** Vero se il coupon e partito (almeno in locale): il dialog si chiude. */
  onCreate: (draft: CouponDraft) => boolean;
}

export const CreateCouponDialog = ({ open, onOpenChange, partnerName, onCreate }: CreateCouponDialogProps) => {
  const [draft, setDraft] = useState<CouponDraft>(EMPTY);
  const [presetIndex, setPresetIndex] = useState<number | null>(null);
  // Evita un secondo regalo se il bottone viene premuto due volte mentre il dialog si chiude.
  const submitted = useRef(false);

  useEffect(() => {
    if (open) {
      setDraft(EMPTY);
      setPresetIndex(null);
      submitted.current = false;
    }
  }, [open]);

  const set = (patch: Partial<CouponDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const pickPreset = (i: number) => {
    setPresetIndex(i);
    setDraft({ ...PRESETS[i], custom: false });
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
    if (!valid || submitted.current) return;
    submitted.current = true;
    if (onCreate(draft)) onOpenChange(false);
    else submitted.current = false;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[2rem] border-2 border-pink-100 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-cute text-2xl">Regala un coupon a {partnerName}</DialogTitle>
          <DialogDescription>Scegli un'idea pronta o scrivine uno tutto tuo.</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Idee pronte</legend>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {PRESETS.map((p, i) => (
                <button
                  key={p.title}
                  type="button"
                  onClick={() => pickPreset(i)}
                  aria-pressed={presetIndex === i}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm transition-colors",
                    presetIndex === i
                      ? "border-rose-400 bg-rose-50 text-rose-700"
                      : "border-pink-100 bg-white hover:border-pink-300",
                  )}
                >
                  <span aria-hidden="true">{p.emoji}</span>
                  {p.title}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="coupon-title">Titolo</Label>
            <Input
              id="coupon-title"
              value={draft.title}
              maxLength={LIMITS.title}
              onChange={(e) => editText({ title: e.target.value })}
              placeholder="Es. Un giorno di coccole illimitate"
              autoComplete="off"
              required
            />
            <p className="text-right text-xs text-muted-foreground">
              {draft.title.trim().length}/{LIMITS.title}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="coupon-description">Dettagli (facoltativo)</Label>
            <Textarea
              id="coupon-description"
              value={draft.description}
              maxLength={LIMITS.description}
              onChange={(e) => editText({ description: e.target.value })}
              placeholder="Regole, scadenze, clausole d'amore..."
              rows={3}
            />
            <p className="text-right text-xs text-muted-foreground">
              {draft.description.trim().length}/{LIMITS.description}
            </p>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Emoji</legend>
            <div className="grid grid-cols-8 gap-1.5">
              {EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => set({ emoji: em })}
                  aria-pressed={draft.emoji === em}
                  aria-label={`Emoji ${em}`}
                  className={cn(
                    "grid aspect-square place-items-center rounded-xl text-xl transition-transform",
                    draft.emoji === em ? "scale-110 bg-rose-100 ring-2 ring-rose-400" : "hover:bg-pink-50",
                  )}
                >
                  {em}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Colore</legend>
            <div className="flex flex-wrap gap-2">
              {THEME_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => set({ theme: id })}
                  aria-pressed={draft.theme === id}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm transition-colors",
                    draft.theme === id ? "border-rose-400 bg-rose-50" : "border-pink-100 hover:border-pink-300",
                  )}
                >
                  <span className={cn("h-3 w-3 rounded-full", THEMES[id].swatch)} aria-hidden="true" />
                  {THEMES[id].label}
                </button>
              ))}
            </div>
          </fieldset>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="ghost" className="rounded-full" onClick={() => onOpenChange(false)}>
              Annulla
            </Button>
            <Button
              type="submit"
              disabled={!valid}
              className="gap-2 rounded-full border-none bg-gradient-to-r from-pink-400 to-rose-500 text-white hover:shadow-lg"
            >
              Regala il coupon
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
