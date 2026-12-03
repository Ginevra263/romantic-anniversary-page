import type { CSSProperties } from "react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import type { Timestamp } from "firebase/firestore";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROFILES } from "@/features/auth/people";
import { TEAR_MS, themeOf, type Coupon } from "./model";
import "./coupons.css";

/** La durata dello strappo arriva al CSS da qui, cosi TS e CSS non possono divergere. */
const TEAR_STYLE = { "--cp-tear-ms": `${TEAR_MS}ms` } as CSSProperties;

const day = (t: Timestamp | null) => (t ? format(t.toDate(), "d MMM", { locale: it }) : "");

interface CouponTicketProps {
  coupon: Coupon;
  /**
   * Ricevuto: la matrice si strappa per riscattarlo. Regalato: si vede lo stato e si puo ritirare.
   * Anteprima: il biglietto mentre lo si compone, senza azioni.
   */
  view: "received" | "sent" | "preview";
  /** Animazione di strappo appena riscattato. */
  tearing?: boolean;
  /** Arrivato da poco e non ancora visto. */
  fresh?: boolean;
  /** Bagliore temporaneo: appena regalato o appena arrivato. */
  highlight?: boolean;
  onRedeem?: () => void;
  onDelete?: () => void;
}

export const CouponTicket = ({ coupon, view, tearing, fresh, highlight, onRedeem, onDelete }: CouponTicketProps) => {
  const theme = themeOf(coupon.theme);
  const redeemed = coupon.status === "redeemed";
  const canRedeem = view === "received" && !redeemed && !!onRedeem;
  const other = PROFILES[view === "received" ? coupon.from : coupon.to];
  const surface = cn("bg-gradient-to-br", theme.gradient);

  const sentStatus = redeemed ? "Usato" : coupon.seenAt ? "Visto" : "Inviato";
  const stubLabel = canRedeem ? "Riscatta" : view === "sent" ? sentStatus : view === "preview" ? "Coupon" : "Usato";
  const showDelete = view === "sent" && !redeemed && !!onDelete;

  const stubBody = (
    <>
      <span className="text-2xl leading-none" aria-hidden="true">
        {redeemed ? "✂️" : coupon.emoji}
      </span>
      <span className={cn("cp__stub-label", theme.ink)}>{stubLabel}</span>
      {canRedeem ? (
        <span className="cp__hint text-[0.65rem] font-semibold text-foreground/60" aria-hidden="true">
          strappa ↗
        </span>
      ) : redeemed ? (
        <span className="text-[0.65rem] font-semibold text-foreground/60">{day(coupon.redeemedAt)}</span>
      ) : null}
    </>
  );

  return (
    <article
      className={cn("cp", redeemed && "cp--redeemed", tearing && "cp--tearing", highlight && "cp--glow")}
      style={TEAR_STYLE}
      aria-label={`Coupon: ${coupon.title}`}
    >
      <div className={cn("cp__main p-4 pr-6 sm:p-5 sm:pr-7", showDelete && "pb-14 sm:pb-14", surface)}>
        <div className="flex items-start gap-2.5 sm:gap-3">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/70 text-xl shadow-sm sm:h-12 sm:w-12 sm:text-2xl"
            aria-hidden="true"
          >
            {coupon.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="cp__meta flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-foreground/55">
              <span className="whitespace-nowrap">
                {view === "received" ? "Da" : "Per"} {other.name} {other.emoji}
              </span>
              {/* Il puntino sta nello spazio prima della data: se la data va a capo resta fuori e non si vede. */}
              {coupon.createdAt && <span className="cp__meta-sep whitespace-nowrap">{day(coupon.createdAt)}</span>}
              {fresh && (
                <span className="cp__new rounded-full bg-rose-500 px-2 py-0.5 text-[0.6rem] tracking-wider text-white">
                  Nuovo
                </span>
              )}
            </p>
            <h3 className="mt-1 break-words font-cute text-lg font-bold leading-tight text-foreground [overflow-wrap:anywhere] sm:text-xl">
              {coupon.title}
            </h3>
            {coupon.description && (
              <p className="mt-1.5 break-words text-sm leading-relaxed text-foreground/70 [overflow-wrap:anywhere]">
                {coupon.description}
              </p>
            )}
            {redeemed && coupon.redeemNote && (
              <p className="mt-2 break-words rounded-xl bg-white/60 px-3 py-2 text-sm italic text-foreground/75">
                “{coupon.redeemNote}”
              </p>
            )}
          </div>
        </div>

        {showDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="absolute bottom-1.5 left-2 flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-foreground/50 transition-colors hover:bg-white/60 hover:text-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-500 active:bg-white/70 sm:left-3"
            aria-label={`Ritira il coupon ${coupon.title}`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Ritira
          </button>
        )}

        {redeemed && (
          <span className={cn("cp__stamp", theme.ink)} aria-hidden="true">
            Usato
          </span>
        )}
      </div>

      {canRedeem ? (
        <button
          type="button"
          className={cn("cp__stub", surface)}
          onClick={onRedeem}
          aria-label={`Riscatta il coupon ${coupon.title}`}
        >
          {stubBody}
        </button>
      ) : (
        <div className={cn("cp__stub", surface)}>{stubBody}</div>
      )}
    </article>
  );
};
