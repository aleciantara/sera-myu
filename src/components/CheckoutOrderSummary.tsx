"use client";

import Link from "next/link";
import { getMerchProduct } from "@/lib/merch-data";
import { ZONE_LABELS } from "@/lib/venue-layout";
import {
  TEAMS,
  type MerchLineItem,
  type OrderSeat,
  type TeamId,
} from "@/types";

interface CheckoutOrderSummaryProps {
  team: TeamId;
  dateLabel: string | null;
  time: string | null;
  stageLabel: string;
  teamName: string;
  seats: OrderSeat[];
  merch: MerchLineItem[];
  accentColor: string;
  onRemoveMerch: (productId: string) => void;
  onClearMerch: () => void;
  continueHref?: string;
  continueLabel?: string;
  skipHref?: string;
  skipLabel?: string;
  canContinue?: boolean;
  readOnly?: boolean;
}

export function CheckoutOrderSummary({
  dateLabel,
  time,
  stageLabel,
  teamName,
  seats,
  merch,
  accentColor,
  onRemoveMerch,
  onClearMerch,
  continueHref = "/checkout",
  continueLabel = "Continue to checkout →",
  skipHref = "/checkout",
  skipLabel = "Skip and go to checkout",
  canContinue = true,
  readOnly = false,
}: CheckoutOrderSummaryProps) {
  const ticketSubtotal = seats.reduce((sum, s) => sum + s.price, 0);

  const merchLines = merch
    .filter((line) => line.quantity > 0)
    .map((line) => {
      const product = getMerchProduct(line.productId);
      if (!product) return null;
      return {
        ...line,
        product,
        lineTotal: product.price * line.quantity,
      };
    })
    .filter(Boolean) as Array<{
    productId: string;
    quantity: number;
    product: NonNullable<ReturnType<typeof getMerchProduct>>;
    lineTotal: number;
  }>;

  const merchSubtotal = merchLines.reduce((sum, line) => sum + line.lineTotal, 0);
  const total = ticketSubtotal + merchSubtotal;
  const hasMerch = merchLines.length > 0;

  return (
    <div className="rounded-lg border border-navy-card bg-navy-surface">
      <div className="border-b border-navy-card p-4">
        <p className="text-[10px] uppercase tracking-label text-muted">
          Your order summary
        </p>
        <p className="mt-1 font-display text-base font-semibold text-white">
          {stageLabel}
        </p>
        <p className="text-xs text-muted">{teamName}</p>
      </div>

      <div className="space-y-4 p-4">
        {(dateLabel || time) && (
          <div>
            <p className="text-[10px] uppercase tracking-label text-muted">
              Performance
            </p>
            {dateLabel && (
              <p className="mt-1 text-sm text-white">{dateLabel}</p>
            )}
            {time && <p className="text-xs text-muted">{time}</p>}
          </div>
        )}

        {seats.length > 0 && (
          <div>
            <p className="text-[10px] uppercase tracking-label text-muted">
              Seats
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {seats.map((seat) => (
                <span
                  key={seat.id}
                  className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium text-navy"
                  style={{ backgroundColor: accentColor }}
                  title={`${ZONE_LABELS[seat.zone]} · ¥${seat.price.toLocaleString()}`}
                >
                  {seat.row}
                  {seat.number}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">
              {seats.length} ticket{seats.length !== 1 ? "s" : ""} · ¥
              {ticketSubtotal.toLocaleString()}
            </p>
          </div>
        )}

        {hasMerch && (
          <div>
            {!readOnly && (
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[10px] uppercase tracking-label text-muted">
                  Add-ons
                </p>
                <button
                  type="button"
                  onClick={onClearMerch}
                  className="text-[10px] text-muted transition-colors hover:text-white"
                >
                  Clear add-ons
                </button>
              </div>
            )}
            {readOnly && (
              <p className="mb-2 text-[10px] uppercase tracking-label text-muted">
                Add-ons
              </p>
            )}
            <ul className="space-y-2">
              {merchLines.map(({ productId, quantity, product, lineTotal }) => (
                <li
                  key={productId}
                  className="rounded-lg border border-navy-card bg-navy-card/5 p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-white">
                        {product.name}
                      </p>
                      <p className="text-[10px] text-muted">
                        {TEAMS[product.team].name} · ×{quantity}
                      </p>
                    </div>
                    <p className="shrink-0 text-[12px] text-white">
                      {lineTotal === 0
                        ? "Free"
                        : `¥${lineTotal.toLocaleString()}`}
                    </p>
                  </div>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => onRemoveMerch(productId)}
                      className="mt-1 text-[10px] text-muted transition-colors hover:text-white"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-navy-card p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">Total</span>
          <span
            className="font-display text-xl font-semibold"
            style={{ color: accentColor }}
          >
            ¥{total.toLocaleString()}
          </span>
        </div>

        <Link
          href={continueHref}
          aria-disabled={!canContinue}
          className={`mt-4 block w-full rounded px-4 py-2.5 text-center text-xs font-medium uppercase tracking-label text-navy transition-opacity ${
            canContinue
              ? "opacity-100 hover:opacity-90"
              : "pointer-events-none opacity-50"
          }`}
          style={{ backgroundColor: accentColor }}
        >
          {continueLabel}
        </Link>

        {!readOnly && (
          <Link
            href={skipHref}
            className="mt-3 block text-center text-[10px] text-muted transition-colors hover:text-white"
          >
            {skipLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
