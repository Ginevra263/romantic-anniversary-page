import { format } from "date-fns";
import { it } from "date-fns/locale";
import type { Timestamp } from "firebase/firestore";
import { Check, Eye, Pencil, Sparkles, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROFILES } from "@/features/auth/people";
import { themeOf, type RememberCard } from "./model";

const day = (t: Timestamp | null) => (t ? format(t.toDate(), "d MMM yyyy", { locale: it }) : "");

interface RicordaCardProps {
  card: RememberCard;
  view: "andrea" | "ginevra" | "preview";
  highlight?: boolean;
  onOpen?: () => void;
  onMarkSeen?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const RicordaCard = ({
  card,
  view,
  highlight = false,
  onOpen,
  onMarkSeen,
  onEdit,
  onDelete,
}: RicordaCardProps) => {
  const theme = themeOf(card.theme);
  const isNewForAndrea = view === "andrea" && !card.seenAt;
  const sender = PROFILES[card.from];
  const recipient = PROFILES[card.to];

  const cardClasses = cn(
    "group relative flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] bg-gradient-to-br p-5 text-left shadow-md ring-1 ring-black/5 transition-all duration-300",
    theme.gradient,
    view === "andrea" && "cursor-pointer hover:-translate-y-1 hover:shadow-xl",
    isNewForAndrea && "ring-2 ring-rose-400/80 shadow-lg shadow-rose-200/60",
    highlight && "ring-2 ring-rose-500 shadow-xl shadow-rose-300/60",
  );

  const body = (
    <>
      <div
        className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full bg-white/30 blur-xl"
        aria-hidden="true"
      />

      <div className="relative space-y-3">
        {/* Header con emoji + metadati */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/80 text-2xl shadow-sm"
              aria-hidden="true"
            >
              {card.emoji}
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-foreground/55">
                <span className="whitespace-nowrap">
                  {view === "ginevra"
                    ? `Per ${recipient.name} ${recipient.emoji}`
                    : `Da ${sender.name} ${sender.emoji}`}
                </span>
                {card.createdAt && (
                  <span className="whitespace-nowrap">· {day(card.createdAt)}</span>
                )}
              </p>
              <h3 className="mt-0.5 break-words font-cute text-lg font-bold leading-snug text-foreground [overflow-wrap:anywhere] sm:text-xl">
                {card.title}
              </h3>
            </div>
          </div>

          {isNewForAndrea && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-white shadow-sm">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Nuovo
            </span>
          )}
        </div>

        {/* Messaggio */}
        {card.description ? (
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground/80 [overflow-wrap:anywhere] sm:text-[0.95rem]">
            {card.description}
          </p>
        ) : (
          view === "preview" && (
            <p className="text-sm italic text-foreground/45">
              Il tuo messaggio apparirà qui...
            </p>
          )
        )}
      </div>

      {/* Footer azioni / stato */}
      {view === "andrea" && (
        <div className="relative mt-4 flex items-center justify-between gap-2 border-t border-black/5 pt-3">
          <span className={cn("text-xs font-semibold", theme.ink)}>
            {card.seenAt ? `Letto il ${day(card.seenAt)}` : "Tocca per aprire"}
          </span>
          {isNewForAndrea && onMarkSeen ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMarkSeen();
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/80 px-3 text-xs font-semibold text-rose-600 shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Ricordato
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground/50">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Visto
            </span>
          )}
        </div>
      )}

      {view === "ginevra" && (
        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-3">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
              card.seenAt
                ? "bg-white/75 text-emerald-700"
                : "bg-white/60 text-foreground/60",
            )}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {card.seenAt ? `Visto da Andrea · ${day(card.seenAt)}` : "Non ancora visto"}
          </span>

          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold text-foreground/65 transition-colors hover:bg-white/75 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                aria-label={`Modifica la card ${card.title}`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Modifica
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold text-foreground/55 transition-colors hover:bg-white/75 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                aria-label={`Elimina la card ${card.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Elimina
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );

  if (view === "andrea" && onOpen) {
    return (
      <article
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
        className={cn(
          cardClasses,
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2",
        )}
        aria-label={`Card Ricorda: ${card.title}`}
      >
        {body}
      </article>
    );
  }

  return (
    <article className={cardClasses} aria-label={`Card Ricorda: ${card.title}`}>
      {body}
    </article>
  );
};
