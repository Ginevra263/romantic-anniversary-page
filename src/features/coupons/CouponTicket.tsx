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
  /** Ricevuto: la matrice si strappa per riscattarlo. Regalato: si vede lo stato e si puo ritirare. */
  view: "received" | "sent";
  /** Animazione di strappo appena riscattato. */
  tearing?: boolean;
  /** Arrivato da poco e non ancora visto. */
  fresh?: boolean;
  onRedeem?: () => void;
  onDelete?: () => void;
}

export const CouponTicket = ({ coupon, view, tearing, fresh, onRedeem, onDelete }: CouponTicketProps) => {
  const theme = themeOf(coupon.theme);
  const redeemed = coupon.status === "redeemed";
  const canRedeem = view === "received" && !redeemed && !!onRedeem;
  const other = PROFILES[view === "received" ? coupon.from : coupon.to];
  const surface = cn("bg-gradient-to-br", theme.gradient);

  const sentStatus = redeemed ? "Usato" : coupon.seenAt ? "Visto" : "Inviato";
  const showDelete = view === "sent" && !redeemed && !!onDelete;

  const stubBody = (
    <>
      <span className="text-2xl leading-none" aria-hidden="true">
        {redeemed ? "✂️" : coupon.emoji}
      </span>
      <span className={cn("cp__stub-label", theme.ink)}>
        {canRedeem ? "Riscatta" : view === "sent" ? sentStatus : "Usato"}
      </span>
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
      className={cn("cp", redeemed && "cp--redeemed", tearing && "cp--tearing")}
      style={TEAR_STYLE}
      aria-label={`Coupon: ${coupon.title}`}
    >
      <div className={cn("cp__main p-5 pr-7", showDelete && "pb-12", surface)}>
        <div className="flex items-start gap-3">
          <span
            className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/70 text-2xl shadow-sm"
            aria-hidden="true"
          >
            {coupon.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-foreground/55">
              <span>
                {view === "received" ? "Da" : "Per"} {other.name} {other.emoji}
              </span>
              {coupon.createdAt && <span aria-hidden="true">·</span>}
              {coupon.createdAt && <span>{day(coupon.createdAt)}</span>}
              {fresh && (
                <span className="cp__new rounded-full bg-rose-500 px-2 py-0.5 text-[0.6rem] tracking-wider text-white">
                  Nuovo
                </span>
              )}
            </p>
            <h3 className="mt-1 break-words font-cute text-xl font-bold leading-tight text-foreground">
              {coupon.title}
            </h3>
            {coupon.description && (
              <p className="mt-1.5 break-words text-sm leading-relaxed text-foreground/70">{coupon.description}</p>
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
            className="absolute bottom-3 right-6 rounded-full p-2 text-foreground/40 transition-colors hover:bg-white/60 hover:text-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-500"
            aria-label={`Ritira il coupon ${coupon.title}`}
          >
            <Trash2 className="h-4 w-4" />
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
